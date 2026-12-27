import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  parseTagValue: false,
  isArray: (name) => name === 'item' || name === 'enclosure',
});

const text = (v) => {
  const s = v && typeof v === 'object' ? v['#text'] : v;
  return String(s ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
};

const webUrl = (v) => (/^https?:\/\//i.test(text(v)) ? text(v) : null);

export function duration(raw) {
  const s = text(raw);
  if (!s) return null;
  const secs = s.split(':').reduce((t, n) => t * 60 + Number(n), 0);
  if (!Number.isFinite(secs) || secs <= 0) return null;
  const mins = Math.max(1, Math.round(secs / 60));
  const h = Math.floor(mins / 60);
  return h ? `${h} hr${mins % 60 ? ` ${mins % 60} min` : ''}` : `${mins} min`;
}

/** RSS xml in, { episodes, posts } out, newest first. An item with audio is an episode. */
export function parseFeed(xml) {
  const channel = parser.parse(xml)?.rss?.channel;
  if (!channel) throw new Error('not an RSS feed');

  const items = (channel.item ?? [])
    .map((i) => {
      const audio = (i.enclosure ?? []).find((e) => e['@type']?.startsWith('audio/'));
      const date = new Date(text(i.pubDate));
      return {
        title: text(i.title),
        hook: text(i['itunes:subtitle'] ?? i.description),
        url: webUrl(i.link) ?? '#',
        date: isNaN(date) ? null : date.toISOString(),
        audio: audio ? webUrl(audio['@url']) : null,
        number: Number(text(i['itunes:episode'])) || null,
        duration: duration(i['itunes:duration']),
      };
    })
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  return { episodes: items.filter((i) => i.audio), posts: items.filter((i) => !i.audio) };
}

/**
 * Substack's feed only holds the newest 20 items, so older ones come from the saved copy.
 * A saved item that falls inside the feed's date range but isn't in it was unpublished: drop it.
 */
export function merge(fresh, saved) {
  const all = [...fresh.episodes, ...fresh.posts];
  if (!all.length) return saved; // an empty feed is more likely a glitch than everything being deleted
  const oldest = all.map((i) => i.date ?? '').sort()[0];
  const seen = new Set(all.map((i) => i.url));
  const older = (list) => list.filter((i) => !seen.has(i.url) && (i.date ?? '') < oldest);
  return {
    episodes: [...fresh.episodes, ...older(saved.episodes)],
    posts: [...fresh.posts, ...older(saved.posts)],
  };
}

/** Substack doesn't send episode numbers. Count up from the first one. */
export const numbered = (feed) => ({
  ...feed,
  episodes: feed.episodes.map((e, n) => ({ ...e, number: e.number ?? feed.episodes.length - n })),
});
