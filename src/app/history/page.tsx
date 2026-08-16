'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  deleteMyPaperAction,
  getMyPaperAction,
  listMyPapersAction,
  PaperListItem,
} from '@/app/paper-actions';
import { Paper } from '@/app/types';
import { SiteHeader } from '@/components/SiteHeader';
import PaperView from '@/components/PaperView';
import { AuthModal } from '@/components/AuthModal';
import { ProModal } from '@/components/ProModal';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export default function HistoryPage() {
  const auth = useAuth();
  const [items, setItems] = useState<PaperListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePaper, setActivePaper] = useState<Paper | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    const res = await listMyPapersAction();
    if (res.error) {
      setError(res.error);
      setItems([]);
    } else {
      setItems(res.papers || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (auth.loading) return;
    if (!auth.user) {
      setLoading(false);
      return;
    }
    void load();
  }, [auth.loading, auth.user]);

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    auth.setAuthModalMode(mode);
    auth.setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen pb-16">
      <SiteHeader
        pro={auth.pro}
        remaining={auth.remaining}
        onOpenPro={() => setProModalOpen(true)}
        onOpenAuth={openAuth}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activePaper ? (
          <PaperView
            paper={activePaper}
            onReset={() => setActivePaper(null)}
          />
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-black text-slate-900">我的套卷</h1>
                <p className="mt-1 text-sm text-slate-500">
                  登录后生成的套卷会保存在本地数据库（data/store.json）
                </p>
              </div>
              <Link href="/">
                <Button variant="outline" className="rounded-full">
                  去组卷
                </Button>
              </Link>
            </div>

            {!auth.user && !auth.loading && (
              <div className="painting-card p-8 text-center">
                <p className="text-slate-700">请先登录后查看历史套卷</p>
                <Button
                  className="mt-4 rounded-full bg-[#1777FF] hover:bg-[#0f6aef]"
                  onClick={() => openAuth('login')}
                >
                  登录 / 注册
                </Button>
              </div>
            )}

            {auth.user && loading && (
              <div className="flex justify-center py-16 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                加载中…
              </div>
            )}

            {auth.user && error && (
              <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </p>
            )}

            {auth.user && !loading && !error && items.length === 0 && (
              <div className="painting-card p-8 text-center text-slate-600">
                还没有保存的套卷。去首页生成一套吧。
              </div>
            )}

            {auth.user && !loading && items.length > 0 && (
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="painting-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h2 className="font-semibold text-slate-900">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.source || '未知来源'} ·{' '}
                        {new Date(item.createdAt).toLocaleString('zh-CN')} ·{' '}
                        {item.modules.join(' / ')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="rounded-full"
                        onClick={async () => {
                          const res = await getMyPaperAction(item.id);
                          if (res.paper) setActivePaper(res.paper);
                          else if (res.error) alert(res.error);
                        }}
                      >
                        打开
                      </Button>
                      <Button
                        variant="ghost"
                        className="rounded-full text-rose-600"
                        onClick={async () => {
                          if (!confirm('确定删除这份套卷？')) return;
                          const res = await deleteMyPaperAction(item.id);
                          if (res.error) alert(res.error);
                          else void load();
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
      <ProModal
        open={proModalOpen}
        onClose={() => setProModalOpen(false)}
        onActivated={() => void auth.refresh()}
      />
      <AuthModal
        open={auth.authModalOpen}
        initialMode={auth.authModalMode}
        onClose={() => auth.setAuthModalOpen(false)}
        onSuccess={(user) => {
          auth.setUser(user);
          void load();
        }}
      />
    </div>
  );
}
