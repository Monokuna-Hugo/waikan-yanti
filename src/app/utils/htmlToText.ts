import * as cheerio from 'cheerio';

/**
 * Turn scraped / pasted article text into readable paragraphs.
 * Keeps existing blank-line breaks; otherwise groups sentences.
 */
export function segmentArticleText(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return '';

  const existing = normalized
    .split(/\n\s*\n/)
    .map((p) => p.replace(/[ \t]+/g, ' ').replace(/\n+/g, ' ').trim())
    .filter(Boolean);

  if (existing.length >= 2) {
    return existing.join('\n\n');
  }

  const single = (existing[0] || normalized).replace(/\s+/g, ' ').trim();
  const sentences =
    single.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g)?.map((s) => s.trim()) || [
      single,
    ];

  const paragraphs: string[] = [];
  let buffer: string[] = [];
  let words = 0;

  for (const sentence of sentences) {
    if (!sentence) continue;
    buffer.push(sentence);
    words += sentence.split(/\s+/).filter(Boolean).length;
    // ~2–3 sentences or ~80–110 words per paragraph
    if (
      buffer.length >= 3 ||
      (buffer.length >= 2 && words >= 80) ||
      words >= 110
    ) {
      paragraphs.push(buffer.join(' '));
      buffer = [];
      words = 0;
    }
  }
  if (buffer.length) {
    paragraphs.push(buffer.join(' '));
  }

  return paragraphs.join('\n\n');
}

export function htmlToText(html: string): string | null {
  try {
    const $ = cheerio.load(html);

    $(
      'script, style, noscript, iframe, svg, nav, footer, header, aside, form, button',
    ).remove();

    let $scope = $('article').first();
    if (!$scope.length) $scope = $('[role="main"]').first();
    if (!$scope.length) $scope = $('main').first();
    if (!$scope.length) $scope = $('body');

    const paragraphs: string[] = [];
    const seen = new Set<string>();

    const push = (raw: string) => {
      const t = raw.replace(/\s+/g, ' ').trim();
      if (t.length < 25) return;
      if (/^(share|subscribe|sign in|log in|cookie|advertisement)/i.test(t)) {
        return;
      }
      const key = t.slice(0, 120).toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      paragraphs.push(t);
    };

    $scope.find('p, h1, h2, h3, h4, h5, h6, blockquote').each((_, el) => {
      // Avoid double-counting nested blocks
      if ($(el).parents('p, blockquote').length) return;
      push($(el).text());
    });

    if (paragraphs.length < 2) {
      $scope.find('li').each((_, el) => {
        if ($(el).parents('li').length) return;
        push($(el).text());
      });
    }

    if (paragraphs.length >= 1) {
      return segmentArticleText(paragraphs.join('\n\n'));
    }

    const fallback = $scope.text().replace(/\s+/g, ' ').trim();
    if (fallback.length > 80) {
      return segmentArticleText(fallback);
    }

    return null;
  } catch (error) {
    console.error('Error parsing HTML:', error);
    return null;
  }
}
