'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/AuthProvider';

export function ProModal({
  open,
  onClose,
  onActivated,
}: {
  open: boolean;
  onClose: () => void;
  onActivated?: () => void;
}) {
  const auth = useAuth();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="grid w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl sm:grid-cols-2">
        <div className="bg-[#1777FF] p-6 text-white">
          <p className="text-xs uppercase tracking-wider text-white/80">
            外刊研题 Pro
          </p>
          <h3 className="mt-2 text-2xl font-black">无限出题 · 自由组卷</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/90">
            <li>· 每日无限套卷</li>
            <li>· 自由勾选题型组卷</li>
            <li>· 作文精批与翻译参考</li>
            <li>· 套卷云端保存（需登录）</li>
          </ul>
          <p className="mt-6 text-3xl font-black">
            ¥29.9
            <span className="ml-2 text-sm font-normal line-through opacity-70">
              ¥99
            </span>
          </p>
        </div>
        <div className="flex flex-col justify-between p-6">
          <div>
            <p className="text-sm font-semibold text-slate-900">演示开通</p>
            <p className="mt-2 text-sm text-slate-500">
              {auth.user
                ? '已登录：开通后写入数据库账号的 Pro 状态。'
                : '未登录：开通写入本机 localStorage。登录后可把套卷保存到数据库。'}
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <Button
              className="rounded-full bg-[#1777FF] hover:bg-[#0f6aef]"
              onClick={async () => {
                const err = await auth.activateProLocalOrServer();
                if (err) {
                  alert(err);
                  return;
                }
                onActivated?.();
                onClose();
              }}
            >
              立即开通 Pro
            </Button>
            <Button variant="ghost" className="rounded-full" onClick={onClose}>
              再看看
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** @deprecated Prefer useAuth(); kept for compatibility */
export function useBilling() {
  const auth = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    void auth.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    pro: auth.pro,
    remaining: auth.remaining,
    modalOpen,
    setModalOpen,
    refresh: () => {
      void auth.refresh();
    },
  };
}
