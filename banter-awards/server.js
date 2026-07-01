const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const PEOPLE_PATH = path.join(DATA_DIR, 'people.json');
const CATEGORIES_PATH = path.join(DATA_DIR, 'categories.json');
const VOTES_PATH = path.join(DATA_DIR, 'votes.json');

const people = JSON.parse(fs.readFileSync(PEOPLE_PATH, 'utf8'));
const categories = JSON.parse(fs.readFileSync(CATEGORIES_PATH, 'utf8'));

function readVotes() {
  return JSON.parse(fs.readFileSync(VOTES_PATH, 'utf8'));
}

function writeVotes(votes) {
  fs.writeFileSync(VOTES_PATH, JSON.stringify(votes, null, 2));
}

const validPersonIds = new Set(people.map((p) => p.id));
const validCategoryIds = new Set(categories.map((c) => c.id));

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// All the data the frontend needs to render the app
app.get('/api/data', (req, res) => {
  res.json({ people, categories, votes: readVotes() });
});

// Cast (or change) a vote. Body: { categoryId, personId }
// The frontend enforces one vote per category per browser via localStorage;
// this endpoint just trusts the vote and increments the tally.
app.post('/api/vote', (req, res) => {
  const { categoryId, personId } = req.body || {};

  if (!validCategoryIds.has(categoryId)) {
    return res.status(400).json({ error: 'Unknown category' });
  }
  if (!validPersonIds.has(personId)) {
    return res.status(400).json({ error: 'Unknown person' });
  }

  const votes = readVotes();
  votes[categoryId][personId] = (votes[categoryId][personId] || 0) + 1;
  writeVotes(votes);

  res.json({ categoryId, results: votes[categoryId] });
});

// Full results snapshot (used for the overall leaderboard view)
app.get('/api/results', (req, res) => {
  res.json(readVotes());
});

app.listen(PORT, () => {
  console.log(`Banter Awards running on http://localhost:${PORT}`);
});
