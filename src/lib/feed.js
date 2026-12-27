import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NEWSLETTER_FEED, PODCAST_FEED } from '../config.js';
import { parseFeed, merge, numbered } from './parse.js';

const SNAPSHOT = join(process.cwd(), 'src/data/feed-snapshot.json');

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return parseFeed(await res.text());
}

async function load() {
  const saved = JSON.parse(await readFile(SNAPSHOT, 'utf8'));
  try {
    const newsletter = await get(NEWSLETTER_FEED);
    const same = PODCAST_FEED === NEWSLETTER_FEED;
    const feed = same
      ? merge(newsletter, saved)
      : { episodes: (await get(PODCAST_FEED)).episodes, posts: merge({ ...newsletter, episodes: [] }, saved).posts };
    await writeFile(SNAPSHOT, JSON.stringify(feed, null, 2) + '\n');
    return numbered(feed);
  } catch (err) {
    // Substack is down or refusing us: keep the site up with the last good copy.
    console.warn(`[feed] using the saved copy: ${err.message}`);
    return numbered(saved);
  }
}

let cached;
export const getFeed = () => (cached ??= load());

export const episodeLabel = (e) => `episode ${String(e.number).padStart(3, '0')}`;
export const shortDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).toLowerCase()
    : '';
