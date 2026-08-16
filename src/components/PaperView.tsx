'use client';

import { useMemo, useState } from 'react';
import { Paper, PaperModule } from '@/app/types';
import ReadingQuiz from '@/components/ReadingQuiz';
import ClozeQuiz from '@/components/ClozeQuiz';
import TranslationQuiz from '@/components/TranslationQuiz';
import EssayQuiz from '@/components/EssayQuiz';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const TAB_META: { id: PaperModule; label: string }[] = [
  { id: 'reading', label: '阅读（5）' },
  { id: 'cloze', label: '完形（20）' },
  { id: 'translation', label: '翻译' },
  { id: 'essay', label: '作文' },
];

export default function PaperView({
  paper,
  onReset,
}: {
  paper: Paper;
  onReset: () => void;
}) {
  const tabs = useMemo(
    () =>
      TAB_META.filter((t) =>
        (paper.modules?.length ? paper.modules : TAB_META.map((x) => x.id)).includes(
          t.id,
        ),
      ),
    [paper.modules],
  );

  const [tab, setTab] = useState<PaperModule>(tabs[0]?.id || 'reading');

  const active = tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <div className="painting-card overflow-hidden">
        <div className="bg-gradient-to-r from-[#1777FF] to-[#3b8bff] px-5 py-6 text-white sm:px-8">
          <p className="text-xs uppercase tracking-wider text-white/80">
            {paper.source || '外刊研题'} · 自由组卷
          </p>
          <h2 className="mt-1 text-2xl font-black sm:text-3xl">{paper.title}</h2>
          <p className="mt-2 text-sm text-white/90">
            已含题型：
            {(paper.modules?.length
              ? paper.modules
              : ['reading', 'cloze', 'translation', 'essay']
            )
              .map((m) =>
                m === 'reading'
                  ? '阅读'
                  : m === 'cloze'
                    ? '完形'
                    : m === 'translation'
                      ? '翻译'
                      : '作文',
              )
              .join(' / ')}
          </p>
        </div>
        <div className="sticky top-14 z-30 flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white/95 px-4 py-3 backdrop-blur">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-medium sm:px-4',
                active === item.id
                  ? 'bg-[#1777FF] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {item.label}
            </button>
          ))}
          <Button
            type="button"
            variant="ghost"
            className="ml-auto text-slate-500"
            onClick={onReset}
          >
            换一篇再出卷
          </Button>
        </div>
      </div>

      {active === 'reading' && (
        <ReadingQuiz
          questions={paper.reading}
          articleText={paper.articleText || paper.articleExcerpt || ''}
        />
      )}
      {active === 'cloze' && <ClozeQuiz cloze={paper.cloze} />}
      {active === 'translation' && (
        <TranslationQuiz
          sentences={paper.sentenceTranslations}
          passage={paper.passageTranslation}
        />
      )}
      {active === 'essay' && <EssayQuiz essays={paper.essays} />}
    </div>
  );
}
