// Gets my public repositories and recent commits from the GitHub API.
// GitHub allows 60 requests per hour without a token, so I save the answer
// in the cache table and only ask again after an hour.
const { db } = require('./db');

const USER = process.env.GITHUB_USER || 'Gilamby';
const ONE_HOUR = 60 * 60 * 1000;

const readCache = db.prepare('SELECT value, fetched_at FROM cache WHERE key = ?');
const writeCache = db.prepare(`
  INSERT INTO cache (key, value, fetched_at) VALUES (?, ?, ?)
  ON CONFLICT (key) DO UPDATE SET value = excluded.value, fetched_at = excluded.fetched_at
`);

async function callGitHub(path) {
  const headers = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'gilamby-portfolio' };
  // optional: a read-only token in .env gives a higher limit
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${path}`);
  return res.json();
}

async function loadFromGitHub() {
  const repos = await callGitHub(`/users/${USER}/repos?per_page=100&sort=pushed`);
  const own = repos.filter(r => !r.fork);

  // bytes of code per language, added up over all my public repos
  const languages = {};
  for (const repo of own.slice(0, 15)) {
    const langs = await callGitHub(`/repos/${USER}/${repo.name}/languages`);
    for (const [lang, bytes] of Object.entries(langs)) {
      languages[lang] = (languages[lang] || 0) + bytes;
    }
  }

  // recent commits from push events
  const events = await callGitHub(`/users/${USER}/events/public?per_page=50`);
  const commits = [];
  for (const e of events) {
    if (e.type !== 'PushEvent' || !e.payload.commits) continue;
    for (const c of e.payload.commits) {
      commits.push({
        repo: e.repo.name.replace(`${USER}/`, ''),
        message: c.message.split('\n')[0].slice(0, 120),
        url: `https://github.com/${e.repo.name}/commit/${c.sha}`,
        date: e.created_at
      });
    }
  }

  return {
    repos: own.map(r => ({
      name: r.name,
      description: r.description,
      language: r.language,
      url: r.html_url,
      pushed: r.pushed_at
    })),
    languages: Object.entries(languages)
      .map(([name, bytes]) => ({ name, bytes }))
      .sort((a, b) => b.bytes - a.bytes),
    commits: commits.slice(0, 8)
  };
}

async function getGitHub() {
  const cached = readCache.get('github');
  if (cached && Date.now() - cached.fetched_at < ONE_HOUR) {
    return { ...JSON.parse(cached.value), updated: new Date(cached.fetched_at).toISOString() };
  }
  try {
    const data = await loadFromGitHub();
    const now = Date.now();
    writeCache.run('github', JSON.stringify(data), now);
    return { ...data, updated: new Date(now).toISOString() };
  } catch (err) {
    console.error('GitHub:', err.message);
    // GitHub is down or the limit is reached: show the old data if I have it
    if (cached) return { ...JSON.parse(cached.value), updated: new Date(cached.fetched_at).toISOString(), stale: true };
    return { repos: [], languages: [], commits: [], updated: null, error: 'GitHub could not be reached right now.' };
  }
}

module.exports = { getGitHub };
