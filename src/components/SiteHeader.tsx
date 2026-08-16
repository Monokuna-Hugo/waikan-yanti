'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';

export function SiteHeader({
  pro,
  remaining,
  onOpenPro,
  onOpenAuth,
}: {
  pro?: boolean;
  remaining?: number;
  onOpenPro?: () => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
}) {
  const auth = useAuth();
  const isPro = pro ?? auth.pro;
  const left = remaining ?? auth.remaining;
  const user = auth.user;

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1777FF] text-sm font-black text-white">
            研
          </span>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            外刊研题
          </span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-slate-600 sm:flex">
          <a className="text-[#1777FF] font-medium" href="/#sources">
            外刊源
          </a>
          <a className="hover:text-[#1777FF]" href="/#create">
            自由组卷
          </a>
          {user && (
            <Link className="hover:text-[#1777FF]" href="/history">
              我的套卷
            </Link>
          )}
          {isPro ? (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#1777FF]">
              Pro 已开通
            </span>
          ) : (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
              今日剩余 {Number.isFinite(left) ? left : '∞'} 套
            </span>
          )}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden max-w-[8rem] truncate text-sm text-slate-600 sm:inline">
                {user.name}
              </span>
              <button
                type="button"
                onClick={() => void auth.logout()}
                className="rounded-full border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:border-[#1777FF]/40"
              >
                退出
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth?.('login')}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:border-[#1777FF]/40"
            >
              登录
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPro}
            className="rounded-full bg-[#1777FF] px-4 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-[#0f6aef]"
          >
            {isPro ? 'Pro 会员' : '开通 Pro'}
          </button>
        </div>
      </div>
    </header>
  );
}
