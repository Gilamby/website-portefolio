// Makes a copy of "out" where every path is relative ("../css/style.css"
// instead of "/css/style.css"), so the site also works from a folder.
// I use it to share a preview link. Run after build:static.
const fs = require('fs');
const path = require('path');

const from = path.join(__dirname, '..', 'out');
const to = path.join(__dirname, '..', 'out-preview');
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
// not needed in the preview: the old 3D site, the fonts and three.js (they come from a CDN there)
for (const name of ['3d', 'fonts', 'vendor']) fs.rmSync(path.join(to, name), { recursive: true, force: true });
for (const name of ['CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml', 'Fabian-Corsalini-CV.pdf']) fs.rmSync(path.join(to, name), { force: true });

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
const HEAD_EXTRA = `
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Cinzel:wght@400..900&family=Cinzel+Decorative:wght@700&family=Instrument+Sans:wght@400..700&family=JetBrains+Mono&display=swap">
  <script type="importmap">{"imports":{"three":"${THREE_CDN}build/three.module.min.js","three/addons/":"${THREE_CDN}examples/jsm/"}}</script>`;

const TOP = 'css|js|img|fonts|video|vendor|api|Fabian-Corsalini-CV\\.pdf';

function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
        const file = path.join(dir, name);
        if (fs.statSync(file).isDirectory()) walk(file);
        else fix(file);
    }
}

function fix(file) {
    const rel = path.relative(to, file);
    const depth = rel.split(path.sep).length - 1;
    const up = '../'.repeat(depth) || './';
    let text;

    if (file.endsWith('.html')) {
        text = fs.readFileSync(file, 'utf8');
        text = text.replace(/<html lang="en"( class="static-site")?>/, m => m.replace('>', ` data-base="${up}">`));
        text = text.replace(/\s*<link rel="preload" href="\/fonts\/[^>]*>/, '');
        text = text.replace('</title>', '</title>' + HEAD_EXTRA);
        // pages: "/" "/#x" "/data" "/projects/x" -> folder/index.html
        text = text.replace(/(href)="\/(#[^"]*)?"/g, (m, a, hash) => `${a}="${up}index.html${hash || ''}"`);
        text = text.replace(/(href)="\/(data|projects\/[a-z0-9-]+)\/?(#[^"]*)?"/g, (m, a, p, hash) => `${a}="${up}${p}/index.html${hash || ''}"`);
        // files
        text = text.replace(new RegExp(`(["'(]|&quot;)/(${TOP})`, 'g'), `$1${up}$2`);
        // the old 3D site is not in the preview
        text = text.replace(/href="\/3d\/"/g, 'href="https://github.com/Gilamby/website-portefolio/tree/portfolio-3d"');
    } else if (file.endsWith('.css') || file.endsWith('.js')) {
        text = fs.readFileSync(file, 'utf8');
        // fonts come from Google Fonts in the preview, three.js from the CDN
        text = text.replace(/@font-face \{[^}]*\/fonts\/[^}]*\}\s*/g, '');
        text = text.replace(/'\/vendor\/three\.module\.min\.js'/g, "'three'");
        text = text.replace(/'\/vendor\/addons\//g, "'three/addons/");
        text = text.replace(new RegExp(`(url\\(['"]?|from\\s*['"]|import\\s*['"])/(${TOP})`, 'g'), `$1${up}$2`);
    } else {
        return;
    }
    fs.writeFileSync(file, text);
}

walk(to);
console.log('Preview ready in out-preview/');
