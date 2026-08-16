/** Standalone smoke test without Next/SWC */
function toLetterIndex(answer) {
  if (!answer) return 0;
  const letter = answer.trim().toUpperCase().charAt(0);
  const map = { A: 0, B: 1, C: 2, D: 3 };
  return map[letter] ?? 0;
}

function normalizeReading(items) {
  return items.slice(0, 5).map((item, idx) => {
    const options = (item.options || []).slice(0, 4);
    while (options.length < 4) options.push(`选项 ${options.length + 1}`);
    const correct = toLetterIndex(item.answer);
    return {
      content: item.question || `阅读题 ${idx + 1}`,
      answers: options.map((content, i) => ({
        content,
        isCorrect: i === correct,
      })),
    };
  });
}

function normalizeCloze(raw) {
  const blanks = (raw?.blanks || []).slice(0, 20).map((b, i) => ({
    number: b.number || i + 1,
    options: (b.options || []).slice(0, 4),
    answer: (b.answer || 'A').trim().toUpperCase().charAt(0),
  }));
  return { passage: raw?.passage || '', blanks };
}

function parsePaperJson(content, articleExcerpt, source) {
  const raw = JSON.parse(content);
  const reading = normalizeReading(raw.reading);
  const cloze = normalizeCloze(raw.cloze);
  if (reading.length < 5) throw new Error('阅读题数量不足');
  if (!cloze.passage || cloze.blanks.length < 20) throw new Error('完形填空不完整');
  return {
    title: raw.title || '外刊考研英语套卷',
    source,
    articleExcerpt: articleExcerpt.slice(0, 1200),
    reading,
    cloze,
  };
}

const reading = Array.from({ length: 5 }, (_, i) => ({
  question: `Q${i + 1}`,
  options: ['a', 'b', 'c', 'd'],
  answer: 'A',
}));
const blanks = Array.from({ length: 20 }, (_, i) => ({
  number: i + 1,
  options: ['w', 'x', 'y', 'z'],
  answer: 'B',
}));
const passage = blanks.map((_, i) => `__(${i + 1})__`).join(' ');
const paper = parsePaperJson(
  JSON.stringify({ title: 't', reading, cloze: { passage, blanks } }),
  'excerpt',
  '卫报',
);

if (paper.reading.length !== 5) throw new Error('reading fail');
if (paper.cloze.blanks.length !== 20) throw new Error('cloze fail');
if (paper.source !== '卫报') throw new Error('source fail');
console.log('SMOKE_OK', paper.reading.length, paper.cloze.blanks.length, paper.source);
