'use client';

import { SourceCard } from '@/app/types';
import { cn } from '@/lib/utils';

export function SourceGrid({
  sources,
  selectedId,
  query,
  onSelect,
}: {
  sources: SourceCard[];
  selectedId: string;
  query: string;
  onSelect: (id: string) => void;
}) {
  const q = query.trim().toLowerCase();
  const filtered = sources.filter((s) => {
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.nameEn.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q)) ||
      s.blurb.toLowerCase().includes(q)
    );
  });

  return (
    <div
      id="sources"
      className="columns-1 gap-4 sm:columns-2 lg:columns-3"
    >
      {filtered.map((source) => {
        const active = selectedId === source.id;
        return (
          <button
            key={source.id}
            type="button"
            onClick={() => onSelect(source.id)}
            className={cn(
              'painting-card mb-4 w-full break-inside-avoid overflow-hidden text-left',
              active && 'ring-2 ring-[#1777FF]',
            )}
          >
            <div
              className={cn(
                'relative flex h-36 items-end bg-gradient-to-br p-4 text-white',
                source.accent,
              )}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.25),transparent_45%)]" />
              <div className="relative">
                <p className="text-xs uppercase tracking-wider opacity-80">
                  {source.nameEn}
                </p>
                <h3 className="text-2xl font-black leading-tight">{source.name}</h3>
              </div>
            </div>
            <div className="space-y-2 p-4">
              <p className="text-sm font-semibold text-slate-900">{source.blurb}</p>
              <p className="text-xs text-slate-500">
                {source.tags.map((t) => `#${t}`).join(' · ')}
              </p>
              {active && (
                <p className="text-xs font-medium text-[#1777FF]">已选择 · 可直接生成套卷</p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
