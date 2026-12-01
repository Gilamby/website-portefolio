// Fills the projects table the first time the site starts.
// Run "npm run seed -- --reset" to throw away the projects and load them again.
const { db } = require('./db');
const projects = require('./seed-projects.json');

function seedProjects({ reset = false } = {}) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM projects').get().n;
  if (count > 0 && !reset) return 0;
  if (reset) db.prepare('DELETE FROM projects').run();

  const insert = db.prepare(`
    INSERT INTO projects (slug, title, year, tag, kind, sides, summary, role, result, tools, links, image, featured, sort_order, details)
    VALUES (@slug, @title, @year, @tag, @kind, @sides, @summary, @role, @result, @tools, @links, @image, @featured, @sort_order, @details)
  `);

  // a transaction makes all inserts one step: all or nothing
  const insertAll = db.transaction(list => {
    for (const p of list) {
      insert.run({
        ...p,
        tools: JSON.stringify(p.tools || []),
        links: JSON.stringify(p.links || []),
        details: JSON.stringify(p.details || {}),
        featured: p.featured ? 1 : 0
      });
    }
  });
  insertAll(projects);
  return projects.length;
}

module.exports = { seedProjects };

// when this file is run directly: node server/seed.js
if (require.main === module) {
  const added = seedProjects({ reset: process.argv.includes('--reset') });
  console.log(added ? `Added ${added} projects.` : 'Projects already exist. Use --reset to load them again.');
}
