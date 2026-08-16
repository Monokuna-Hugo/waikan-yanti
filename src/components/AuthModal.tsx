'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { loginAction, registerAction, AuthActionResult } from '@/app/auth-actions';
import type { PublicUser } from '@/lib/auth/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';

export function AuthModal({
  open,
  onClose,
  onSuccess,
  initialMode = 'login',
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: (user: PublicUser) => void;
  initialMode?: 'login' | 'register';
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loginState, loginSubmit, loginPending] = useActionState(
    loginAction,
    null as AuthActionResult | null,
  );
  const [registerState, registerSubmit, registerPending] = useActionState(
    registerAction,
    null as AuthActionResult | null,
  );

  const onSuccessRef = useRef(onSuccess);
  const onCloseRef = useRef(onClose);
  const handledKeyRef = useRef<string | null>(null);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      handledKeyRef.current = null;
    }
  }, [open, initialMode]);

  // Fire success/close only once per successful auth result (avoid POST storm)
  useEffect(() => {
    const state = mode === 'login' ? loginState : registerState;
    if (!state?.user) return;
    const key = `${state.user.id}:${state.user.email}`;
    if (handledKeyRef.current === key) return;
    handledKeyRef.current = key;
    onSuccessRef.current?.(state.user);
    onCloseRef.current?.();
  }, [loginState, registerState, mode]);

  if (!open) return null;

  const pending = loginPending || registerPending;
  const error =
    mode === 'login' ? loginState?.error : registerState?.error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900">
              {mode === 'login' ? '登录外刊研题' : '注册账号'}
            </h3>
            <button
              type="button"
              className="text-sm text-slate-400 hover:text-slate-600"
              onClick={onClose}
            >
              关闭
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            登录后组卷将自动保存到云端数据库，可随时回看历史套卷。
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className={`rounded-full px-3 py-1 text-sm ${
                mode === 'login'
                  ? 'bg-[#1777FF] text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
              onClick={() => setMode('login')}
            >
              登录
            </button>
            <button
              type="button"
              className={`rounded-full px-3 py-1 text-sm ${
                mode === 'register'
                  ? 'bg-[#1777FF] text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
              onClick={() => setMode('register')}
            >
              注册
            </button>
          </div>
        </div>

        <form
          key={mode}
          action={mode === 'login' ? loginSubmit : registerSubmit}
          className="space-y-3 px-6 py-5"
          onSubmit={(e) => e.stopPropagation()}
        >
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                昵称
              </label>
              <Input
                name="name"
                className="rounded-xl"
                placeholder="例如：备考中的小明"
                autoComplete="nickname"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              邮箱
            </label>
            <Input
              name="email"
              type="email"
              required
              className="rounded-xl"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              密码
            </label>
            <Input
              name="password"
              type="password"
              required
              minLength={6}
              className="rounded-xl"
              placeholder={mode === 'register' ? '至少 6 位' : '••••••'}
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-full bg-[#1777FF] font-semibold hover:bg-[#0f6aef]"
          >
            {pending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                处理中…
              </>
            ) : mode === 'login' ? (
              '登录'
            ) : (
              '注册并登录'
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
