const main = document.getElementById('main');
const leaderboardBtn = document.getElementById('leaderboard-btn');

const STORAGE_KEY = 'banter-awards-my-votes';

let people = [];
let categories = [];
let votes = {};

function getMyVotes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveMyVote(categoryId, personId) {
  const mine = getMyVotes();
  mine[categoryId] = personId;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(mine));
}

function personById(id) {
  return people.find((p) => p.id === id);
}

function initials(name) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function avatarHTML(person) {
  return `
    <div class="avatar-wrap">
      <img src="${person.image}" alt="${person.name}"
           onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
      <div class="avatar-fallback" style="display:none;">${initials(person.name)}</div>
    </div>`;
}

async function loadData() {
  const res = await fetch('/api/data');
  const data = await res.json();
  people = data.people;
  categories = data.categories;
  votes = data.votes;
}

async function castVote(categoryId, personId) {
  const res = await fetch('/api/vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ categoryId, personId }),
  });
  const data = await res.json();
  votes[categoryId] = data.results;
  saveMyVote(categoryId, personId);
}

function firstUnvotedCategory() {
  const mine = getMyVotes();
  return categories.find((c) => !mine[c.id]);
}

function renderHome() {
  const mine = getMyVotes();
  const votedCount = categories.filter((c) => mine[c.id]).length;
  const allDone = votedCount === categories.length;

  main.innerHTML = `
    <section class="hero">
      <p class="hero-sub">Rank the lads. No mercy.</p>
      <p class="progress-text">${votedCount} / ${categories.length} awards voted on</p>
      <button id="start-btn" class="primary-btn">
        ${votedCount === 0 ? 'Start voting' : allDone ? 'Review your votes' : 'Continue voting'}
      </button>
    </section>
  `;

  document.getElementById('start-btn').addEventListener('click', () => {
    const next = firstUnvotedCategory();
    if (next) {
      renderCategory(next.id);
    } else {
      renderLeaderboard();
    }
  });
}

function renderCategory(categoryId) {
  const mine = getMyVotes();
  if (mine[categoryId]) {
    renderResults(categoryId);
    return;
  }

  const category = categories.find((c) => c.id === categoryId);
  const index = categories.findIndex((c) => c.id === categoryId);

  main.innerHTML = `
    <section class="vote-screen">
      <p class="step-count">Award ${index + 1} of ${categories.length}</p>
      <h2 class="category-question">${category.emoji} ${category.question}</h2>
      <div class="person-grid">
        ${people
          .map(
            (p) => `
          <button class="person-card" data-person="${p.id}">
            ${avatarHTML(p)}
            <div class="person-name">${p.name}</div>
          </button>`
          )
          .join('')}
      </div>
    </section>
  `;

  main.querySelectorAll('.person-card').forEach((card) => {
    card.addEventListener('click', async () => {
      main.querySelectorAll('.person-card').forEach((c) => (c.disabled = true));
      const personId = card.dataset.person;
      await castVote(categoryId, personId);
      renderResults(categoryId);
    });
  });
}

function renderResults(categoryId) {
  const category = categories.find((c) => c.id === categoryId);
  const mine = getMyVotes();
  const myPick = mine[categoryId];
  const tally = votes[categoryId] || {};
  const total = Object.values(tally).reduce((a, b) => a + b, 0) || 1;

  const ranked = people
    .map((p) => ({ ...p, count: tally[p.id] || 0 }))
    .sort((a, b) => b.count - a.count);

  const topScore = ranked[0].count;

  const isLast = categories.findIndex((c) => c.id === categoryId) === categories.length - 1;
  const nextCategory = categories[categories.findIndex((c) => c.id === categoryId) + 1];
  const votedCount = categories.filter((c) => mine[c.id]).length;
  const allDone = votedCount === categories.length;

  main.innerHTML = `
    <section class="results-screen">
      <h2 class="category-question">${category.emoji} ${category.question}</h2>
      <ul class="results-list">
        ${ranked
          .map((p, i) => {
            const pct = Math.round((p.count / total) * 100);
            const isWinner = p.count === topScore && topScore > 0;
            const isMe = p.id === myPick;
            return `
            <li class="result-row ${isWinner ? 'winner' : ''}">
              <div class="result-top">
                ${avatarHTML(p)}
                <span class="result-name">${p.name} ${isWinner ? '👑' : ''} ${isMe ? '<span class="you-tag">your pick</span>' : ''}</span>
                <span class="result-pct">${pct}%</span>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            </li>`;
          })
          .join('')}
      </ul>
      <p class="vote-total">${total} vote${total === 1 ? '' : 's'} so far</p>
      <div class="results-actions">
        ${
          isLast
            ? `<button id="leaderboard-cta" class="primary-btn">See full leaderboard</button>`
            : `<button id="next-btn" class="primary-btn">Next award →</button>`
        }
        ${!isLast && !allDone ? '' : ''}
      </div>
    </section>
  `;

  if (isLast) {
    document.getElementById('leaderboard-cta').addEventListener('click', renderLeaderboard);
  } else {
    document.getElementById('next-btn').addEventListener('click', () => {
      renderCategory(nextCategory.id);
    });
  }
}

function renderLeaderboard() {
  const mine = getMyVotes();

  main.innerHTML = `
    <section class="leaderboard">
      <h2>🏆 Full results</h2>
      <div class="leaderboard-grid">
        ${categories
          .map((c) => {
            const voted = !!mine[c.id];
            if (!voted) {
              return `
                <div class="leaderboard-card locked" data-cat="${c.id}">
                  <h3>${c.emoji} ${c.question}</h3>
                  <p class="locked-msg">Vote to unlock these results</p>
                  <button class="secondary-btn" data-vote-cat="${c.id}">Vote now</button>
                </div>`;
            }
            const tally = votes[c.id] || {};
            const total = Object.values(tally).reduce((a, b) => a + b, 0) || 1;
            const winner = people
              .map((p) => ({ ...p, count: tally[p.id] || 0 }))
              .sort((a, b) => b.count - a.count)[0];
            const pct = Math.round((winner.count / total) * 100);
            return `
              <div class="leaderboard-card" data-cat="${c.id}">
                <h3>${c.emoji} ${c.question}</h3>
                <div class="winner-line">
                  ${avatarHTML(winner)}
                  <div>
                    <div class="winner-name">${winner.name} 👑</div>
                    <div class="winner-pct">${pct}% of ${total} vote${total === 1 ? '' : 's'}</div>
                  </div>
                </div>
                <button class="secondary-btn" data-view-cat="${c.id}">View breakdown</button>
              </div>`;
          })
          .join('')}
      </div>
      <button id="home-btn" class="link-btn">← Back home</button>
    </section>
  `;

  main.querySelectorAll('[data-vote-cat]').forEach((btn) => {
    btn.addEventListener('click', () => renderCategory(btn.dataset.voteCat));
  });
  main.querySelectorAll('[data-view-cat]').forEach((btn) => {
    btn.addEventListener('click', () => renderResults(btn.dataset.viewCat));
  });
  document.getElementById('home-btn').addEventListener('click', renderHome);
}

leaderboardBtn.addEventListener('click', renderLeaderboard);

(async function init() {
  await loadData();
  renderHome();
})();
