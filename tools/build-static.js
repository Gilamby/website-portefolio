// Builds the GitHub Pages version of the site in the folder "out".
// GitHub Pages cannot run Node.js, so this script starts my server,
// asks it for every page and every API answer, and saves them as files.
// Run it with: npm run build:static
process.env.STATIC_BUILD = '1';
process.env.DB_FILE = ':memory:';
process.env.COUNT_VISITS = 'off';
process.env.NODE_ENV = 'development';

const fs = require('fs');
const path = require('path');
const { seedProjects } = require('../server/seed');
const { createApp } = require('../server/server');
const { db } = require('../server/db');

const root = path.join(__dirname, '..');
const out = path.join(root, 'out');
const domain = process.env.SITE_DOMAIN || 'gilamby.com';

// the same file names as apiUrl() in public/js/app.js
function apiFile(route) {
    const name = route.replace(/^\/api\//, '').replace(/[?=&/]+/g, '-').replace(/-$/, '');
    return path.join(out, 'api', (name || 'index') + '.json');
}

async function main() {
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    seedProjects();

    const server = createApp().listen(0);
    const base = `http://127.0.0.1:${server.address().port}`;

    async function save(route, file) {
        const res = await fetch(base + route);
        if (!res.ok && res.status !== 404) throw new Error(`${route} answered ${res.status}`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
        console.log('saved', route);
    }

    const slugs = db.prepare('SELECT slug FROM projects ORDER BY sort_order').all().map(p => p.slug);

    // the pages: /projects/qrcodex becomes projects/qrcodex/index.html
    await save('/', path.join(out, 'index.html'));
    await save('/data', path.join(out, 'data', 'index.html'));
    for (const slug of slugs) await save(`/projects/${slug}`, path.join(out, 'projects', slug, 'index.html'));
    await save('/this-page-does-not-exist', path.join(out, '404.html'));
    await save('/sitemap.xml', path.join(out, 'sitemap.xml'));
    await save('/robots.txt', path.join(out, 'robots.txt'));

    // the API answers, as .json files
    const routes = ['/api/projects', '/api/projects?side=back', '/api/stats', '/api/github', '/api/health'];
    for (const slug of slugs) routes.push(`/api/projects/${slug}`);
    for (const route of routes) await save(route, apiFile(route));
    // the data page asks for /api/stats.json and /api/github.json: same files

    server.close();

    // the files that do not change: css, js, images, fonts, the CV
    fs.cpSync(path.join(root, 'public'), out, { recursive: true });
    fs.cpSync(path.join(root, 'node_modules', 'three', 'build', 'three.module.min.js'), path.join(out, 'vendor', 'three.module.min.js'));
    const { ADDONS, readAddon } = require('../server/vendor');
    for (const name of ADDONS) {
        fs.mkdirSync(path.join(out, 'vendor', 'addons', path.dirname(name)), { recursive: true });
        fs.writeFileSync(path.join(out, 'vendor', 'addons', name), readAddon(name));
    }

    // the old 3D portfolio, with the images it needs
    fs.cpSync(path.join(root, '3d'), path.join(out, '3d'), {
        recursive: true,
        filter: src => !/[\\/](src|tools|node_modules)([\\/]|$)/.test(src.slice(root.length))
    });
    fs.cpSync(path.join(root, 'public', 'img'), path.join(out, '3d', 'img'), { recursive: true });
    fs.cpSync(path.join(root, 'public', 'Fabian-Corsalini-CV.pdf'), path.join(out, '3d', 'Fabian-Corsalini-CV.pdf'));

    // GitHub Pages: my own domain, and no Jekyll
    fs.writeFileSync(path.join(out, 'CNAME'), domain + '\n');
    fs.writeFileSync(path.join(out, '.nojekyll'), '');

    console.log('Done: the site is in the folder "out".');
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
