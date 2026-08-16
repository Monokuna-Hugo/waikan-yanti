'use client';

import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ClozeSection } from '@/app/types';
import { cn } from '@/lib/utils';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function ClozeQuiz({ cloze }: { cloze: ClozeSection }) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);

  const renderedPassage = useMemo(() => {
    return cloze.passage.split(/(__\(\d+\)__)/g).map((part, idx) => {
      const match = part.match(/^__\((\d+)\)__$/);
      if (!match) {
        return (
          <span key={idx} className="whitespace-pre-wrap">
            {part}
          </span>
        );
      }
      const num = Number(match[1]);
      const selected = answers[num];
      const blank = cloze.blanks.find((b) => b.number === num);
      const correct = blank?.answer;
      const isRight = showResults && selected === correct;
      const isWrong = showResults && selected && selected !== correct;

      return (
        <span
          key={idx}
          className={cn(
            'mx-0.5 inline-flex min-w-8 items-center justify-center rounded-md border px-1.5 py-0.5 text-sm font-semibold',
            !showResults && 'border-[#1777FF]/40 bg-blue-50 text-[#1777FF]',
            isRight && 'border-emerald-400 bg-emerald-50 text-emerald-700',
            isWrong && 'border-rose-400 bg-rose-50 text-rose-700',
            showResults && !selected && 'border-amber-300 bg-amber-50 text-amber-700',
          )}
          title={showResults ? `正确答案 ${correct}` : `第 ${num} 空`}
        >
          {selected || num}
        </span>
      );
    });
  }, [answers, cloze, showResults]);

  const score = cloze.blanks.reduce((acc, blank) => {
    return answers[blank.number] === blank.answer ? acc + 1 : acc;
  }, 0);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setShowResults(true);
      }}
    >
      <div className="painting-card p-4 leading-8 text-slate-800 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-500">
            完形填空（20 空）· 先在下方选题，空位会同步显示你的选项
          </p>
          <p className="text-xs text-slate-400">
            约{' '}
            {cloze.passage
              .replace(/__\(\d+\)__/g, ' ')
              .split(/\s+/)
              .filter(Boolean).length}{' '}
            词
          </p>
        </div>
        <div className="text-[15px] sm:text-base">{renderedPassage}</div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {cloze.blanks.map((blank) => {
          const selected = answers[blank.number];
          return (
            <div key={blank.number} className="painting-card p-3 sm:p-4">
              <p className="mb-2 text-sm font-semibold text-slate-900">
                ({blank.number})
              </p>
              <div className="space-y-1.5">
                {blank.options.map((opt, i) => {
                  const letter = LETTERS[i];
                  const active = selected === letter;
                  const isCorrect = showResults && blank.answer === letter;
                  const isWrong = showResults && active && blank.answer !== letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={showResults}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [blank.number]: letter }))
                      }
                      className={cn(
                        'flex w-full items-start rounded-lg border px-2.5 py-1.5 text-left text-sm',
                        active && !showResults && 'border-[#1777FF] bg-blue-50',
                        isCorrect && 'border-emerald-400 bg-emerald-50',
                        isWrong && 'border-rose-400 bg-rose-50',
                        !active && !showResults && 'border-slate-100 hover:border-[#1777FF]/40',
                      )}
                    >
                      <span className="mr-2 font-semibold text-[#1777FF]">{letter}.</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              {showResults && blank.explanation && (
                <p className="mt-2 text-xs text-slate-500">
                  答案 {blank.answer} · {blank.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!showResults ? (
        <div className="flex justify-center pt-2">
          <Button
            type="submit"
            className="h-11 rounded-full bg-[#1777FF] px-8 font-semibold hover:bg-[#0f6aef]"
          >
            提交完形 · 查看答案
          </Button>
        </div>
      ) : (
        <div className="painting-card p-5 text-center">
          <p className="text-lg font-black text-slate-900">
            完形得分：
            <span className="text-[#1777FF]">
              {score} / {cloze.blanks.length}
            </span>
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-3 rounded-full"
            onClick={() => {
              setShowResults(false);
              setAnswers({});
            }}
          >
            重新作答
          </Button>
        </div>
      )}
    </form>
  );
}

export default ClozeQuiz;
