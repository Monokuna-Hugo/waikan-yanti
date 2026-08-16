import {
  ClozeBlank,
  ClozeSection,
  EssayPrompt,
  Paper,
  PassageTranslation,
  Question,
  SentenceTranslation,
} from '@/app/types';
import { segmentArticleText } from '@/app/utils/htmlToText';

type RawReading = {
  question?: string;
  options?: string[];
  answer?: string;
  explanation?: string;
};

type RawBlank = {
  number?: number;
  options?: string[];
  answer?: string;
  explanation?: string;
};

type RawSentence = {
  english?: string;
  reference?: string;
  tips?: string;
};

type RawEssay = {
  type?: string;
  title?: string;
  prompt?: string;
  wordLimit?: number;
  outline?: string[];
  sample?: string;
};

type RawPaper = {
  title?: string;
  reading?: RawReading[];
  cloze?: {
    passage?: string;
    blanks?: RawBlank[];
  };
  sentenceTranslations?: RawSentence[];
  passageTranslation?: RawSentence;
  essays?: RawEssay[];
};

function toLetterIndex(answer: string | undefined): number {
  if (!answer) return 0;
  const letter = answer.trim().toUpperCase().charAt(0);
  const map: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
  return map[letter] ?? 0;
}

function normalizeReading(items: RawReading[] | undefined): Question[] {
  if (!items?.length) return [];
  return items.slice(0, 5).map((item, idx) => {
    const options = (item.options || []).slice(0, 4);
    while (options.length < 4) options.push(`Option ${options.length + 1}`);
    const correct = toLetterIndex(item.answer);
    return {
      content: item.question || `Reading question ${idx + 1}`,
      explanation: item.explanation,
      answers: options.map((content, i) => ({
        content,
        isCorrect: i === correct,
      })),
    };
  });
}

/** Detect CJK characters in reading stems/options (explanations may be Chinese). */
export function readingHasChinese(questions: Question[]): boolean {
  const hasCjk = (s: string) => /[\u3400-\u9fff]/.test(s);
  return questions.some(
    (q) =>
      hasCjk(q.content) || q.answers.some((a) => hasCjk(a.content)),
  );
}

/** Normalize common blank styles to __(n)__ */
function normalizeBlankMarkers(passage: string): string {
  let p = passage;
  for (let i = 1; i <= 20; i++) {
    const canonical = `__(${i})__`;
    if (p.includes(canonical)) continue;
    const patterns = [
      new RegExp(`__\\(${i}\\)(?!_)`, 'g'),
      new RegExp(`_\\(${i}\\)_`, 'g'),
      new RegExp(`\\[\\s*${i}\\s*\\]`, 'g'),
      new RegExp(`_{2,}\\s*${i}\\s*_{2,}`, 'g'),
      new RegExp(`\\(\\s*${i}\\s*\\)`, 'g'),
    ];
    for (const re of patterns) {
      if (re.test(p)) {
        p = p.replace(re, canonical);
        break;
      }
    }
  }
  return p;
}

export function countClozeWords(passage: string): number {
  return passage
    .replace(/__\(\d+\)__/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

function normalizeCloze(raw: RawPaper['cloze']): ClozeSection {
  const blanks: ClozeBlank[] = (raw?.blanks || []).slice(0, 20).map((b, i) => {
    const options = (b.options || []).slice(0, 4);
    while (options.length < 4) options.push(`option ${options.length + 1}`);
    const answerLetter = (b.answer || 'A').trim().toUpperCase().charAt(0) as
      | 'A'
      | 'B'
      | 'C'
      | 'D';
    return {
      number: b.number || i + 1,
      options,
      answer: ['A', 'B', 'C', 'D'].includes(answerLetter) ? answerLetter : 'A',
      explanation: b.explanation,
    };
  });

  return {
    passage: normalizeBlankMarkers(raw?.passage || ''),
    blanks,
  };
}

function normalizeSentences(
  items: RawSentence[] | undefined,
): SentenceTranslation[] {
  if (!items?.length) return [];
  return items.slice(0, 5).map((item, i) => ({
    id: i + 1,
    english: item.english || `Sentence ${i + 1}`,
    reference: item.reference || '（暂无参考译文）',
    tips: item.tips || '先抓主干，再补修饰成分。',
  }));
}

function normalizePassage(raw: RawPaper['passageTranslation']): PassageTranslation {
  return {
    english: raw?.english || '',
    reference: raw?.reference || '（暂无参考译文）',
    tips: raw?.tips || '注意段落衔接与关键词忠实传达。',
  };
}

function normalizeEssays(items: RawEssay[] | undefined): EssayPrompt[] {
  if (!items?.length) return [];
  return items.slice(0, 2).map((item, i) => {
    const isApp = (item.type || '').includes('app') || i === 0;
    return {
      type: isApp ? 'application' : 'argument',
      title: item.title || (isApp ? '应用文' : '议论文'),
      prompt: item.prompt || '',
      wordLimit: item.wordLimit || (isApp ? 100 : 200),
      outline: item.outline?.length
        ? item.outline
        : isApp
          ? ['开篇目的', '具体说明', '礼貌收尾']
          : ['提出观点', '论证展开', '总结升华'],
      sample: item.sample || '',
    };
  });
}

function cleanJson(content: string) {
  return content
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

export function parseCorePaperJson(
  content: string,
  articleText: string,
  source?: string,
  need: { reading?: boolean; cloze?: boolean } = { reading: true, cloze: true },
): Pick<
  Paper,
  'title' | 'source' | 'articleExcerpt' | 'articleText' | 'reading' | 'cloze'
> {
  const raw = JSON.parse(cleanJson(content)) as RawPaper;
  const reading = need.reading ? normalizeReading(raw.reading) : [];
  const cloze = need.cloze
    ? normalizeCloze(raw.cloze)
    : { passage: '', blanks: [] };

  if (need.reading && reading.length < 5) throw new Error('阅读题数量不足');
  if (need.reading && readingHasChinese(reading)) {
    throw new Error('阅读题干或选项含有中文');
  }
  if (need.cloze && (!cloze.passage || cloze.blanks.length < 20)) {
    throw new Error('完形填空不完整');
  }
  if (need.cloze) {
    const clozeWords = countClozeWords(cloze.passage);
    const sourceWords = countClozeWords(articleText);
    const minWords = Math.max(80, Math.floor(sourceWords * 0.85));
    if (clozeWords < minWords) {
      throw new Error(
        `完形篇幅偏短（约 ${clozeWords} 词，原文约 ${sourceWords} 词，至少应约 ${minWords} 词）`,
      );
    }
    for (let i = 1; i <= 20; i++) {
      if (!cloze.passage.includes(`__(${i})__`)) {
        throw new Error(`完形缺少空位标记 __(${i})__`);
      }
    }
  }

  const full = segmentArticleText(articleText);
  return {
    title: raw.title || '外刊考研英语套卷',
    source,
    articleExcerpt: full.slice(0, 400),
    articleText: full,
    reading,
    cloze,
  };
}

export function parseWritingPaperJson(
  content: string,
  need: { translation?: boolean; essay?: boolean } = {
    translation: true,
    essay: true,
  },
): {
  sentenceTranslations: SentenceTranslation[];
  passageTranslation: PassageTranslation;
  essays: EssayPrompt[];
} {
  const raw = JSON.parse(cleanJson(content)) as RawPaper;
  const sentenceTranslations = need.translation
    ? normalizeSentences(raw.sentenceTranslations)
    : [];
  const passageTranslation = need.translation
    ? normalizePassage(raw.passageTranslation)
    : { english: '', reference: '', tips: '' };
  const essays = need.essay ? normalizeEssays(raw.essays) : [];

  if (need.translation && sentenceTranslations.length < 5) {
    throw new Error('长难句翻译题数量不足');
  }
  if (need.translation && !passageTranslation.english) {
    throw new Error('篇章翻译缺失');
  }
  if (need.essay && essays.length < 2) {
    throw new Error('作文题不完整');
  }

  return { sentenceTranslations, passageTranslation, essays };
}

/** Parse independently generated essay set (application + argument). */
export function parseEssayJson(content: string): EssayPrompt[] {
  const raw = JSON.parse(cleanJson(content)) as RawPaper;
  const essays = normalizeEssays(raw.essays);
  if (essays.length < 2) {
    throw new Error('作文题不完整');
  }
  if (!essays[0].prompt.trim() || !essays[1].prompt.trim()) {
    throw new Error('作文题干缺失');
  }
  // Enforce type order & word limits for Kaoyan-style papers
  essays[0] = {
    ...essays[0],
    type: 'application',
    wordLimit: essays[0].wordLimit || 100,
  };
  essays[1] = {
    ...essays[1],
    type: 'argument',
    wordLimit: essays[1].wordLimit || 200,
  };
  return essays;
}

export function parsePaperJson(
  content: string,
  articleText: string,
  source?: string,
): Paper {
  const raw = JSON.parse(cleanJson(content)) as RawPaper;
  const core = parseCorePaperJson(content, articleText, source);
  const writing = {
    sentenceTranslations: normalizeSentences(raw.sentenceTranslations),
    passageTranslation: normalizePassage(raw.passageTranslation),
    essays: normalizeEssays(raw.essays),
  };
  if (writing.sentenceTranslations.length < 5) {
    throw new Error('长难句翻译题数量不足');
  }
  if (!writing.passageTranslation.english || writing.essays.length < 2) {
    throw new Error('翻译/作文不完整');
  }
  return {
    ...core,
    ...writing,
    modules: ['reading', 'cloze', 'translation', 'essay'],
  };
}

export function parseQuestions(questionString: string): Question[] {
  const answerMapping = { A: 1, B: 2, C: 3, D: 4 };

  const splitQuestions = questionString
    ?.split('\n\n')
    ?.map((question) => question.split('\n'));

  return splitQuestions!.map((item) => {
    const questionContent = item[0];
    const correctAnswerLetter = item[item.length - 1]
      .replace('Answer: ', '')
      .trim() as 'A' | 'B' | 'C' | 'D';
    const correctAnswerIndex = answerMapping[correctAnswerLetter] - 1;

    const answers = item.slice(1, -1).map((answer, index) => ({
      content: answer.slice(3).trim(),
      isCorrect: index === correctAnswerIndex,
    }));

    return {
      content: questionContent,
      answers,
    };
  });
}
