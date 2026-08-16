'use client';

import { useState } from 'react';
import {
  PassageTranslation,
  SentenceTranslation,
} from '@/app/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function TranslationQuiz({
  sentences,
  passage,
}: {
  sentences: SentenceTranslation[];
  passage: PassageTranslation;
}) {
  const [section, setSection] = useState<'sentence' | 'passage'>('sentence');
  const [sentenceAnswers, setSentenceAnswers] = useState<Record<number, string>>(
    {},
  );
  const [passageAnswer, setPassageAnswer] = useState('');
  const [showSentence, setShowSentence] = useState(false);
  const [showPassage, setShowPassage] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('sentence')}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            section === 'sentence'
              ? 'bg-[#1777FF] text-white'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          长难句翻译 · 英一（5）
        </button>
        <button
          type="button"
          onClick={() => setSection('passage')}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            section === 'passage'
              ? 'bg-[#1777FF] text-white'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          篇章翻译 · 英二（1）
        </button>
      </div>

      {section === 'sentence' ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setShowSentence(true);
          }}
        >
          <p className="text-sm text-slate-500">
            将下列长难句译成中文。提交后显示参考译文与思路。
          </p>
          {sentences.map((item) => (
            <div key={item.id} className="painting-card space-y-3 p-4 sm:p-5">
              <p className="text-sm font-semibold text-[#1777FF]">
                句 {item.id}
              </p>
              <p className="leading-7 text-slate-800">{item.english}</p>
              <Textarea
                className="min-h-24 rounded-xl"
                placeholder="请输入中文译文…"
                value={sentenceAnswers[item.id] || ''}
                disabled={showSentence}
                onChange={(e) =>
                  setSentenceAnswers((prev) => ({
                    ...prev,
                    [item.id]: e.target.value,
                  }))
                }
              />
              {showSentence && (
                <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
                  <p>
                    <span className="font-semibold text-slate-700">你的译文：</span>
                    {sentenceAnswers[item.id]?.trim() || '（未作答）'}
                  </p>
                  <p>
                    <span className="font-semibold text-emerald-700">
                      参考译文：
                    </span>
                    {item.reference}
                  </p>
                  <p className="text-slate-500">思路：{item.tips}</p>
                </div>
              )}
            </div>
          ))}
          {!showSentence ? (
            <div className="flex justify-center">
              <Button
                type="submit"
                className="h-11 rounded-full bg-[#1777FF] px-8 font-semibold hover:bg-[#0f6aef]"
              >
                提交长难句 · 查看参考译文
              </Button>
            </div>
          ) : (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setShowSentence(false);
                  setSentenceAnswers({});
                }}
              >
                重新作答
              </Button>
            </div>
          )}
        </form>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setShowPassage(true);
          }}
        >
          <div className="painting-card space-y-3 p-4 sm:p-5">
            <p className="text-sm text-slate-500">
              考研英语二风格：将短文译成中文，注重忠实与通顺。
            </p>
            <p className="leading-7 text-slate-800 whitespace-pre-wrap">
              {passage.english}
            </p>
            <Textarea
              className="min-h-40 rounded-xl"
              placeholder="请输入篇章中文译文…"
              value={passageAnswer}
              disabled={showPassage}
              onChange={(e) => setPassageAnswer(e.target.value)}
            />
            {showPassage && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
                <p>
                  <span className="font-semibold text-slate-700">你的译文：</span>
                  {passageAnswer.trim() || '（未作答）'}
                </p>
                <p>
                  <span className="font-semibold text-emerald-700">
                    参考译文：
                  </span>
                  {passage.reference}
                </p>
                <p className="text-slate-500">思路：{passage.tips}</p>
              </div>
            )}
          </div>
          {!showPassage ? (
            <div className="flex justify-center">
              <Button
                type="submit"
                className="h-11 rounded-full bg-[#1777FF] px-8 font-semibold hover:bg-[#0f6aef]"
              >
                提交篇章翻译 · 查看参考
              </Button>
            </div>
          ) : (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setShowPassage(false);
                  setPassageAnswer('');
                }}
              >
                重新作答
              </Button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
