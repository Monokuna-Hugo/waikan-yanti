import { ALL_MODULES, ClozeSection, Paper, PaperModule } from '@/app/types';
import { segmentArticleText } from '@/app/utils/htmlToText';

/** Insert 20 blanks into the source article (demo / offline). */
function buildClozeFromArticle(article: string): ClozeSection {
  const words = article.split(/(\s+)/);
  const contentIdx = words
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => /[A-Za-z]{3,}/.test(w));

  const blanksMeta = Array.from({ length: 20 }, (_, i) => {
    const answer = (['A', 'B', 'C', 'D'] as const)[i % 4];
    return {
      number: i + 1,
      options: ['however', 'therefore', 'because', 'although'],
      answer,
      explanation: `演示空 ${i + 1}：正确答案为 ${answer}`,
    };
  });

  if (contentIdx.length < 20) {
    // fallback: append markers if article too short
    let passage = article.trim();
    blanksMeta.forEach((b) => {
      passage += ` __(${b.number})__`;
    });
    return { passage, blanks: blanksMeta };
  }

  const step = Math.max(1, Math.floor(contentIdx.length / 21));
  const picked = new Set<number>();
  for (let n = 1; n <= 20; n++) {
    const pos = Math.min(contentIdx.length - 1, n * step);
    picked.add(contentIdx[pos].i);
  }

  let blankNo = 1;
  const passage = words
    .map((w, i) => {
      if (!picked.has(i) || blankNo > 20) return w;
      const marker = `__(${blankNo})__`;
      blankNo += 1;
      return marker;
    })
    .join('');

  return { passage, blanks: blanksMeta };
}

export function buildDemoPaper(
  article: string,
  source?: string,
  modules: PaperModule[] = ALL_MODULES,
): Paper {
  const selected = modules.length ? modules : ALL_MODULES;
  const full = segmentArticleText((article || 'Demo article excerpt.').trim());
  const sentences = full
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 40)
    .slice(0, 5);

  while (sentences.length < 5) {
    sentences.push(
      `Deep work remains valuable because distraction exacts a hidden tax on complex thinking (${sentences.length + 1}).`,
    );
  }

  const reading = Array.from({ length: 5 }, (_, i) => {
    const stems = [
      'According to the passage, deep work is valuable mainly because',
      'The author suggests that open offices often',
      'Which of the following best describes the author\'s attitude toward digital tools?',
      'The word "fragmented" in the passage is closest in meaning to',
      'What can be inferred about students preparing for competitive exams?',
    ];
    const optionSets = [
      [
        'it helps people handle cognitively demanding tasks without distraction',
        'it increases the number of workplace meetings',
        'it replaces collaborative innovation completely',
        'it reduces the need for academic reading',
      ],
      [
        'protect long blocks of quiet concentration',
        'undermine the quiet needed for complex problem-solving',
        'eliminate domestic interruptions at home',
        'guarantee higher exam scores automatically',
      ],
      [
        'Wholly negative',
        'Uncritically enthusiastic',
        'Cautiously balanced',
        'Indifferent',
      ],
      ['broken into pieces', 'carefully organized', 'highly productive', 'emotionally warm'],
      [
        'Sustained attention is a transferable exam skill',
        'Notifications always improve learning outcomes',
        'Deep work is irrelevant to reading assignments',
        'Collaboration should replace all quiet study',
      ],
    ];
    return {
      content: stems[i],
      explanation: `演示解析（第 ${i + 1} 题）：请配置 DEEPSEEK_API_KEY 后生成真实题目与解析。`,
      answers: optionSets[i].map((content, oi) => ({
        content,
        isCorrect: oi === 0,
      })),
    };
  });

  const cloze = buildClozeFromArticle(full);

  return {
    title: '演示套卷 · 请配置 DeepSeek 后生成真题',
    source: source || '演示模式',
    articleExcerpt: full.slice(0, 400),
    articleText: full,
    modules: selected,
    reading: selected.includes('reading') ? reading : [],
    cloze: selected.includes('cloze') ? cloze : { passage: '', blanks: [] },
    sentenceTranslations: selected.includes('translation')
      ? sentences.map((english, i) => ({
          id: i + 1,
          english,
          reference: `【演示参考译文 ${i + 1}】深度工作之所以重要，是因为分心会给复杂思考带来隐性成本。请配置 API Key 生成真实译文。`,
          tips: '先找主谓宾，再处理从句与插入语；注意因果/对比逻辑词。',
        }))
      : [],
    passageTranslation: selected.includes('translation')
      ? {
          english: full.slice(0, Math.min(full.length, 900)),
          reference:
            '【演示篇章译文】在注意力稀缺的时代，能够不受干扰地完成高认知任务，已成为稀缺能力。请配置 DeepSeek 后生成贴近考研英语二的篇章翻译参考。',
          tips: '英二篇章翻译重忠实与通顺：专有名词可保留，长句可拆译。',
        }
      : { english: '', reference: '', tips: '' },
    essays: selected.includes('essay')
      ? [
          {
            type: 'application',
            title: '应用文：招募科研助理通知（演示）',
            prompt: `Write a notice to recruit a student for Prof. Smith's research project on campus sports activities. Specify the duties and requirements of the job.
Write your answer in about 100 words on the ANSWER SHEET.
Do not use your own name in the notice; use "Li Ming" instead. (10 points)`,
            wordLimit: 100,
            outline: [
              '标题 Notice + 开篇说明招募目的',
              '列出职责与任职要求各 2～3 条',
              '告知联系方式并以 Li Ming 落款',
            ],
            sample: `Notice

Prof. Smith is recruiting one student assistant for a research project on campus sports activities. Duties include collecting survey data, organizing weekly activity records, and assisting in simple data analysis. Applicants should be responsible, good at teamwork, and have basic English writing skills. Previous experience in campus clubs is preferred.

Please send your resume to sports.research@univ.edu by Friday.

Li Ming`,
          },
          {
            type: 'argument',
            title: '议论文：看图作文·过度依赖电子产品（演示）',
            prompt: `52. Directions:
Write an essay based on the picture/chart below. In your essay, you should
1) describe the picture/chart briefly,
2) interpret the implied meaning, and
3) give your comments.
Write your answer in 160–200 words on the ANSWER SHEET. (20 points)

【Picture】A young student sits at a desk surrounded by smartphones and tablets, while a thick stack of books remains unopened beside him. The caption reads: "Connected, yet distracted."`,
            wordLimit: 200,
            outline: [
              '简述画面：学生被电子产品包围、书本未开',
              '揭示寓意：技术便利也可能削弱专注与深度学习',
              '评论并给出平衡使用数字工具的建议',
            ],
            sample: `The picture shows a student sitting among glowing screens while a pile of books lies untouched. The caption "Connected, yet distracted" captures a familiar campus scene.

The drawing warns that digital devices, though useful, can quietly erode sustained attention. When messages and short videos interrupt reading every few minutes, deep thinking becomes harder and academic progress slows.

In my view, technology itself is neutral; unmanaged use is the real problem. Students should set device-free study blocks, keep phones out of reach during focused work, and treat online tools as aids rather than constant companions. Only then can connection serve learning instead of replacing it.`,
          },
        ]
      : [],
  };
}
