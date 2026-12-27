# dadgroupchat.com

The site for the dad group chat. Built with Astro, styled from the design system of December 2026.

- `npm run dev` runs it at http://localhost:4321
- `npm test` checks the feed reader
- `npm run build` makes the finished site in `dist/`

## Where things are

| Thing | File |
|---|---|
| Substack and podcast feed addresses, brand strings | `src/config.js` |
| Home page | `src/homes/Home.astro` |
| Copy for the numbered spots | `src/data/home.js` |
| Bio | `src/pages/about.astro` |
| Colors, type, spacing | `src/styles/tokens.css` |

## How posts get here

Publish on Substack. The next build reads the feed. A post with audio is an episode, anything else is a newsletter.
Substack only sends the newest 20 posts, so older ones are kept in `src/data/feed-snapshot.json`. Don't delete it.

## Publishing

Every push to `main` publishes the site through GitHub Pages. It also rebuilds every hour to pick up new Substack posts.
