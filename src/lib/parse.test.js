import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, merge, numbered, duration } from './parse.js';

const item = (title, date, extra = '') =>
  `<item><title><![CDATA[${title}]]></title><description><![CDATA[a &amp; b]]></description><link>https://x.substack.com/p/1</link><pubDate>${date}</pubDate>${extra}</item>`;
const feed = (items) => `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>${items}</channel></rss>`;
const audio = '<enclosure url="https://api.substack.com/a.mp3" length="0" type="audio/mpeg"/><itunes:duration>3840</itunes:duration>';
const image = '<enclosure url="https://substackcdn.com/i.png" length="0" type="image/jpeg"/>';

test('audio items are episodes, image items are newsletters', () => {
  const f = numbered(parseFeed(feed(
    item('one', 'Mon, 04 Jan 2027 10:00:00 GMT', audio) +
    item('letter', 'Tue, 05 Jan 2027 10:00:00 GMT', image) +
    item('two', 'Wed, 06 Jan 2027 10:00:00 GMT', audio))));
  assert.deepEqual(f.episodes.map((e) => [e.number, e.title, e.duration]), [[2, 'two', '1 hr 4 min'], [1, 'one', '1 hr 4 min']]);
  assert.deepEqual(f.posts.map((p) => [p.title, p.hook]), [['letter', 'a & b']]);
});
test('an empty channel is fine, a non-feed throws', () => {
  assert.deepEqual(parseFeed(feed('')), { episodes: [], posts: [] });
  assert.throws(() => parseFeed('<html></html>'));
});
test('durations', () => {
  assert.equal(duration('00:58:10'), '58 min');
  assert.equal(duration('3600'), '1 hr');
  assert.equal(duration(''), null);
});
test('links that are not web links are dropped', () => {
  const f = parseFeed(feed('<item><title>x</title><link>javascript:alert(1)</link></item>'));
  assert.equal(f.posts[0].url, '#');
});
test('old items survive falling out of the feed, unpublished ones do not', () => {
  const e = (url, date) => ({ url, date, number: null });
  const f = numbered(merge(
    { episodes: [e('c', '2027-03'), e('b', '2027-02')], posts: [] },
    { episodes: [e('gone', '2027-02-15'), e('b', '2027-02'), e('a', '2027-01')], posts: [] }));
  assert.deepEqual(f.episodes.map((i) => [i.url, i.number]), [['c', 3], ['b', 2], ['a', 1]]);
});
