export type Answer = {
  content: string;
  isCorrect: boolean;
};

export type Question = {
  content: string;
  answers: Answer[];
  explanation?: string;
};

export type ClozeBlank = {
  number: number;
  options: string[];
  answer: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
};

export type ClozeSection = {
  passage: string;
  blanks: ClozeBlank[];
};

export type SentenceTranslation = {
  id: number;
  english: string;
  reference: string;
  tips: string;
};

export type PassageTranslation = {
  english: string;
  reference: string;
  tips: string;
};

export type EssayPrompt = {
  type: 'application' | 'argument';
  title: string;
  prompt: string;
  wordLimit: number;
  outline: string[];
  sample: string;
};

export type PaperModule = 'reading' | 'cloze' | 'translation' | 'essay';

export const ALL_MODULES: PaperModule[] = [
  'reading',
  'cloze',
  'translation',
  'essay',
];

export type Paper = {
  title: string;
  source?: string;
  /** Short blurb for header */
  articleExcerpt: string;
  /** Full(ish) source text for reading comprehension */
  articleText: string;
  modules: PaperModule[];
  reading: Question[];
  cloze: ClozeSection;
  sentenceTranslations: SentenceTranslation[];
  passageTranslation: PassageTranslation;
  essays: EssayPrompt[];
};

export type EssayScore = {
  score: number;
  maxScore: number;
  band: string;
  strengths: string[];
  improvements: string[];
  rewrittenHint?: string;
};

export type EssayScoreResponse = {
  scores?: EssayScore[];
  error?: ErrorType;
};

export type ErrorType = {
  title: string;
  description: string;
};

export type PaperResponse = {
  paper?: Paper;
  paperId?: string;
  saved?: boolean;
  error?: ErrorType;
};

export type QuestionsResponse = {
  questions?: Question[];
  error?: ErrorType;
};

export type SourceCard = {
  id: string;
  name: string;
  nameEn: string;
  tags: string[];
  blurb: string;
  accent: string;
  exampleUrl: string;
  /** Public RSS feeds for auto-fetch (tried in order) */
  rssFeeds?: string[];
  sampleTitle: string;
  sampleText: string;
};
