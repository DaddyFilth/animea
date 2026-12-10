/**
 * Web grounding for prompts. Uses Wikipedia's public, key-free APIs to look up
 * the subject of a scene so the studio can render it with real-world context
 * (places, eras, technology, lore). Falls back silently when offline.
 */

export interface ResearchResult {
  query: string;
  title: string;
  description: string | null;
  extract: string;
  thumbnail: string | null;
  note: string;
}

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'than', 'that', 'this', 'these', 'those',
  'with', 'without', 'into', 'onto', 'from', 'over', 'under', 'above', 'below', 'between',
  'through', 'across', 'toward', 'towards', 'behind', 'beside', 'around', 'about', 'against',
  'while', 'during', 'before', 'after', 'above', 'below', 'there', 'here', 'where', 'when',
  'their', 'they', 'them', 'his', 'her', 'its', 'our', 'your', 'my', 'you', 'we', 'he', 'she',
  'it', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
  'did', 'will', 'would', 'shall', 'should', 'could', 'can', 'may', 'might', 'must',
  'very', 'just', 'only', 'also', 'even', 'still', 'again', 'once', 'some', 'any', 'all',
  'each', 'every', 'both', 'few', 'more', 'most', 'other', 'such', 'own', 'same', 'so',
  'out', 'up', 'down', 'off', 'in', 'on', 'at', 'to', 'of', 'by', 'for', 'as', 'near', 'far',
  'like', 'against', 'along', 'amid', 'among', 'atop', 'circa', 'despite', 'except', 'inside',
  'outside', 'past', 'per', 'since', 'until', 'via', 'within', 'worth', 'shot', 'scene',
  'camera', 'close', 'wide', 'slow', 'frame', 'video', 'film', 'light', 'lighting', 'lens',
]);

function keywords(prompt: string): string[] {
  const raw = prompt.replace(/[^a-zA-Z0-9\s'-]/g, ' ');
  const seen = new Set<string>();
  const scored: { word: string; proper: boolean; length: number }[] = [];

  for (const token of raw.split(/\s+/)) {
    const cleaned = token.replace(/^['-]+|['-]+$/g, '');
    if (cleaned.length <= 3) continue;
    const lower = cleaned.toLowerCase();
    if (STOPWORDS.has(lower) || seen.has(lower)) continue;
    seen.add(lower);
    scored.push({ word: lower, proper: /^[A-Z]/.test(cleaned), length: lower.length });
  }

  // Proper nouns (real names, places, ships, planets) are the strongest signal
  // about what the scene is actually about, so they are researched first.
  return scored
    .sort((a, b) => Number(b.proper) - Number(a.proper) || b.length - a.length)
    .map((s) => s.word);
}

async function searchTitle(query: string, signal: AbortSignal): Promise<string | null> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=1&srsearch=' +
    encodeURIComponent(query);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`search ${res.status}`);
  const json = await res.json();
  const title = json?.query?.search?.[0]?.title;
  return typeof title === 'string' && title.length > 0 ? title : null;
}

interface SummaryResponse {
  type?: string;
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: { source?: string };
}

async function fetchSummary(title: string, signal: AbortSignal): Promise<SummaryResponse> {
  const url =
    'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`summary ${res.status}`);
  return (await res.json()) as SummaryResponse;
}

export async function researchPrompt(prompt: string): Promise<ResearchResult | null> {
  const words = keywords(prompt);
  if (!words.length) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    for (const word of words.slice(0, 4)) {
      let title: string | null = null;
      try {
        title = await searchTitle(word, controller.signal);
      } catch {
        continue;
      }
      if (!title) continue;

      let summary: SummaryResponse;
      try {
        summary = await fetchSummary(title, controller.signal);
      } catch {
        continue;
      }

      if (summary.type === 'disambiguation') continue;
      const extract = (summary.extract ?? '').replace(/\s+/g, ' ').trim();
      if (!extract) continue;

      const description = summary.description?.trim() || null;
      const firstSentence = extract.split(/(?<=[.!?])\s/)[0] ?? extract;
      const note = `${summary.title ?? title}${description ? ` — ${description}` : ''}: ${firstSentence}`
        .replace(/\s+/g, ' ')
        .slice(0, 220);

      return {
        query: word,
        title: summary.title ?? title,
        description,
        extract,
        thumbnail: summary.thumbnail?.source ?? null,
        note,
      };
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Research an explicit topic (e.g. an anime series title) rather than prompt keywords. */
export async function researchTopic(topic: string): Promise<ResearchResult | null> {
  const clean = topic.trim();
  if (!clean) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const title = await searchTitle(clean, controller.signal);
    if (!title) return null;
    const summary = await fetchSummary(title, controller.signal);
    if (summary.type === 'disambiguation') return null;
    const extract = (summary.extract ?? '').replace(/\s+/g, ' ').trim();
    if (!extract) return null;
    const description = summary.description?.trim() || null;
    const firstSentence = extract.split(/(?<=[.!?])\s/)[0] ?? extract;
    return {
      query: clean,
      title: summary.title ?? title,
      description,
      extract,
      thumbnail: summary.thumbnail?.source ?? null,
      note: `${summary.title ?? title}${description ? ` — ${description}` : ''}: ${firstSentence}`
        .replace(/\s+/g, ' ')
        .slice(0, 220),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
