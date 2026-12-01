// Fabian Corsalini portfolio: the web server.
// Start it with "npm start" and open http://localhost:3000
require('dotenv').config({ quiet: true });

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cookieSession = require('cookie-session');
const { seedProjects } = require('./seed');

function createApp() {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';

  // behind a proxy (nginx, Render ...) so req.protocol is https
  app.set('trust proxy', 1);
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));

  // safe HTTP headers. The 3D version needs WebGL workers and blob images.
  app.use(helmet({
    // with "no-referrer" (the default) browsers send "Origin: null" on forms,
    // and then the admin cannot check where a form came from
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'font-src': ["'self'"],
        'img-src': ["'self'", 'data:', 'blob:'],
        'worker-src': ["'self'", 'blob:'],
        'connect-src': ["'self'"]
      }
    }
  }));

  if (isProduction && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET is missing in .env');
  }
  app.use(cookieSession({
    name: 'admin',
    // without a secret (only on my laptop) a random one is made at every start
    keys: [process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')],
    maxAge: 8 * 60 * 60 * 1000,  // 8 hours
    httpOnly: true,
    sameSite: 'strict',
    secure: isProduction
  }));

  // one address for the whole site: www.gilamby.com -> gilamby.com
  const siteUrl = (process.env.SITE_URL || 'https://gilamby.com').replace(/\/$/, '');
  app.use((req, res, next) => {
    const host = req.get('host') || '';
    if (host.startsWith('www.')) return res.redirect(301, siteUrl + req.originalUrl);
    res.locals.siteUrl = siteUrl;
    res.locals.pagePath = req.path;
    res.locals.isStatic = process.env.STATIC_BUILD === '1';   // true when building the GitHub Pages version
    next();
  });

  app.use(express.urlencoded({ extended: false, limit: '200kb' }));
  app.use(express.json({ limit: '50kb' }));

  // static files: css, js, images, the CV
  app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: isProduction ? '7d' : 0 }));

  // three.js for the 3D universe on the home page
  app.use('/vendor', express.static(path.join(__dirname, '..', 'node_modules', 'three', 'build'), { maxAge: isProduction ? '30d' : 0 }));

  app.get('/vendor/addons/:folder/:file', (req, res) => {
    const code = require('./vendor').readAddon(`${req.params.folder}/${req.params.file}`);
    if (!code) return res.status(404).send('Not found');
    res.type('application/javascript').send(code);
  });

  // the old 3D portfolio still lives at /3d. It uses the same images.
  app.use('/3d/img', express.static(path.join(__dirname, '..', 'public', 'img')));
  app.get('/3d/Fabian-Corsalini-CV.pdf', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'Fabian-Corsalini-CV.pdf')));
  app.use('/3d', helmet.contentSecurityPolicy({ useDefaults: false, directives: {
    'default-src': ["'self'"], 'script-src': ["'self'", "'unsafe-inline'"], 'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'], 'img-src': ["'self'", 'data:', 'blob:'], 'worker-src': ["'self'", 'blob:'], 'connect-src': ["'self'", 'data:', 'blob:']
  } }));
  app.use('/3d', express.static(path.join(__dirname, '..', '3d'), { index: 'index.html' }));

  app.use('/', require('./routes/seo'));
  app.use('/api', require('./routes/api'));
  app.use('/admin', require('./routes/admin'));
  app.use('/', require('./routes/pages'));

  // page not found
  app.use((req, res) => {
    res.status(404).render('404', { contact: require('./content').contact });
  });

  // something went wrong: log it, but never show the details to visitors
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).send('Something went wrong on the server. Please try again later.');
  });

  return app;
}

module.exports = { createApp };

if (require.main === module) {
  const added = seedProjects();
  if (added) console.log(`First start: added ${added} projects to the database.`);

  const port = process.env.PORT || 3000;
  createApp().listen(port, () => {
    console.log(`Portfolio running on http://localhost:${port}`);
  });
}
