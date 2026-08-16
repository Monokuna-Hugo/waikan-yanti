'use server';

import {
  authenticateUser,
  createUser,
  findUserById,
  setUserPro,
  toPublicUser,
} from '@/db/users';
import type { PublicUser } from '@/lib/auth/types';
import {
  clearSessionCookie,
  getSessionUser,
  setSessionCookie,
} from '@/lib/auth/session';

export type AuthActionResult = {
  user?: PublicUser;
  error?: string;
};

export async function getCurrentUserAction(): Promise<PublicUser | null> {
  const session = await getSessionUser();
  if (!session) return null;
  const user = findUserById(session.id);
  if (!user) return null;
  return toPublicUser(user);
}

export async function registerAction(
  _prev: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  try {
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const name = String(formData.get('name') || '');
    const user = createUser({ email, password, name });
    await setSessionCookie({
      id: user.id,
      email: user.email,
      name: user.name,
      isPro: user.isPro,
    });
    return { user: toPublicUser(user) };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : '注册失败，请稍后重试',
    };
  }
}

export async function loginAction(
  _prev: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  try {
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const user = authenticateUser(email, password);
    if (!user) {
      return { error: '邮箱或密码错误' };
    }
    await setSessionCookie({
      id: user.id,
      email: user.email,
      name: user.name,
      isPro: user.isPro,
    });
    return { user: toPublicUser(user) };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : '登录失败，请稍后重试',
    };
  }
}

export async function logoutAction(): Promise<{ ok: true }> {
  await clearSessionCookie();
  return { ok: true };
}

export async function activateProAction(): Promise<AuthActionResult> {
  const session = await getSessionUser();
  if (!session) {
    return { error: '请先登录后再开通 Pro' };
  }
  const user = setUserPro(session.id, true);
  if (!user) return { error: '用户不存在' };
  await setSessionCookie({
    id: user.id,
    email: user.email,
    name: user.name,
    isPro: user.isPro,
  });
  return { user: toPublicUser(user) };
}
