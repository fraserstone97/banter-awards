# The Awards

A little site for ranking Fraser S, Fraser A, Felix, George & Sam across 6 categories. Votes are shared across everyone who visits — results unlock per category as soon as you vote in it, and there's a full leaderboard once you've voted in all of them.

## 1. Add the photos

I couldn't pull the photos you sent in chat into this project directly — you'll need to drop them into `public/images/` yourself, using **exactly** these filenames:

- `fraser-s.jpg`
- `fraser-a.jpg`
- `felix.jpg`
- `george.jpg`
- `sam.jpg`

Until you do, the site shows initials in a circle instead of a photo, so it works fine either way — just more fun with real faces.

## 2. Run it locally

Requires [Node.js](https://nodejs.org) 18+.

```
cd banter-awards
npm install
npm start
```

Then open http://localhost:3000

## 3. Put it online (free) so friends can vote

Easiest option is **Render.com**:

1. Create a free account at render.com.
2. Push this folder to a new GitHub repo (or use Render's "public git repo" option if you don't want GitHub).
3. In Render, click **New > Web Service**, connect the repo.
4. Settings:
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: Free
5. Deploy. Render gives you a public URL (like `banter-awards.onrender.com`) — share that link with the group.

Alternatives that work the same way: Railway.app, Fly.io, Glitch.

**Note on the free tier:** votes are stored in a small JSON file on disk. This works great while the app is running, but a redeploy or the free instance spinning down/up on some hosts can reset the file. Fine for a bit of banter over a weekend; if you want votes to survive long-term across redeploys, let me know and I can wire it up to a proper database instead.

## How it works

- `data/people.json` — the 5 people and their photo paths
- `data/categories.json` — the 6 award categories (edit/add more here anytime)
- `data/votes.json` — the running tally, updated by the server
- `server.js` — tiny Express API (`/api/data`, `/api/vote`, `/api/results`)
- `public/` — the frontend (vanilla HTML/CSS/JS, no build step)

Each visitor's browser remembers what they've voted for (via localStorage) so they can't vote twice in the same category, and so results stay unlocked for them on repeat visits.
