import { DbPaper, DbUser, readStore, withStore } from '@/db/store';
import { hashPassword, newId, verifyPassword } from '@/lib/auth/password';
import { Paper } from '@/app/types';

const FREE_DAILY = 1;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

export function findUserByEmail(email: string): DbUser | undefined {
  const normalized = email.trim().toLowerCase();
  return readStore().users.find((u) => u.email === normalized);
}

export function findUserById(id: string): DbUser | undefined {
  return readStore().users.find((u) => u.id === id);
}

export function createUser(input: {
  email: string;
  name: string;
  password: string;
}): DbUser {
  const email = input.email.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('请输入有效邮箱');
  }
  if (input.password.length < 6) {
    throw new Error('密码至少 6 位');
  }
  const name = input.name.trim() || email.split('@')[0];
  if (findUserByEmail(email)) {
    throw new Error('该邮箱已注册');
  }

  const user: DbUser = {
    id: newId('usr'),
    email,
    name,
    passwordHash: hashPassword(input.password),
    isPro: false,
    quotaDate: null,
    quotaCount: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  withStore((store) => {
    store.users.push(user);
  });
  return user;
}

export function authenticateUser(
  email: string,
  password: string,
): DbUser | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export function setUserPro(userId: string, isPro: boolean): DbUser | null {
  return withStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;
    user.isPro = isPro;
    user.updatedAt = nowIso();
    return { ...user };
  });
}

/** Server-side quota for logged-in users. Returns false if exhausted. */
export function consumeUserQuota(userId: string): {
  ok: boolean;
  remaining: number;
  isPro: boolean;
} {
  return withStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return { ok: false, remaining: 0, isPro: false };
    if (user.isPro) {
      return { ok: true, remaining: Number.POSITIVE_INFINITY, isPro: true };
    }
    const d = today();
    if (user.quotaDate !== d) {
      user.quotaDate = d;
      user.quotaCount = 0;
    }
    if (user.quotaCount >= FREE_DAILY) {
      return { ok: false, remaining: 0, isPro: false };
    }
    user.quotaCount += 1;
    user.updatedAt = nowIso();
    return {
      ok: true,
      remaining: Math.max(0, FREE_DAILY - user.quotaCount),
      isPro: false,
    };
  });
}

export function getUserQuotaStatus(userId: string): {
  isPro: boolean;
  used: number;
  remaining: number;
} {
  const user = findUserById(userId);
  if (!user) return { isPro: false, used: 0, remaining: 0 };
  if (user.isPro) {
    return { isPro: true, used: 0, remaining: Number.POSITIVE_INFINITY };
  }
  const d = today();
  const used = user.quotaDate === d ? user.quotaCount : 0;
  return {
    isPro: false,
    used,
    remaining: Math.max(0, FREE_DAILY - used),
  };
}

export function savePaperForUser(input: {
  userId: string;
  paper: Paper;
  model?: string;
}): DbPaper {
  const record: DbPaper = {
    id: newId('pap'),
    userId: input.userId,
    title: input.paper.title || '未命名套卷',
    source: input.paper.source,
    modules: input.paper.modules,
    model: input.model,
    paper: input.paper,
    createdAt: nowIso(),
  };
  withStore((store) => {
    store.papers.unshift(record);
  });
  return record;
}

export function listPapersForUser(userId: string): Omit<DbPaper, 'paper'>[] {
  return readStore()
    .papers.filter((p) => p.userId === userId)
    .map(({ paper: _paper, ...meta }) => meta);
}

export function getPaperForUser(
  userId: string,
  paperId: string,
): DbPaper | null {
  const found = readStore().papers.find(
    (p) => p.id === paperId && p.userId === userId,
  );
  return found || null;
}

export function deletePaperForUser(userId: string, paperId: string): boolean {
  return withStore((store) => {
    const before = store.papers.length;
    store.papers = store.papers.filter(
      (p) => !(p.id === paperId && p.userId === userId),
    );
    return store.papers.length < before;
  });
}

import type { PublicUser } from '@/lib/auth/types';

export type { PublicUser };

export function toPublicUser(user: DbUser): PublicUser {
  const quota = getUserQuotaStatus(user.id);
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    isPro: user.isPro,
    remaining: quota.remaining,
  };
}
