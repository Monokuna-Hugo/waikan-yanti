'use client';

import { useActionState, useState } from 'react';
import { EssayPrompt, EssayScore } from '@/app/types';
import { scoreEssays } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ErrorAlert } from '@/components/ui/errorAlert';
import { Loader2 } from 'lucide-react';

export default function EssayQuiz({ essays }: { essays: EssayPrompt[] }) {
  const [answers, setAnswers] = useState<string[]>(() => essays.map(() => ''));
  const [showGuide, setShowGuide] = useState<Record<number, boolean>>({});
  const [hideScores, setHideScores] = useState(false);
  const [state, submitAction, isPending] = useActionState(scoreEssays, null);

  const scores: EssayScore[] | undefined = hideScores ? undefined : state?.scores;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        作文为独立命题（不依据外刊原文）：应用文约 100 词（10 分），议论文
        160–200 词（20 分）。可先查看写作思路，作答后提交评分。
      </p>

      {essays.map((essay, idx) => (
        <div key={`${essay.type}-${idx}`} className="painting-card space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1777FF]">
              {essay.type === 'application' ? '应用文 · 10 分' : '议论文 · 20 分'} ·{' '}
              {essay.wordLimit} 词
            </span>
            <h3 className="text-base font-bold text-slate-900">{essay.title}</h3>
          </div>
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {essay.prompt}
          </p>

          <button
            type="button"
            className="text-sm font-medium text-[#1777FF] hover:underline"
            onClick={() =>
              setShowGuide((prev) => ({ ...prev, [idx]: !prev[idx] }))
            }
          >
            {showGuide[idx] ? '收起写作思路 / 范文' : '查看写作思路 / 参考范文'}
          </button>

          {showGuide[idx] && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <p className="font-semibold text-slate-800">写作思路</p>
              <ol className="list-decimal space-y-1 pl-5">
                {essay.outline.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="font-semibold text-slate-800 pt-2">参考范文</p>
              <p className="whitespace-pre-wrap leading-6">{essay.sample}</p>
            </div>
          )}

          <Textarea
            className="min-h-36 rounded-xl"
            placeholder="在此写英文作文…"
            value={answers[idx]}
            disabled={!!scores || isPending}
            onChange={(e) => {
              const next = [...answers];
              next[idx] = e.target.value;
              setAnswers(next);
            }}
          />

          {scores?.[idx] && (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm">
              <p className="font-bold text-slate-900">
                得分：
                <span className="text-[#1777FF]">
                  {scores[idx].score} /{' '}
                  {scores[idx].maxScore ||
                    (essay.type === 'application' ? 10 : 20)}
                </span>
                <span className="ml-2 text-xs font-medium text-slate-500">
                  {scores[idx].band}
                </span>
              </p>
              {scores[idx].strengths?.length > 0 && (
                <p className="mt-2 text-emerald-700">
                  亮点：{scores[idx].strengths.join('；')}
                </p>
              )}
              {scores[idx].improvements?.length > 0 && (
                <p className="mt-1 text-amber-700">
                  改进：{scores[idx].improvements.join('；')}
                </p>
              )}
              {scores[idx].rewrittenHint && (
                <p className="mt-1 text-slate-500">
                  提示：{scores[idx].rewrittenHint}
                </p>
              )}
            </div>
          )}
        </div>
      ))}

      {!scores ? (
        <form action={submitAction as unknown as string} className="space-y-3">
          <input
            type="hidden"
            name="essaysJson"
            value={JSON.stringify(essays)}
          />
          <input
            type="hidden"
            name="answersJson"
            value={JSON.stringify(answers)}
          />
          <div className="flex justify-center">
            <Button
              type="submit"
              disabled={isPending}
              className="h-11 rounded-full bg-[#1777FF] px-8 font-semibold hover:bg-[#0f6aef]"
              onClick={() => setHideScores(false)}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  正在评分…
                </>
              ) : (
                '提交作文 · 获取评分'
              )}
            </Button>
          </div>
          <ErrorAlert
            className={`rounded-xl ${state?.error ? 'visible' : 'invisible'}`}
            error={state?.error}
          />
        </form>
      ) : (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => {
              setHideScores(true);
              setAnswers(essays.map(() => ''));
            }}
          >
            重新作答
          </Button>
        </div>
      )}
    </div>
  );
}
