'use client';

import { useActionState, useEffect, useState } from 'react';
import { generatePaper } from './actions';
import ArticleForm from '@/components/ArticleForm';
import PaperView from '@/components/PaperView';
import { SourceGrid } from '@/components/SourceGrid';
import { SiteHeader } from '@/components/SiteHeader';
import { ProModal } from '@/components/ProModal';
import { AuthModal } from '@/components/AuthModal';
import { useAuth } from '@/components/AuthProvider';
import { ErrorAlert } from '@/components/ui/errorAlert';
import { SOURCES } from './sources';
import { Search } from 'lucide-react';
import { consumeQuota } from '@/lib/quota';
import type { PublicUser } from '@/lib/auth/types';

export default function Home() {
  const [state, submitAction, isPending] = useActionState(generatePaper, null);
  const [selectedId, setSelectedId] = useState('guardian');
  const [query, setQuery] = useState('');
  const [showPaper, setShowPaper] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);
  const auth = useAuth();

  useEffect(() => {
    if (state?.paper) {
      setShowPaper(true);
    }
  }, [state?.paper]);

  const selectedSource = SOURCES.find((s) => s.id === selectedId);

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    auth.setAuthModalMode(mode);
    auth.setAuthModalOpen(true);
  };

  const handleAuthSuccess = (user: PublicUser) => {
    auth.setUser(user);
  };

  const header = (
    <SiteHeader
      pro={auth.pro}
      remaining={auth.remaining}
      onOpenPro={() => setProModalOpen(true)}
      onOpenAuth={openAuth}
    />
  );

  const modals = (
    <>
      <ProModal
        open={proModalOpen}
        onClose={() => setProModalOpen(false)}
        onActivated={() => void auth.refresh()}
      />
      <AuthModal
        open={auth.authModalOpen}
        initialMode={auth.authModalMode}
        onClose={() => auth.setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </>
  );

  if (showPaper && state?.paper) {
    return (
      <div className="min-h-screen">
        {header}
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {state.saved && (
            <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
              已保存到你的账号 · 可在「我的套卷」中回看
            </p>
          )}
          {!auth.user && (
            <p className="mb-4 rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800">
              当前未登录，套卷仅本次可见。
              <button
                type="button"
                className="ml-1 font-medium text-[#1777FF] underline"
                onClick={() => openAuth('register')}
              >
                注册登录
              </button>
              后可自动保存到数据库。
            </p>
          )}
          <PaperView
            paper={state.paper}
            onReset={() => {
              setShowPaper(false);
            }}
          />
        </main>
        {modals}
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      {header}
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="pb-8 pt-10 text-center sm:pt-14">
          <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            外刊自由组卷，
            <span className="text-[#1777FF]">提分更省时间</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-500 sm:text-base">
            选外刊源即可自动抓取最新文章；登录后套卷自动入库，支持历史回看
          </p>
          <div className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索外刊源 / 标签，如 Nature、心理、时事"
              className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
            <button
              type="button"
              className="shrink-0 rounded-full bg-[#1777FF] px-4 py-1.5 text-sm font-medium text-white"
            >
              搜索
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="rounded-full bg-white px-3 py-1 text-slate-600 shadow-sm">
              {auth.pro
                ? 'Pro 无限出题'
                : `今天还可免费生成 ${Number.isFinite(auth.remaining) ? auth.remaining : '∞'} 套`}
            </span>
            {auth.user ? (
              <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-[#1777FF]">
                已登录 · {auth.user.name}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="rounded-full bg-blue-50 px-3 py-1 font-medium text-[#1777FF]"
              >
                注册登录 · 保存套卷
              </button>
            )}
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className="rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-700"
            >
              开通 Pro · ¥29.9
            </button>
          </div>
        </section>

        <SourceGrid
          sources={SOURCES}
          selectedId={selectedId}
          query={query}
          onSelect={setSelectedId}
        />

        <div className="mx-auto mt-8 max-w-2xl">
          <ArticleForm
            submitAction={submitAction}
            isPending={isPending}
            selectedSource={selectedSource}
            sourceId={selectedId}
            onBlockedByQuota={() => {
              // Logged-in: quota enforced on server + DB
              if (auth.user) {
                if (!auth.pro && auth.remaining <= 0) {
                  setQuotaError('今日免费额度已用完，开通 Pro 可无限组卷。');
                  setProModalOpen(true);
                  void auth.refresh();
                  return false;
                }
                setQuotaError(null);
                return true;
              }
              const ok = consumeQuota();
              if (!ok) {
                setQuotaError('今日免费额度已用完，开通 Pro 可无限组卷。');
                setProModalOpen(true);
                void auth.refresh();
                return false;
              }
              setQuotaError(null);
              void auth.refresh();
              return true;
            }}
          />
          <ErrorAlert
            className={`mt-4 rounded-xl ${state?.error || quotaError ? 'visible' : 'invisible'}`}
            error={
              state?.error ||
              (quotaError
                ? { title: '需要开通 Pro', description: quotaError }
                : undefined)
            }
          />
        </div>
      </main>
      {modals}
    </div>
  );
}
