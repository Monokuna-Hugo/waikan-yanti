'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Question } from '@/app/types';
import { cn } from '@/lib/utils';

function ReadingQuiz({
  questions,
  articleText,
}: {
  questions: Question[];
  articleText: string;
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [expandPassage, setExpandPassage] = useState(true);

  const handleChange = (questionIndex: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: value }));
  };

  const score = questions.reduce((acc, question, qIdx) => {
    const userAnswerIndex = parseInt(answers[qIdx], 10);
    if (question.answers[userAnswerIndex]?.isCorrect) return acc + 1;
    return acc;
  }, 0);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setShowResults(true);
      }}
    >
      {articleText ? (
        <div className="painting-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900">阅读原文</h3>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-slate-400">
                {articleText.split(/\s+/).filter(Boolean).length} 词
              </span>
              <button
                type="button"
                className="font-medium text-[#1777FF]"
                onClick={() => setExpandPassage((v) => !v)}
              >
                {expandPassage ? '收起' : '展开全文'}
              </button>
            </div>
          </div>
          <div
            className={cn(
              'max-h-none break-words text-[15px] leading-7 text-slate-800',
              !expandPassage && 'line-clamp-6',
            )}
          >
            {articleText
              .split(/\n\s*\n/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((para, i) => (
                <p
                  key={i}
                  className="mb-4 text-justify indent-[2em] last:mb-0"
                >
                  {para}
                </p>
              ))}
          </div>
        </div>
      ) : null}

      {questions.map((question, qIdx) => {
        const userAnswerIndex = parseInt(answers[qIdx], 10);
        const userAnswer = question.answers[userAnswerIndex];
        const correctAnswer = question.answers.find((a) => a.isCorrect);
        const letters = ['A', 'B', 'C', 'D'];

        return (
          <div key={qIdx} className="painting-card p-4 sm:p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-900">
              {qIdx + 1}. {question.content.replace(/^Q\d+:\s*/i, '')}
            </h3>
            <RadioGroup
              className="space-y-2"
              value={
                Number.isFinite(userAnswerIndex)
                  ? String(userAnswerIndex)
                  : undefined
              }
              onValueChange={(value) => handleChange(qIdx, value)}
            >
              {question.answers.map((answer, aIdx) => (
                <label
                  key={aIdx}
                  htmlFor={`rq${qIdx}a${aIdx}`}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 px-3 py-2.5 text-sm hover:border-[#1777FF]/40',
                    showResults &&
                      answer.isCorrect &&
                      'border-emerald-300 bg-emerald-50',
                    showResults &&
                      userAnswerIndex === aIdx &&
                      !answer.isCorrect &&
                      'border-rose-300 bg-rose-50',
                  )}
                >
                  <RadioGroupItem
                    value={String(aIdx)}
                    id={`rq${qIdx}a${aIdx}`}
                    disabled={showResults}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="mr-2 font-semibold text-[#1777FF]">
                      {letters[aIdx]}.
                    </span>
                    {answer.content}
                  </span>
                </label>
              ))}
            </RadioGroup>
            {showResults && (
              <div className="mt-3 space-y-1 text-sm">
                {userAnswer?.isCorrect ? (
                  <p className="font-medium text-emerald-600">回答正确</p>
                ) : (
                  <p className="font-medium text-rose-600">
                    回答错误 · 正确答案：{correctAnswer?.content}
                  </p>
                )}
                {question.explanation && (
                  <p className="text-slate-500">解析：{question.explanation}</p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {!showResults ? (
        <div className="flex justify-center pt-2">
          <Button
            type="submit"
            className="h-11 rounded-full bg-[#1777FF] px-8 font-semibold hover:bg-[#0f6aef]"
          >
            提交阅读题 · 查看答案
          </Button>
        </div>
      ) : (
        <div className="painting-card p-5 text-center">
          <p className="text-lg font-black text-slate-900">
            阅读得分：
            <span className="text-[#1777FF]">
              {score} / {questions.length}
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

export default ReadingQuiz;
