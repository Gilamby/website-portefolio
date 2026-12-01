// The HTML pages. They are rendered on the server with EJS,
// so they work and are readable even without JavaScript.
const express = require('express');
const { db, toProject } = require('../db');
const { countVisit, getStats } = require('../visits');
const { profile, contact, experience, skills, buas, journey } = require('../content');

const router = express.Router();

function allProjects() {
  return db.prepare('SELECT * FROM projects ORDER BY sort_order, id').all().map(toProject);
}

// For every skill: the projects where I used it (by looking at their tools)
function skillsWithProjects(projects) {
  return skills.map(group => ({
    group: group.group,
    items: group.items.map(item => ({
      name: item.name,
      projects: projects.filter(p =>
        p.tools.some(tool => item.match.some(word => tool.toLowerCase() === word || tool.toLowerCase().startsWith(word + ' ')))
      ).map(p => ({ title: p.title, slug: p.slug }))
    }))
  }));
}

router.get('/', countVisit('Home'), (req, res) => {
  const projects = allProjects();
  res.render('home', {
    profile, contact, experience, buas, journey,
    bySlug: Object.fromEntries(projects.map(p => [p.slug, p])),
    featured: projects.filter(p => p.featured),
    more: projects.filter(p => !p.featured),
    skills: skillsWithProjects(projects),
    stats: getStats(30),
    projectCount: projects.length,
    sent: req.query.sent
  });
});

router.get('/projects/:slug', countVisit(req => 'Project: ' + req.params.slug), (req, res) => {
  const projects = allProjects();
  const index = projects.findIndex(p => p.slug === req.params.slug);
  if (index === -1) return res.status(404).render('404', { contact });

  // the next project, so you can keep reading
  const next = projects[(index + 1) % projects.length];
  res.render('project', { project: projects[index], next, contact });
});

router.get('/data', countVisit('Data'), (req, res) => {
  res.render('data', { contact });
});

module.exports = router;
