import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  isPro: boolean;
};

const COOKIE_NAME = 'wy_session';
const MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

function authSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.DEEPSEEK_API_KEY ||
    'waikan-yanti-dev-secret-change-me'
  );
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromB64url(input: string): Buffer {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64');
}

function sign(payloadB64: string): string {
  return b64url(
    createHmac('sha256', authSecret()).update(payloadB64).digest(),
  );
}

export function createSessionToken(user: SessionUser): string {
  const payload = b64url(
    JSON.stringify({
      ...user,
      exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
    }),
  );
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;
  const expected = sign(payloadB64);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const data = JSON.parse(fromB64url(payloadB64).toString('utf8')) as SessionUser & {
      exp?: number;
    };
    if (!data?.id || !data?.email || !data?.exp) return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      id: data.id,
      email: data.email,
      name: data.name,
      isPro: Boolean(data.isPro),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: SessionUser) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, createSessionToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SEC,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
