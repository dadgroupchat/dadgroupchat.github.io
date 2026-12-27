// What every page shows. While you work on your own computer, empty lists are filled with samples
// and unwritten copy shows its numbered hint. The published site shows only what is real.
import { getFeed } from './feed.js';
import { samples, morePosts } from '../data/samples.js';
export async function getSite() {
  const feed = await getFeed(), guide = import.meta.env.DEV;
  const fill = (k) => (guide && !feed[k].length ? { ...samples, posts: morePosts }[k] : feed[k]);
  return { episodes: fill('episodes'), posts: fill('posts'), guide };
}
