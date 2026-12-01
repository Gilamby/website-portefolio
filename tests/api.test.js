// Tests for the back-end. Run them with: npm test
// They use a database in memory, so my real data is never touched.
process.env.DB_FILE = ':memory:';
process.env.COUNT_VISITS = 'on';
process.env.SESSION_SECRET = 'test-secret';

const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const bcrypt = require('bcryptjs');

process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync('correct horse battery', 4);

const { seedProjects } = require('../server/seed');
const { createApp } = require('../server/server');
const { db } = require('../server/db');

seedProjects();
const app = createApp();
const browser = 'Mozilla/5.0 (Windows NT 10.0) Chrome/130';

test('the home page shows the projects', async () => {
  const res = await request(app).get('/').set('User-Agent', browser);
  assert.equal(res.status, 200);
  assert.match(res.text, /QR-Codex/);
  assert.match(res.text, /RumboPilot/);
});

test('every project has its own page', async () => {
  const res = await request(app).get('/projects/facturen');
  assert.equal(res.status, 200);
  assert.match(res.text, /OptimaSys Facturen/);
  assert.equal((await request(app).get('/projects/does-not-exist')).status, 404);
});

test('GET /api/projects gives all projects and can filter', async () => {
  const all = await request(app).get('/api/projects');
  assert.equal(all.status, 200);
  assert.equal(all.body.count, 11);

  const back = await request(app).get('/api/projects?side=back');
  assert.ok(back.body.count > 0 && back.body.count < 11);
  assert.ok(back.body.projects.every(p => p.sides.includes('back')));
});

test('a visit is counted, without personal data', async () => {
  await request(app).get('/data').set('User-Agent', 'Mozilla/5.0 (iPhone) Mobile');
  const row = db.prepare("SELECT * FROM visits WHERE page = 'Data'").get();
  assert.equal(row.device, 'phone');
  assert.deepEqual(Object.keys(row).sort(), ['count', 'day', 'device', 'page']);

  // bots are not counted
  await request(app).get('/data').set('User-Agent', 'Googlebot/2.1');
  const after = db.prepare("SELECT SUM(count) AS n FROM visits WHERE page = 'Data'").get();
  assert.equal(after.n, 1);
});

test('GET /api/stats gives 30 days', async () => {
  const res = await request(app).get('/api/stats');
  assert.equal(res.body.perDay.length, 30);
  assert.ok(res.body.tools.length > 0);
});

test('the contact form checks the fields and saves a good message', async () => {
  const bad = await request(app).post('/api/contact').send({ name: 'A', email: 'nope', message: 'hi' });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.errors.name && bad.body.errors.email && bad.body.errors.message);

  const good = await request(app).post('/api/contact').send({ name: 'Anna', email: 'anna@example.com', message: 'Hello Fabian, nice portfolio!' });
  assert.equal(good.status, 201);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM messages').get().n, 1);
});

test('a spam bot that fills the hidden field is ignored', async () => {
  const res = await request(app).post('/api/contact').send({ name: 'Bot', email: 'bot@example.com', message: 'Buy cheap things now', website: 'spam.com' });
  assert.equal(res.status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM messages').get().n, 1);
});

test('the admin needs a login', async () => {
  const res = await request(app).get('/admin');
  assert.equal(res.status, 302);
  assert.equal(res.headers.location, '/admin/login');

  const wrong = await request(app).post('/admin/login').type('form').send({ password: 'wrong' });
  assert.equal(wrong.status, 401);
});

test('after logging in I can edit a project', async () => {
  const agent = request.agent(app);
  const login = await agent.post('/admin/login').type('form').send({ password: 'correct horse battery' });
  assert.equal(login.status, 302);

  const page = await agent.get('/admin');
  assert.equal(page.status, 200);
  assert.match(page.text, /Anna/);   // the message from the test above

  const { id } = db.prepare("SELECT id FROM projects WHERE slug = 'quizzy'").get();
  const save = await agent.post(`/admin/projects/${id}`).type('form').send({
    title: 'Quizzy 2', slug: 'quizzy', year: '2025', kind: 'school', side_front: '1',
    summary: 'New text', tools: 'HTML, CSS', links: 'Live demo | https://example.com', details: '{}'
  });
  assert.equal(save.status, 302);
  const api = await request(app).get('/api/projects/quizzy');
  assert.equal(api.body.title, 'Quizzy 2');
  assert.deepEqual(api.body.links, [['Live demo', 'https://example.com']]);
});

test('the admin refuses bad input and forms from other sites', async () => {
  const agent = request.agent(app);
  await agent.post('/admin/login').type('form').send({ password: 'correct horse battery' });

  const bad = await agent.post('/admin/projects/new').type('form').send({ title: 'X', slug: 'Bad Slug!', details: '{not json' });
  assert.equal(bad.status, 400);
  assert.match(bad.text, /not valid JSON/);

  const other = await agent.post('/admin/projects/new').set('Origin', 'https://evil.example').type('form').send({ title: 'X', slug: 'x' });
  assert.equal(other.status, 403);
});

test('unknown API routes answer with JSON', async () => {
  const res = await request(app).get('/api/nothing');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'Unknown API route');
});

test('search engines get a sitemap, robots.txt and one address', async () => {
  const sitemap = await request(app).get('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.text, /<loc>https:\/\/gilamby\.com\/projects\/rumbopilot<\/loc>/);

  const robots = await request(app).get('/robots.txt');
  assert.match(robots.text, /Disallow: \/admin/);

  const www = await request(app).get('/data').set('Host', 'www.gilamby.com');
  assert.equal(www.status, 301);
  assert.equal(www.headers.location, 'https://gilamby.com/data');

  const home = await request(app).get('/');
  assert.match(home.text, /"name":"Gilamby"/);
  assert.match(home.text, /<link rel="canonical" href="https:\/\/gilamby\.com\/">/);
});
