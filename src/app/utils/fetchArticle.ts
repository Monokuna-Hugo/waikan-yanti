import * as cheerio from 'cheerio';
import { htmlToText, segmentArticleText } from '@/app/utils/htmlToText';
import { SOURCES } from '@/app/sources';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export type FetchedArticle = {
  title: string;
  url: string;
  article: string;
  sourceName: string;
  via: 'rss' | 'url' | 'sample';
};

async function fetchText(url: string, accept = 'application/rss+xml, application/xml, text/xml, text/html, */*') {
  const response = await fetch(url, {
    headers: {
      'User-Agent': UA,
      Accept: accept,
    },
    next: { revalidate: 0 },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response.text();
}

function parseRssItems(xml: string): { title: string; link: string }[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const items: { title: string; link: string }[] = [];

  $('item').each((_, el) => {
    const title = $(el).find('title').first().text().trim();
    let link =
      $(el).find('link').first().text().trim() ||
      $(el).find('link').first().attr('href') ||
      '';
    // Atom fallback sometimes nested
    if (!link) {
      link = $(el).find('guid').first().text().trim();
    }
    if (title && link?.startsWith('http')) {
      items.push({ title, link });
    }
  });

  // Atom <entry>
  if (!items.length) {
    $('entry').each((_, el) => {
      const title = $(el).find('title').first().text().trim();
      const link =
        $(el).find('link[rel="alternate"]').attr('href') ||
        $(el).find('link').attr('href') ||
        '';
      if (title && link?.startsWith('http')) {
        items.push({ title, link });
      }
    });
  }

  return items;
}

async function fetchArticleBody(url: string): Promise<string | null> {
  try {
    const html = await fetchText(url, 'text/html,application/xhtml+xml');
    const text = htmlToText(html);
    if (text && text.length > 400) return segmentArticleText(text).slice(0, 50000);
    return text && text.length > 120
      ? segmentArticleText(text).slice(0, 50000)
      : null;
  } catch (e) {
    console.error('fetchArticleBody failed', url, e);
    return null;
  }
}

/**
 * Auto-fetch a recent article for a source via RSS, then extract body.
 * Falls back through multiple feed items / feeds.
 */
export async function fetchLatestArticleForSource(
  sourceId: string,
): Promise<FetchedArticle> {
  const sourceMeta = SOURCES.find((s) => s.id === sourceId);
  if (!sourceMeta) {
    throw new Error('未知外刊源');
  }
  if (sourceId === 'custom') {
    throw new Error('自定义源请粘贴链接或正文');
  }

  const feeds = sourceMeta.rssFeeds?.length
    ? sourceMeta.rssFeeds
    : sourceMeta.exampleUrl
      ? []
      : [];

  const errors: string[] = [];

  for (const feedUrl of feeds) {
    try {
      const xml = await fetchText(feedUrl);
      const items = parseRssItems(xml).slice(0, 8);
      if (!items.length) {
        errors.push(`${feedUrl}: 无条目`);
        continue;
      }

      // Prefer slightly longer articles: try a few candidates
      for (const item of items) {
        const body = await fetchArticleBody(item.link);
        if (body && body.split(/\s+/).filter(Boolean).length >= 180) {
          return {
            title: item.title,
            url: item.link,
            article: body,
            sourceName: `${sourceMeta.name} · 自动抓取`,
            via: 'rss',
          };
        }
      }
      errors.push(`${feedUrl}: 条目正文过短或抓取失败`);
    } catch (e) {
      errors.push(
        `${feedUrl}: ${e instanceof Error ? e.message : 'feed 失败'}`,
      );
    }
  }

  // Homepage link harvest fallback (lightweight)
  if (sourceMeta.exampleUrl) {
    try {
      const html = await fetchText(sourceMeta.exampleUrl, 'text/html');
      const $ = cheerio.load(html);
      const links: string[] = [];
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href') || '';
        try {
          const abs = new URL(href, sourceMeta.exampleUrl).toString();
          if (
            abs.startsWith('http') &&
            !abs.includes('#') &&
            abs !== sourceMeta.exampleUrl &&
            !links.includes(abs)
          ) {
            // Heuristic: article-like paths
            if (/\/(20\d{2}|news|article|story|us\/blog)/i.test(abs)) {
              links.push(abs);
            }
          }
        } catch {
          /* ignore bad urls */
        }
      });

      for (const link of links.slice(0, 10)) {
        const body = await fetchArticleBody(link);
        if (body && body.split(/\s+/).filter(Boolean).length >= 180) {
          const title =
            body.split(/[.!?]/)[0]?.slice(0, 80) || '自动抓取文章';
          return {
            title,
            url: link,
            article: body,
            sourceName: `${sourceMeta.name} · 自动抓取`,
            via: 'url',
          };
        }
      }
    } catch (e) {
      errors.push(
        `homepage: ${e instanceof Error ? e.message : '首页抓取失败'}`,
      );
    }
  }

  // Last resort: curated sample
  if (sourceMeta.sampleText) {
    return {
      title: sourceMeta.sampleTitle || '精选样文',
      url: sourceMeta.exampleUrl || '',
      article: segmentArticleText(sourceMeta.sampleText),
      sourceName: `${sourceMeta.name} · 精选样文（抓取失败回退）`,
      via: 'sample',
    };
  }

  throw new Error(
    `自动抓取失败：${errors.slice(0, 3).join('；') || '未知错误'}`,
  );
}

export async function fetchArticleByUrl(url: string): Promise<string | null> {
  return fetchArticleBody(url);
}
