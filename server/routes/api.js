// The JSON API. The pages use it too (the live panel, the data page and the
// contact form), and anyone can try it, for example: GET /api/projects
const express = require('express');
const { db, toProject } = require('../db');
const { getStats } = require('../visits');
const { getGitHub } = require('../github');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, uptime: Math.round(process.uptime()) });
});

router.get('/projects', (req, res) => {
  let rows = db.prepare('SELECT * FROM projects ORDER BY sort_order, id').all().map(toProject);

  // optional filters: /api/projects?side=back or ?kind=school
  if (req.query.side) rows = rows.filter(p => p.sides.includes(String(req.query.side)));
  if (req.query.kind) rows = rows.filter(p => p.kind === String(req.query.kind));

  res.json({
    count: rows.length,
    projects: rows.map(p => ({
      slug: p.slug, title: p.title, year: p.year, kind: p.kind, sides: p.sides,
      summary: p.summary, tools: p.tools, url: `/projects/${p.slug}`
    }))
  });
});

router.get('/projects/:slug', (req, res) => {
  const project = toProject(db.prepare('SELECT * FROM projects WHERE slug = ?').get(req.params.slug));
  if (!project) return res.status(404).json({ error: 'Project not found' });
  delete project.id;
  res.json(project);
});

// statistics of this site + the tools I use in my projects
router.get('/stats', (req, res) => {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 7), 90);
  const stats = getStats(days);

  const tools = {};
  for (const row of db.prepare('SELECT tools FROM projects').all()) {
    for (const tool of JSON.parse(row.tools || '[]')) tools[tool] = (tools[tool] || 0) + 1;
  }
  stats.toolCount = Object.keys(tools).length;
  stats.tools = Object.entries(tools)
    .map(([name, projects]) => ({ name, projects }))
    .sort((a, b) => b.projects - a.projects || a.name.localeCompare(b.name))
    .slice(0, 12);
  stats.projects = db.prepare('SELECT COUNT(*) AS n FROM projects').get().n;

  // "Project: qrcodex" -> "QR-Codex" (the title is nicer to read)
  const titles = Object.fromEntries(db.prepare('SELECT slug, title FROM projects').all().map(p => [p.slug, p.title]));
  stats.pages = stats.pages.map(p => {
    const slug = p.page.startsWith('Project: ') ? p.page.slice(9) : null;
    return { ...p, page: slug && titles[slug] ? titles[slug] : p.page };
  });

  res.json(stats);
});

router.get('/github', async (req, res) => {
  res.json(await getGitHub());
});

// ---------- contact form ----------

const MAX_PER_HOUR = 30;   // stops someone from filling my inbox with spam
let sentThisHour = [];

function checkMessage(body) {
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const message = String(body.message || '').trim();
  const errors = {};

  if (name.length < 2 || name.length > 80) errors.name = 'Please fill in your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) errors.email = 'Please fill in a valid email address.';
  if (message.length < 10) errors.message = 'Your message is a bit short (at least 10 characters).';
  if (message.length > 3000) errors.message = 'Your message is too long (at most 3000 characters).';

  return { name, email, message, errors };
}

router.post('/contact', (req, res) => {
  const wantsHtml = !req.is('application/json');
  const reply = (status, data) => {
    // a normal form post (without JavaScript) goes back to the page
    if (wantsHtml) return res.redirect(303, data.ok ? '/?sent=1#contact' : '/?sent=0#contact');
    res.status(status).json(data);
  };

  // "website" is a hidden field. People don't see it, spam bots fill it in.
  if (req.body.website) return reply(200, { ok: true });

  const { name, email, message, errors } = checkMessage(req.body);
  if (Object.keys(errors).length) return reply(400, { ok: false, errors });

  const hourAgo = Date.now() - 60 * 60 * 1000;
  sentThisHour = sentThisHour.filter(time => time > hourAgo);
  if (sentThisHour.length >= MAX_PER_HOUR) {
    return reply(429, { ok: false, errors: { form: 'Too many messages right now. Please email me instead.' } });
  }
  sentThisHour.push(Date.now());

  db.prepare('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)').run(name, email, message);
  reply(201, { ok: true });
});

router.use((req, res) => res.status(404).json({ error: 'Unknown API route' }));

module.exports = router;
