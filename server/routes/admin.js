// The admin part: log in, read contact messages and edit projects.
// There is one admin (me). The password is never saved in the code:
// only a bcrypt hash of it, in the .env file on the server.
const express = require('express');
const bcrypt = require('bcryptjs');
const { db, toProject } = require('../db');

const router = express.Router();

// ---------- login ----------

let failedLogins = [];  // times of wrong passwords in the last 15 minutes

function isLoggedIn(req) {
  return req.session && req.session.admin === true;
}

function needLogin(req, res, next) {
  if (isLoggedIn(req)) return next();
  res.redirect('/admin/login');
}

// Forms can only be sent from this site itself (extra protection next to the SameSite cookie)
function sameOrigin(req, res, next) {
  // compare only the host (gilamby.com), because behind a proxy the protocol can look different
  const origin = req.get('origin');
  let originHost = null;
  try { originHost = origin ? new URL(origin).host : null; } catch { originHost = 'invalid'; }
  if (origin && originHost !== req.get('host')) {
    return res.status(403).send('This form can only be sent from this website.');
  }
  next();
}

router.use(sameOrigin);
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('X-Robots-Tag', 'noindex');
  next();
});

router.get('/login', (req, res) => {
  if (isLoggedIn(req)) return res.redirect('/admin');
  res.render('admin/login', { error: null, ready: Boolean(process.env.ADMIN_PASSWORD_HASH) });
});

router.post('/login', async (req, res) => {
  const ready = Boolean(process.env.ADMIN_PASSWORD_HASH);
  const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000;
  failedLogins = failedLogins.filter(time => time > fifteenMinutesAgo);

  if (failedLogins.length >= 5) {
    return res.status(429).render('admin/login', { error: 'Too many wrong passwords. Try again in 15 minutes.', ready });
  }
  if (!ready) {
    return res.status(503).render('admin/login', { error: 'The admin password is not set on the server yet.', ready });
  }

  const ok = await bcrypt.compare(String(req.body.password || ''), process.env.ADMIN_PASSWORD_HASH);
  if (!ok) {
    failedLogins.push(Date.now());
    return res.status(401).render('admin/login', { error: 'Wrong password.', ready });
  }
  req.session.admin = true;
  res.redirect('/admin');
});

router.post('/logout', (req, res) => {
  req.session = null;
  res.redirect('/');
});

// ---------- dashboard: messages + projects ----------

router.get('/', needLogin, (req, res) => {
  const messages = db.prepare('SELECT * FROM messages ORDER BY created_at DESC LIMIT 200').all();
  const projects = db.prepare('SELECT * FROM projects ORDER BY sort_order, id').all().map(toProject);
  res.render('admin/index', { messages, projects, saved: req.query.saved || null });
});

router.post('/messages/:id/read', needLogin, (req, res) => {
  db.prepare('UPDATE messages SET is_read = 1 WHERE id = ?').run(req.params.id);
  res.redirect('/admin#messages');
});

router.post('/messages/:id/delete', needLogin, (req, res) => {
  db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  res.redirect('/admin#messages');
});

// ---------- projects ----------

// Read the edit form and check it. Returns { project, errors }.
function readProjectForm(body) {
  const errors = [];
  const project = {
    slug: String(body.slug || '').trim().toLowerCase(),
    title: String(body.title || '').trim(),
    year: String(body.year || '').trim(),
    tag: String(body.tag || '').trim(),
    kind: body.kind === 'school' ? 'school' : 'work',
    sides: ['front', 'back', 'design'].filter(side => body['side_' + side]).join(','),
    summary: String(body.summary || '').trim(),
    role: String(body.role || '').trim(),
    result: String(body.result || '').trim(),
    image: String(body.image || '').trim() || null,
    featured: body.featured ? 1 : 0,
    sort_order: parseInt(body.sort_order, 10) || 100,
    // "React, Node.js, SQLite" -> ["React", "Node.js", "SQLite"]
    tools: String(body.tools || '').split(',').map(t => t.trim()).filter(Boolean),
    // one link per line: "Visit the site | https://..."
    links: String(body.links || '').split('\n').map(line => line.split('|').map(part => part.trim()))
      .filter(parts => parts.length === 2 && parts[0] && parts[1])
  };

  if (!/^[a-z0-9-]{2,40}$/.test(project.slug)) errors.push('The slug can only have small letters, numbers and dashes.');
  if (!project.title) errors.push('The title is required.');
  if (project.image && !/^(\/|https:\/\/)/.test(project.image)) errors.push('The image must start with / or https://');
  for (const [, url] of project.links) {
    if (!/^https?:\/\//.test(url)) errors.push(`This link is not a web address: ${url}`);
  }

  try {
    project.details = JSON.parse(body.details || '{}');
  } catch {
    errors.push('The case study (JSON) is not valid JSON.');
    project.details = body.details;
  }
  return { project, errors };
}

function toRow(p) {
  return { ...p, tools: JSON.stringify(p.tools), links: JSON.stringify(p.links), details: JSON.stringify(p.details) };
}

router.get('/projects/new', needLogin, (req, res) => {
  res.render('admin/edit', {
    project: { slug: '', title: '', year: String(new Date().getFullYear()), tag: '', kind: 'work', sides: ['front'], summary: '', role: '', result: '', image: '', featured: false, sort_order: 100, tools: [], links: [], details: {} },
    isNew: true, errors: []
  });
});

router.post('/projects/new', needLogin, (req, res) => {
  const { project, errors } = readProjectForm(req.body);
  if (db.prepare('SELECT id FROM projects WHERE slug = ?').get(project.slug)) errors.push('There is already a project with this slug.');
  if (errors.length) return res.status(400).render('admin/edit', { project: { ...project, sides: project.sides.split(',') }, isNew: true, errors });

  db.prepare(`
    INSERT INTO projects (slug, title, year, tag, kind, sides, summary, role, result, tools, links, image, featured, sort_order, details)
    VALUES (@slug, @title, @year, @tag, @kind, @sides, @summary, @role, @result, @tools, @links, @image, @featured, @sort_order, @details)
  `).run(toRow(project));
  res.redirect('/admin?saved=' + encodeURIComponent(project.title));
});

router.get('/projects/:id', needLogin, (req, res) => {
  const project = toProject(db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id));
  if (!project) return res.status(404).render('404');
  res.render('admin/edit', { project, isNew: false, errors: [] });
});

router.post('/projects/:id', needLogin, (req, res) => {
  const existing = db.prepare('SELECT id FROM projects WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).render('404');

  const { project, errors } = readProjectForm(req.body);
  const sameSlug = db.prepare('SELECT id FROM projects WHERE slug = ? AND id != ?').get(project.slug, req.params.id);
  if (sameSlug) errors.push('There is already a project with this slug.');
  if (errors.length) {
    return res.status(400).render('admin/edit', { project: { ...project, id: existing.id, sides: project.sides.split(',') }, isNew: false, errors });
  }

  db.prepare(`
    UPDATE projects SET slug=@slug, title=@title, year=@year, tag=@tag, kind=@kind, sides=@sides, summary=@summary,
      role=@role, result=@result, tools=@tools, links=@links, image=@image, featured=@featured,
      sort_order=@sort_order, details=@details, updated_at=datetime('now')
    WHERE id=@id
  `).run({ ...toRow(project), id: existing.id });
  res.redirect('/admin?saved=' + encodeURIComponent(project.title));
});

router.post('/projects/:id/delete', needLogin, (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.redirect('/admin');
});

module.exports = router;
