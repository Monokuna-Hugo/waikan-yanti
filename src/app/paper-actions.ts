'use server';

import { Paper } from '@/app/types';
import {
  deletePaperForUser,
  getPaperForUser,
  listPapersForUser,
} from '@/db/users';
import { getSessionUser } from '@/lib/auth/session';

export type PaperListItem = {
  id: string;
  title: string;
  source?: string;
  modules: string[];
  model?: string;
  createdAt: string;
};

export async function listMyPapersAction(): Promise<{
  papers?: PaperListItem[];
  error?: string;
}> {
  const session = await getSessionUser();
  if (!session) return { error: '请先登录' };
  const papers = listPapersForUser(session.id).map((p) => ({
    id: p.id,
    title: p.title,
    source: p.source,
    modules: p.modules,
    model: p.model,
    createdAt: p.createdAt,
  }));
  return { papers };
}

export async function getMyPaperAction(
  paperId: string,
): Promise<{ paper?: Paper; error?: string }> {
  const session = await getSessionUser();
  if (!session) return { error: '请先登录' };
  const found = getPaperForUser(session.id, paperId);
  if (!found) return { error: '套卷不存在或无权访问' };
  return { paper: found.paper };
}

export async function deleteMyPaperAction(
  paperId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const session = await getSessionUser();
  if (!session) return { error: '请先登录' };
  const ok = deletePaperForUser(session.id, paperId);
  if (!ok) return { error: '删除失败' };
  return { ok: true };
}
