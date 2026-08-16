'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Textarea,
} from '@/components/ui';
import { Loader2, Sparkles } from 'lucide-react';
import { fetchLatestArticleAction } from '@/app/actions';
import { ALL_MODULES, PaperModule, SourceCard } from '@/app/types';
import { DEEPSEEK_MODELS, DeepseekModelId } from '@/app/models';
import { cn } from '@/lib/utils';

const MODULE_OPTIONS: { id: PaperModule; label: string; hint: string }[] = [
  { id: 'reading', label: '阅读理解', hint: '5 题' },
  { id: 'cloze', label: '完形填空', hint: '20 空' },
  { id: 'translation', label: '翻译', hint: '长难句+篇章' },
  { id: 'essay', label: '作文', hint: '应用文+议论文' },
];

function ArticleForm({
  submitAction,
  isPending,
  selectedSource,
  sourceId,
  onBlockedByQuota,
}: {
  submitAction: (payload: FormData) => void;
  isPending: boolean;
  selectedSource?: SourceCard;
  sourceId: string;
  onBlockedByQuota?: () => boolean;
}) {
  const [modules, setModules] = useState<PaperModule[]>([...ALL_MODULES]);
  const [model, setModel] = useState<DeepseekModelId>('deepseek-v4-flash');
  const [url, setUrl] = useState('');
  const [article, setArticle] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchHint, setFetchHint] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const modulesValue = useMemo(() => modules.join(','), [modules]);
  const canAutoFetch = Boolean(sourceId && sourceId !== 'custom');

  useEffect(() => {
    setUrl('');
    setArticle('');
    setFetchHint(null);
    setFetchError(null);
  }, [sourceId]);

  const toggle = (id: PaperModule) => {
    setModules((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
    );
  };

  const handleAutoFetch = async () => {
    if (!canAutoFetch) {
      setFetchError('请先选择卫报 / Nature / BBC 等外刊源；自定义请粘贴正文。');
      return;
    }
    setFetching(true);
    setFetchError(null);
    setFetchHint(null);
    try {
      const res = await fetchLatestArticleAction(sourceId);
      if (res.error) {
        setFetchError(`${res.error.title}：${res.error.description}`);
        return;
      }
      if (res.article) {
        setArticle(res.article);
        if (res.url) setUrl(res.url);
        const viaLabel =
          res.via === 'sample'
            ? '样文回退'
            : res.via === 'rss'
              ? 'RSS'
              : '网页';
        setFetchHint(
          `已抓取「${res.title || '最新文章'}」· ${viaLabel}${
            res.sourceName ? ` · ${res.sourceName}` : ''
          }`,
        );
      }
    } catch (e) {
      setFetchError(e instanceof Error ? e.message : '抓取失败');
    } finally {
      setFetching(false);
    }
  };

  return (
    <Card id="create" className="painting-card border-0 p-2 sm:p-4">
      <CardHeader className="pb-2">
        <div className="text-center">
          <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
            自由组卷 ·
            <span className="text-[#1777FF]"> 一键生成</span>
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            当前来源：
            <span className="font-medium text-slate-800">
              {selectedSource
                ? `${selectedSource.name} / ${selectedSource.nameEn}`
                : '未选择'}
            </span>
            {canAutoFetch
              ? ' — 可一键自动抓取最新文章，无需复制链接'
              : ' — 请粘贴链接或正文'}
          </p>
        </div>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-3"
          action={submitAction as unknown as string}
          onSubmit={(e) => {
            if (modules.length === 0) {
              e.preventDefault();
              return;
            }
            if (onBlockedByQuota && !onBlockedByQuota()) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="sourceId" value={sourceId} />
          <input type="hidden" name="modules" value={modulesValue} />
          <input type="hidden" name="model" value={model} />
          <input type="hidden" name="autoFetch" value="1" />

          <label className="text-sm font-medium text-slate-700">模型</label>
          <div className="grid grid-cols-2 gap-2">
            {DEEPSEEK_MODELS.map((opt) => {
              const active = model === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setModel(opt.id)}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left text-sm transition',
                    active
                      ? 'border-[#1777FF] bg-blue-50 text-[#1777FF]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-[#1777FF]/40',
                  )}
                >
                  <span className="block font-semibold">{opt.label}</span>
                  <span className="text-xs opacity-80">{opt.hint}</span>
                </button>
              );
            })}
          </div>

          <label className="mt-1 text-sm font-medium text-slate-700">
            自由组卷题型
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MODULE_OPTIONS.map((opt) => {
              const active = modules.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggle(opt.id)}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left text-sm transition',
                    active
                      ? 'border-[#1777FF] bg-blue-50 text-[#1777FF]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-[#1777FF]/40',
                  )}
                >
                  <span className="block font-semibold">{opt.label}</span>
                  <span className="text-xs opacity-80">{opt.hint}</span>
                </button>
              );
            })}
          </div>

          {canAutoFetch && (
            <div className="mt-1 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-full border-[#1777FF]/40 bg-white text-[#1777FF] hover:bg-blue-50"
                disabled={fetching || isPending}
                onClick={handleAutoFetch}
              >
                {fetching ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    正在抓取最新文章…
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    自动抓取最新文章
                  </>
                )}
              </Button>
              <p className="mt-2 text-center text-xs text-slate-500">
                也可跳过预览，直接点下方「生成」——服务端会自动抓取
              </p>
              {fetchHint && (
                <p className="mt-2 text-center text-xs font-medium text-emerald-700">
                  {fetchHint}
                </p>
              )}
              {fetchError && (
                <p className="mt-2 text-center text-xs text-rose-600">
                  {fetchError}
                </p>
              )}
            </div>
          )}

          <label className="mt-1 text-sm font-medium text-slate-700">
            文章链接（可选，一般不用填）
          </label>
          <Input
            className="rounded-xl"
            type="url"
            name="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={selectedSource?.exampleUrl || 'https://...'}
          />
          <label className="mt-1 text-sm font-medium text-slate-700">
            正文预览 / 手动粘贴（可选）
          </label>
          <Textarea
            className="min-h-32 rounded-xl"
            name="article"
            value={article}
            onChange={(e) => setArticle(e.target.value)}
            placeholder={
              canAutoFetch
                ? '点「自动抓取」后正文会出现在这里；也可自行粘贴覆盖…'
                : '粘贴 Guardian / Nature / Psychology Today 等外刊正文…'
            }
          />
          <div className="mt-2 flex flex-col items-center gap-2">
            <Button
              className="h-11 w-full max-w-md rounded-full bg-[#1777FF] text-base font-semibold hover:bg-[#0f6aef]"
              disabled={isPending || modules.length === 0}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  AI 正在按选题组卷…
                </>
              ) : canAutoFetch && !article.trim() ? (
                '自动抓取并生成套卷'
              ) : (
                '按选题生成套卷'
              )}
            </Button>
            <p className="text-center text-xs text-slate-400">
              当前模型 {model} · 已选 {modules.length} 项 · 免费每天 1 套
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default ArticleForm;
