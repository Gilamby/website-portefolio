// robots.txt and sitemap.xml, so search engines find every page
const express = require('express');
const { db } = require('../db');

const router = express.Router();

router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    'User-agent: *\n' +
    'Disallow: /admin\n' +
    'Disallow: /api/\n' +
    `Sitemap: ${res.locals.siteUrl}/sitemap.xml\n`
  );
});

router.get('/sitemap.xml', (req, res) => {
  const site = res.locals.siteUrl;
  const pages = [
    { url: '/', changed: null },
    { url: '/data', changed: null },
    { url: '/3d/', changed: null }
  ];
  for (const p of db.prepare('SELECT slug, updated_at FROM projects ORDER BY sort_order').all()) {
    pages.push({ url: `/projects/${p.slug}`, changed: p.updated_at.slice(0, 10) });
  }

  const urls = pages.map(p =>
    `  <url><loc>${site}${p.url}</loc>${p.changed ? `<lastmod>${p.changed}</lastmod>` : ''}</url>`
  ).join('\n');

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
});

module.exports = router;
