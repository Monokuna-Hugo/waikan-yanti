import {
  parseQuestions,
  parsePaperJson,
  parseEssayJson,
  readingHasChinese,
} from '@/app/utils/parseQuestions';

const questionString =
  'Q1: What is one key difference between Lambda and Fargate?\n' +
  'A) Programming languages supported\n' +
  'B) Pricing model\n' +
  'C) Execution environment\n' +
  'D) Scalability\n' +
  'Answer: C\n' +
  '\n' +
  'Q2: Which service is more suitable for short-lived, event-driven workloads?\n' +
  'A) Lambda\n' +
  'B) Fargate\n' +
  'C) S3\n' +
  'D) RDS\n' +
  'Answer: A\n' +
  '\n' +
  'Q3: Which of the following is a benefit of using Fargate over Lambda?\n' +
  'A) No need for container management\n' +
  'B) Integrated monitoring tools\n' +
  'C) VPC support\n' +
  'D) Integration with AWS Step Functions\n' +
  'Answer: A';

const questionsJson = [
  {
    content: 'Q1: What is one key difference between Lambda and Fargate?',
    answers: [
      { content: 'Programming languages supported', isCorrect: false },
      { content: 'Pricing model', isCorrect: false },
      { content: 'Execution environment', isCorrect: true },
      { content: 'Scalability', isCorrect: false },
    ],
  },
  {
    content:
      'Q2: Which service is more suitable for short-lived, event-driven workloads?',
    answers: [
      { content: 'Lambda', isCorrect: true },
      { content: 'Fargate', isCorrect: false },
      { content: 'S3', isCorrect: false },
      { content: 'RDS', isCorrect: false },
    ],
  },
  {
    content:
      'Q3: Which of the following is a benefit of using Fargate over Lambda?',
    answers: [
      { content: 'No need for container management', isCorrect: true },
      { content: 'Integrated monitoring tools', isCorrect: false },
      { content: 'VPC support', isCorrect: false },
      {
        content: 'Integration with AWS Step Functions',
        isCorrect: false,
      },
    ],
  },
];

describe('parseQuestions', () => {
  it('should correctly parse question string into JSON format', () => {
    const result = parseQuestions(questionString);
    expect(result).toEqual(questionsJson);
  });
});

describe('parsePaperJson', () => {
  it('parses reading + cloze + translation + essay paper', () => {
    const reading = Array.from({ length: 5 }, (_, i) => ({
      question: `Q${i + 1}`,
      options: ['a', 'b', 'c', 'd'],
      answer: 'A',
      explanation: 'ok',
    }));
    const blanks = Array.from({ length: 20 }, (_, i) => ({
      number: i + 1,
      options: ['w', 'x', 'y', 'z'],
      answer: 'B',
    }));
    const source =
      'Attention has become a scarce academic resource in the digital age and students must learn to protect long blocks of focus while reading complex arguments carefully across paragraphs that reward patience structure and evaluation rather than rapid skimming alone. '.repeat(
        8,
      );
    const passage =
      blanks
        .map(
          (_, i) =>
            `Attention has become a scarce academic resource in the digital age and students must learn to protect long blocks of focus while reading complex arguments carefully across paragraphs that reward patience structure and evaluation rather than rapid skimming alone. __(${i + 1})__`,
        )
        .join(' ') +
      ' Attention has become a scarce academic resource in the digital age and students must learn to protect long blocks of focus while reading complex arguments carefully across paragraphs that reward patience structure and evaluation rather than rapid skimming alone.';
    const sentenceTranslations = Array.from({ length: 5 }, (_, i) => ({
      english: `Hard sentence ${i + 1}.`,
      reference: `译文${i + 1}`,
      tips: '抓主干',
    }));
    const essays = [
      {
        type: 'application',
        title: 'app',
        prompt: 'p1',
        wordLimit: 100,
        outline: ['a'],
        sample: 's1',
      },
      {
        type: 'argument',
        title: 'arg',
        prompt: 'p2',
        wordLimit: 200,
        outline: ['b'],
        sample: 's2',
      },
    ];
    const paper = parsePaperJson(
      JSON.stringify({
        title: 't',
        reading,
        cloze: { passage, blanks },
        sentenceTranslations,
        passageTranslation: {
          english: 'para',
          reference: '译段',
          tips: '通顺',
        },
        essays,
      }),
      source,
      '卫报',
    );
    expect(paper.reading).toHaveLength(5);
    expect(paper.cloze.blanks).toHaveLength(20);
    expect(paper.sentenceTranslations).toHaveLength(5);
    expect(paper.essays).toHaveLength(2);
    expect(paper.modules).toEqual(['reading', 'cloze', 'translation', 'essay']);
    expect(paper.source).toBe('卫报');
    expect(paper.articleText.replace(/\s+/g, ' ').trim()).toBe(
      source.replace(/\s+/g, ' ').trim(),
    );
  });

  it('parses independently generated essays', () => {
    const essays = parseEssayJson(
      JSON.stringify({
        essays: [
          {
            type: 'application',
            title: '通知',
            prompt: 'Write a notice...\n(10 points)',
            wordLimit: 100,
            outline: ['目的'],
            sample: 'Notice\nLi Ming',
          },
          {
            type: 'argument',
            title: '看图',
            prompt: '52. Directions:\nWrite an essay...\n(20 points)',
            wordLimit: 200,
            outline: ['描述'],
            sample: 'The picture shows...',
          },
        ],
      }),
    );
    expect(essays).toHaveLength(2);
    expect(essays[0].type).toBe('application');
    expect(essays[1].type).toBe('argument');
    expect(essays[0].wordLimit).toBe(100);
    expect(essays[1].wordLimit).toBe(200);
  });

  it('detects Chinese in reading stems or options', () => {
    expect(
      readingHasChinese([
        {
          content: 'According to the passage, which is true?',
          answers: [
            { content: 'It improves focus', isCorrect: true },
            { content: 'It reduces reading', isCorrect: false },
            { content: 'It ignores students', isCorrect: false },
            { content: 'It bans technology', isCorrect: false },
          ],
        },
      ]),
    ).toBe(false);
    expect(
      readingHasChinese([
        {
          content: '根据文章，下列哪项正确？',
          answers: [
            { content: 'A', isCorrect: true },
            { content: 'B', isCorrect: false },
            { content: 'C', isCorrect: false },
            { content: 'D', isCorrect: false },
          ],
        },
      ]),
    ).toBe(true);
  });
});
