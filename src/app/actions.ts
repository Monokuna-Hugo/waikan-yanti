'use server';

import OpenAI from 'openai';
import { deepseekApiKey, deepseekBaseUrl, resolveDeepseekModel } from './config';
import {
  EssayPrompt,
  EssayScore,
  EssayScoreResponse,
  Paper,
  PaperModule,
  PaperResponse,
  ALL_MODULES,
} from '@/app/types';
import {
  parseCorePaperJson,
  parseEssayJson,
  parseWritingPaperJson,
} from '@/app/utils/parseQuestions';
import { buildDemoPaper } from '@/app/utils/demoPaper';
import {
  fetchArticleByUrl,
  fetchLatestArticleForSource,
} from '@/app/utils/fetchArticle';
import { segmentArticleText } from '@/app/utils/htmlToText';
import { consumeUserQuota, getUserQuotaStatus, savePaperForUser } from '@/db/users';
import { getSessionUser } from '@/lib/auth/session';
import { SOURCES } from './sources';

export type FetchArticleResponse = {
  title?: string;
  url?: string;
  article?: string;
  sourceName?: string;
  via?: string;
  error?: { title: string; description: string };
};

async function finalizePaper(
  paper: Paper,
  model: string,
): Promise<PaperResponse> {
  const session = await getSessionUser();
  if (!session) {
    return { paper, saved: false };
  }

  const status = getUserQuotaStatus(session.id);
  if (!status.isPro && status.remaining <= 0) {
    return {
      error: {
        title: '今日免费额度已用完',
        description: '开通 Pro 可无限组卷，或明天再来。登录用户额度保存在数据库中。',
      },
    };
  }

  const quota = consumeUserQuota(session.id);
  if (!quota.ok) {
    return {
      error: {
        title: '今日免费额度已用完',
        description: '开通 Pro 可无限组卷，或明天再来。',
      },
    };
  }

  const saved = savePaperForUser({
    userId: session.id,
    paper,
    model,
  });
  return { paper, paperId: saved.id, saved: true };
}
function parseModules(formData: FormData): PaperModule[] {
  const raw = String(formData.get('modules') || '');
  const list = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean) as PaperModule[];
  const valid = list.filter((m) => ALL_MODULES.includes(m));
  return valid.length ? valid : ALL_MODULES;
}

function countWords(text: string): number {
  return text
    .replace(/__\(\d+\)__/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

function corePrompt(
  needReading: boolean,
  needCloze: boolean,
  sourceWordCount: number,
) {
  const clozeMin = Math.max(120, Math.floor(sourceWordCount * 0.85));
  return `你是考研英语命题专家。根据外刊文章命制题目。
必须只输出合法 JSON（不要 markdown）：
{
  "title": "套卷标题（可用中文）",
  "reading": [{"question":"English stem only","options":["English A","English B","English C","English D"],"answer":"A","explanation":"中文解析"}],
  "cloze": {
    "passage": "English cloze passage with __(1)__ … __(20)__",
    "blanks": [{"number":1,"options":["however","therefore","because","although"],"answer":"B","explanation":"中文"}]
  }
}
要求：
${
  needReading
    ? `1) reading 恰好 5 题，紧扣所给外刊全文（主旨/细节/推断/态度/词义）。
   硬性语言要求：question（题干）与 options（四个选项）必须全部为英文，禁止出现任何汉字；explanation 用中文。题干风格贴近考研英语阅读理解真题（如 According to the passage, / The author suggests that / The word "…" most probably means）。`
    : '1) reading 输出空数组 []；'
}
${
  needCloze
    ? `2) cloze.passage 必须基于所给原文：可删减句子/短语，但不得另起炉灶写短文；完形词数应与原文基本一致（原文约 ${sourceWordCount} 词，完形不得少于 ${clozeMin} 词）；恰好 20 个空，标记严格使用 __(1)__ … __(20)__，空位均匀分布；考查逻辑衔接、固定搭配与上下文词义；passage 与 options 必须为英文，禁止汉字；explanation 可用中文；`
    : '2) cloze.passage 为空字符串，blanks 为空数组；'
}
3) answer 仅 A/B/C/D。`;
}

function translationPrompt() {
  return `你是考研英语命题专家。根据外刊文章命制翻译题（不含作文）。
只输出合法 JSON：
{
  "sentenceTranslations": [{"english":"...","reference":"...","tips":"..."}],
  "passageTranslation": {"english":"...","reference":"...","tips":"..."}
}
要求：
1) sentenceTranslations 恰好 5；从外刊原文抽取长难句，reference/tips 用中文；
2) passageTranslation.english 约 140～180 词完整段落，须来自或忠实改写原文。`;
}

function essayPrompt() {
  return `你是考研英语命题专家。独立命制考研英语作文题（应用文+议论文）。
严禁依赖、引用、改写或续写任何外刊文章；话题须自拟校园/社会/教育等常见考研素材。
只输出合法 JSON：
{
  "essays": [
    {"type":"application","title":"...","prompt":"...","wordLimit":100,"outline":["..."],"sample":"..."},
    {"type":"argument","title":"...","prompt":"...","wordLimit":200,"outline":["..."],"sample":"..."}
  ]
}
要求：
1) essays 恰好 2 篇，顺序固定：先 application，后 argument。
2) 应用文 prompt 须为完整英文题干（可多行），风格贴近真题，例如：
"Write a notice to recruit a student for Prof. Smith's research project on campus sports activities. Specify the duties and requirements of the job.
Write your answer in about 100 words on the ANSWER SHEET.
Do not use your own name in the notice; use \\"Li Ming\\" instead. (10 points)"
体裁可为 notice / letter / email / memo 等；须自拟具体场景与任务；署名或落款规定使用 Li Ming；wordLimit=100。
3) 议论文 prompt 须为完整英文 Directions（可多行），结构贴近：
"52. Directions:
Write an essay based on the picture/chart below. In your essay, you should
1) describe the picture/chart briefly,
2) interpret the implied meaning, and
3) give your comments.
Write your answer in 160–200 words on the ANSWER SHEET. (20 points)"
因无法展示真实图片，必须在题干中用【Picture】或【Chart】附上简洁的画面/数据文字说明（可中英），供考生“看图写作”；话题自拟；wordLimit=200。
4) title 用中文简述题型与话题；outline 用中文写作思路 3～5 条；sample 为对应英文范文（应用文约 100 词，议论文约 160～200 词）。
5) 不要输出与外刊原文相关的提示或素材。`;
}

async function resolveArticle(formData: FormData): Promise<{
  article: string;
  source?: string;
}> {
  const sourceId = String(formData.get('sourceId') || '');
  const sourceMeta = SOURCES.find((s) => s.id === sourceId);
  const autoFetch = String(formData.get('autoFetch') || '') === '1';

  const pasted = String(formData.get('article') || '').trim();
  if (pasted.length > 120) {
    return {
      article: segmentArticleText(pasted).slice(0, 50000),
      source: sourceMeta?.name,
    };
  }

  const url = String(formData.get('url') || '').trim();
  if (url.startsWith('http')) {
    try {
      const text = await fetchArticleByUrl(url);
      if (text && text.length > 120) {
        return {
          article: segmentArticleText(text).slice(0, 50000),
          source: sourceMeta?.name || url,
        };
      }
    } catch (e) {
      console.error('URL fetch failed', e);
    }
  }

  // Auto-fetch latest from selected source (default for non-custom sources)
  if (sourceId && sourceId !== 'custom' && (autoFetch || !pasted)) {
    try {
      const fetched = await fetchLatestArticleForSource(sourceId);
      return {
        article: segmentArticleText(fetched.article).slice(0, 50000),
        source: fetched.title
          ? `${fetched.sourceName} · ${fetched.title}`
          : fetched.sourceName,
      };
    } catch (e) {
      console.error('auto fetch failed', e);
      // fall through to sample
    }
  }

  if (sourceMeta?.sampleText) {
    return {
      article: segmentArticleText(sourceMeta.sampleText),
      source: `${sourceMeta.name} · 精选样文`,
    };
  }

  throw new Error('EMPTY_ARTICLE');
}

export async function fetchLatestArticleAction(
  sourceId: string,
): Promise<FetchArticleResponse> {
  try {
    if (!sourceId || sourceId === 'custom') {
      return {
        error: {
          title: '请先选择外刊源',
          description: '卫报 / Nature / BBC 等支持一键抓取；自定义请粘贴正文。',
        },
      };
    }
    const fetched = await fetchLatestArticleForSource(sourceId);
    return {
      title: fetched.title,
      url: fetched.url,
      article: segmentArticleText(fetched.article),
      sourceName: fetched.sourceName,
      via: fetched.via,
    };
  } catch (e) {
    console.error(e);
    return {
      error: {
        title: '自动抓取失败',
        description:
          e instanceof Error
            ? e.message
            : '外刊站点暂时不可用，可改用样文或粘贴正文。',
      },
    };
  }
}

function getClient() {
  return new OpenAI({
    apiKey: deepseekApiKey,
    baseURL: deepseekBaseUrl,
  });
}

export async function generatePaper(
  _previousState: PaperResponse | null,
  formData: FormData,
): Promise<PaperResponse> {
  let article: string;
  let source: string | undefined;
  const modules = parseModules(formData);
  const model = resolveDeepseekModel(String(formData.get('model') || ''));
  const needReading = modules.includes('reading');
  const needCloze = modules.includes('cloze');
  const needTranslation = modules.includes('translation');
  const needEssay = modules.includes('essay');
  const needCore = needReading || needCloze;
  const needWriting = needTranslation || needEssay;
  const needsArticle = needCore || needTranslation;

  // Logged-in users: check DB quota before expensive generation
  const session = await getSessionUser();
  if (session) {
    const status = getUserQuotaStatus(session.id);
    if (!status.isPro && status.remaining <= 0) {
      return {
        error: {
          title: '今日免费额度已用完',
          description:
            '开通 Pro 可无限组卷。登录用户的额度与套卷保存在本地数据库。',
        },
      };
    }
  }

  if (!needCore && !needWriting) {
    return {
      error: {
        title: '请至少选择一种题型',
        description: '自由组卷需要勾选阅读 / 完形 / 翻译 / 作文中的至少一项。',
      },
    };
  }

  if (needsArticle) {
    try {
      const resolved = await resolveArticle(formData);
      article = resolved.article;
      source = resolved.source;
    } catch {
      return {
        error: {
          title: '还没有可用文章',
          description:
            '阅读 / 完形 / 翻译需要外刊原文：请选择外刊源或粘贴正文 / 链接。作文可单独勾选、无需原文。',
        },
      };
    }
  } else {
    article = '';
    source = '独立作文命题';
  }

  if (!deepseekApiKey) {
    return finalizePaper(buildDemoPaper(article, source, modules), model);
  }

  const client = getClient();
  const sourceWordCount = countWords(article);

  try {
    const tasks: Promise<unknown>[] = [];
    if (needCore) {
      tasks.push(
        client.chat.completions.create({
          model,
          temperature: 0.6,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: corePrompt(needReading, needCloze, sourceWordCount),
            },
            {
              role: 'user',
              content: `外刊来源：${source || '用户提供'}\n\n文章正文：\n${article}`,
            },
          ],
        }),
      );
    }
    if (needTranslation) {
      tasks.push(
        client.chat.completions.create({
          model,
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: translationPrompt(),
            },
            {
              role: 'user',
              content: `外刊来源：${source || '用户提供'}\n\n文章正文：\n${article}`,
            },
          ],
        }),
      );
    }
    if (needEssay) {
      tasks.push(
        client.chat.completions.create({
          model,
          temperature: 0.85,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: essayPrompt(),
            },
            {
              role: 'user',
              content:
                '请独立命制一套考研英语作文题（应用文 + 看图/图表议论文），不要使用或提及任何外刊原文。每次换新话题与场景。',
            },
          ],
        }),
      );
    }

    const results = await Promise.all(tasks);
    let idx = 0;
    const coreRes = needCore
      ? (results[idx++] as Awaited<
          ReturnType<typeof client.chat.completions.create>
        >)
      : null;
    const translationRes = needTranslation
      ? (results[idx++] as Awaited<
          ReturnType<typeof client.chat.completions.create>
        >)
      : null;
    const essayRes = needEssay
      ? (results[idx++] as Awaited<
          ReturnType<typeof client.chat.completions.create>
        >)
      : null;

    const core = needCore
      ? await (async () => {
          const firstContent = coreRes!.choices[0]?.message?.content || '{}';
          try {
            return parseCorePaperJson(firstContent, article, source, {
              reading: needReading,
              cloze: needCloze,
            });
          } catch (err) {
            const msg = err instanceof Error ? err.message : '';
            const shouldRetry =
              (needCloze && msg.includes('完形篇幅')) ||
              (needReading && msg.includes('阅读题干或选项含有中文'));
            if (shouldRetry) {
              const emphasis = msg.includes('阅读题干或选项含有中文')
                ? '特别强调：阅读题 question 与 options 必须全部为英文，禁止任何汉字；仅 explanation 可用中文。'
                : '特别强调：必须紧贴原文删减挖空，完形词数不得明显短于原文；禁止另写短文。';
              const retry = await client.chat.completions.create({
                model,
                temperature: 0.45,
                response_format: { type: 'json_object' },
                messages: [
                  {
                    role: 'system',
                    content: `${corePrompt(needReading, needCloze, sourceWordCount)}
${emphasis}`,
                  },
                  {
                    role: 'user',
                    content: `外刊来源：${source || '用户提供'}\n\n文章正文：\n${article}`,
                  },
                ],
              });
              return parseCorePaperJson(
                retry.choices[0]?.message?.content || '{}',
                article,
                source,
                { reading: needReading, cloze: needCloze },
              );
            }
            throw err;
          }
        })()
      : {
          title: needEssay && !needTranslation ? '考研英语作文套题' : '外刊考研英语套卷',
          source,
          articleExcerpt: article ? article.slice(0, 400) : '作文为独立命题，不依据外刊原文。',
          articleText: article,
          reading: [],
          cloze: { passage: '', blanks: [] },
        };

    const writing = needTranslation
      ? parseWritingPaperJson(
          translationRes!.choices[0]?.message?.content || '{}',
          { translation: true, essay: false },
        )
      : {
          sentenceTranslations: [],
          passageTranslation: { english: '', reference: '', tips: '' },
          essays: [],
        };

    const essays = needEssay
      ? parseEssayJson(essayRes!.choices[0]?.message?.content || '{}')
      : [];

    return finalizePaper(
      {
        ...core,
        sentenceTranslations: writing.sentenceTranslations,
        passageTranslation: writing.passageTranslation,
        essays,
        modules,
      },
      model,
    );
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : '';
    return {
      error: {
        title: '出题失败',
        description: message.includes('完形篇幅')
          ? `${message}。请再生成一次，完形须基于原文删减挖空、篇幅与原文接近。`
          : message.includes('阅读题干或选项含有中文')
            ? '阅读题干与选项须为英文。请再生成一次。'
            : message.includes('作文')
            ? `${message}。请重试独立作文命题。`
            : 'DeepSeek 调用或解析出错。请检查 API Key，或稍后重试。',
      },
    };
  }
}

function demoScoreEssay(essay: EssayPrompt, answer: string): EssayScore {
  const maxScore = essay.type === 'application' ? 10 : 20;
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const ratio = Math.min(1, words / Math.max(40, essay.wordLimit * 0.6));
  const score = Math.round(maxScore * (0.55 + ratio * 0.4));
  return {
    score: Math.min(maxScore, score),
    maxScore,
    band: score >= maxScore * 0.8 ? '良好（演示）' : '及格（演示）',
    strengths: ['已提交完整作答', '覆盖题干基本要求（演示评分）'],
    improvements: [
      '配置 DEEPSEEK_API_KEY 后可获得更细致的语言与结构点评',
      `建议词数接近 ${essay.wordLimit}`,
    ],
    rewrittenHint: essay.sample.slice(0, 180),
  };
}

export async function scoreEssays(
  _prev: EssayScoreResponse | null,
  formData: FormData,
): Promise<EssayScoreResponse> {
  const rawEssays = String(formData.get('essaysJson') || '');
  const rawAnswers = String(formData.get('answersJson') || '');

  let essays: EssayPrompt[] = [];
  let answers: string[] = [];
  try {
    essays = JSON.parse(rawEssays) as EssayPrompt[];
    answers = JSON.parse(rawAnswers) as string[];
  } catch {
    return {
      error: {
        title: '提交数据无效',
        description: '请重新填写作文后再提交评分。',
      },
    };
  }

  if (!essays.length || answers.length !== essays.length) {
    return {
      error: {
        title: '请完成两道作文',
        description: '应用文与议论文都需要填写后再评分。',
      },
    };
  }

  if (!deepseekApiKey) {
    return {
      scores: essays.map((essay, i) => demoScoreEssay(essay, answers[i] || '')),
    };
  }

  const model = resolveDeepseekModel(String(formData.get('model') || ''));

  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `你是考研英语作文阅卷老师。按题型满分评分：应用文满分 10 分，议论文满分 20 分。
只输出 JSON：
{"scores":[{"score":8,"maxScore":10,"band":"良好","strengths":["..."],"improvements":["..."],"rewrittenHint":"一句改进提示"}]}
scores 数组顺序与输入作文一致；每项 maxScore 必须与该题型一致。`,
        },
        {
          role: 'user',
          content: essays
            .map(
              (e, i) =>
                `【作文${i + 1}·${e.type}】题干：${e.prompt}\n词数要求：${e.wordLimit}\n参考范文：${e.sample}\n学生作答：${answers[i]}`,
            )
            .join('\n\n'),
        },
      ],
    });

    const text = completion.choices[0]?.message?.content || '{}';
    const cleaned = text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
    const parsed = JSON.parse(cleaned) as { scores?: EssayScore[] };
    if (!parsed.scores?.length) {
      throw new Error('empty scores');
    }
    return { scores: parsed.scores.slice(0, essays.length) };
  } catch (e) {
    console.error(e);
    return {
      error: {
        title: '评分失败',
        description: '请稍后重试，或检查 DeepSeek API Key。',
      },
    };
  }
}
