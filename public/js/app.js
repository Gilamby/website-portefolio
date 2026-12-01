// ── The home page: title screen → portal → universe ─────────────────────────
// 1. The title screen shows who I am, with a START button.
// 2. START opens a portal: a warp through light, and my hologram walks in.
// 3. Then the universe (universe.js): planets you can click, panels, a terminal.

import { Universe, hasWebGL } from './universe.js';

const html = document.documentElement;
// The preview version (a folder of files) uses paths like "../" instead of "/".
const BASE = html.dataset.base || '/';
const pageUrl = path => BASE + path + (html.dataset.base ? '/index.html' : '');
const title = document.getElementById('title');
const stage = document.getElementById('stage');
const portal = document.getElementById('portal');
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const projects = JSON.parse(stage.dataset.projects);
let universe = null;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// ── 1. Title screen ──────────────────────────────────────────────────────────

document.getElementById('start-btn').addEventListener('click', event => {
    event.preventDefault();
    enter();
});

document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !html.classList.contains('entered') && document.activeElement === document.body) enter();
});

document.getElementById('replay').addEventListener('click', () => {
    try { sessionStorage.removeItem('gilamby-entered'); } catch (e) { /* no storage */ }
    html.classList.remove('entered');
    window.scrollTo(0, 0);
    title.querySelector('.start-btn').focus();
});

async function enter() {
    if (!still) await runPortal();
    html.classList.add('entered');
    try { sessionStorage.setItem('gilamby-entered', '1'); } catch (e) { /* no storage */ }
    window.scrollTo(0, 0);
    portal.classList.add('is-done');

    // a flash of fire when we arrive (a video on top, mixed with "screen")
    const arrival = document.getElementById('arrival');
    if (!still) {
        arrival.currentTime = 0;
        arrival.classList.add('is-on');
        arrival.play().catch(() => {});
        setTimeout(() => arrival.classList.remove('is-on'), 2200);
    }

    await wait(900);
    portal.hidden = true;
    portal.classList.remove('is-done');
    document.getElementById('portal-white').classList.remove('is-on');
    document.getElementById('system-title').setAttribute('tabindex', '-1');
    document.getElementById('system-title').focus({ preventScroll: true });
}

// ── the 3D version: opens on top of the page ──

document.getElementById('open-3d').addEventListener('click', () => {
    html.classList.add('three-d');
    const first = !universe;
    startUniverse();
    if (universe && first) universe.arrive();
    document.getElementById('terminal-input').focus({ preventScroll: true });
});

function close3d() {
    closeAll(false);
    html.classList.remove('three-d');
    if (universe) universe.running = false;
    document.getElementById('open-3d').focus({ preventScroll: true });
}
document.getElementById('close-3d').addEventListener('click', close3d);

// ── 2. The portal ────────────────────────────────────────────────────────────
// Two short space videos: first we fly into a ring of fire, then through
// hyperspace. At the end the screen turns white and the universe appears.

function playFor(video, seconds, startAt = 0) {
    return new Promise(resolve => {
        video.currentTime = startAt;
        video.classList.add('is-on');
        video.play().catch(() => {});
        setTimeout(resolve, seconds * 1000);
    });
}

async function runPortal() {
    portal.hidden = false;
    const ring = document.getElementById('portal-ring');
    const warp = document.getElementById('portal-warp');
    const white = document.getElementById('portal-white');
    const text = document.getElementById('portal-text');

    text.textContent = 'Opening the portal';
    await playFor(ring, 2.2);                 // CSS zooms into the ring while it plays

    text.textContent = 'Jumping to hyperspace';
    await playFor(warp, 2.4, 4);              // the fast part of the warp video
    ring.classList.remove('is-on');
    ring.pause();

    text.textContent = 'Arriving in the Gilamby system';
    white.classList.add('is-on');
    await wait(500);
    warp.pause();
    warp.classList.remove('is-on');
    text.textContent = '';
}

// ── 3. The universe ──────────────────────────────────────────────────────────

const panel = document.getElementById('panel');
const panelBody = document.getElementById('panel-body');
const deck = document.getElementById('deck');
const systemButtons = document.querySelectorAll('.systems button');
let openId = null;

function startUniverse() {
    if (universe) {
        universe.start();
        return;
    }
    if (!hasWebGL()) {
        html.classList.add('no-webgl');
        return;
    }
    universe = new Universe({
        stage,
        canvas: document.getElementById('universe'),
        labels: document.getElementById('labels'),
        onSelect: id => openPlanet(id)
    });
    universe.start();
}

async function openPlanet(id) {
    if (openId === id) return;
    if (openId) closeAll(false);
    openId = id;
    systemButtons.forEach(b => b.classList.toggle('is-active', b.dataset.planet === id));

    if (universe) await universe.flyTo(id);

    if (id === 'projects') {
        openDeck();
        return;
    }
    const template = document.getElementById('tpl-' + id);
    if (!template) return;
    panelBody.innerHTML = '';
    panelBody.append(template.content.cloneNode(true));
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('is-open'));
    panel.querySelector('h2').setAttribute('tabindex', '-1');
    panel.querySelector('h2').focus({ preventScroll: true });
}

function closeAll(flyBack = true) {
    if (!openId) return;
    const was = openId;
    openId = null;
    panel.classList.remove('is-open');
    deck.classList.remove('is-open');
    stage.classList.remove('deck-open');
    setTimeout(() => {
        if (!panel.classList.contains('is-open')) panel.hidden = true;
        if (!deck.classList.contains('is-open')) deck.hidden = true;
    }, 450);
    systemButtons.forEach(b => b.classList.remove('is-active'));
    if (flyBack && universe) universe.flyHome();
    const button = document.querySelector(`.systems button[data-planet="${was}"]`);
    if (flyBack && button && window.getComputedStyle(button).display !== 'none') button.focus({ preventScroll: true });
}

systemButtons.forEach(button => {
    button.addEventListener('click', () => openPlanet(button.dataset.planet));
});
document.getElementById('panel-close').addEventListener('click', () => closeAll());
document.getElementById('deck-close').addEventListener('click', () => closeAll());
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        if (openId) closeAll();
        else if (html.classList.contains('three-d')) close3d();
    }
    if (!deck.hidden && event.key === 'ArrowRight') moveDeck(1);
    if (!deck.hidden && event.key === 'ArrowLeft') moveDeck(-1);
});

// panel links to a part of this page: close the panel first
panel.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) closeAll(false);
});

// ── the projects: hologram cards above a projector ──

const cards = [...deck.querySelectorAll('.deck-card')];
let current = 0;

function openDeck() {
    deck.hidden = false;
    stage.classList.add('deck-open');
    requestAnimationFrame(() => deck.classList.add('is-open'));
    placeCards();
    document.getElementById('deck-next').focus({ preventScroll: true });
}

function moveDeck(step) {
    current = (current + step + cards.length) % cards.length;
    placeCards();
}

// the card in the middle is big and bright, the others stand around it in a curve
function placeCards() {
    const narrow = window.innerWidth < 720;
    cards.forEach((card, i) => {
        let offset = i - current;
        if (offset > cards.length / 2) offset -= cards.length;
        if (offset < -cards.length / 2) offset += cards.length;
        const away = Math.abs(offset);
        card.style.transform = `translateX(${offset * (narrow ? 70 : 56)}%) translateZ(${-away * 140}px) rotateY(${offset * -24}deg)`;
        card.style.opacity = away > 3 ? 0 : 1 - away * 0.3;
        card.style.filter = away ? `blur(${away}px) brightness(${1 - away * 0.2})` : 'none';
        card.style.zIndex = 10 - away;
        card.classList.toggle('is-current', offset === 0);
        card.querySelector('a').tabIndex = offset === 0 ? 0 : -1;
        card.setAttribute('aria-hidden', String(offset !== 0));
    });
    document.getElementById('deck-count').textContent = `${current + 1} / ${cards.length}`;
}

document.getElementById('deck-prev').addEventListener('click', () => moveDeck(-1));
document.getElementById('deck-next').addEventListener('click', () => moveDeck(1));
cards.forEach((card, i) => card.addEventListener('click', event => {
    if (i !== current) {
        event.preventDefault();
        current = i;
        placeCards();
    }
}));

// swipe on a phone
let swipeStart = null;
deck.addEventListener('pointerdown', e => { swipeStart = e.clientX; });
deck.addEventListener('pointerup', e => {
    if (swipeStart === null) return;
    const moved = e.clientX - swipeStart;
    if (Math.abs(moved) > 50) moveDeck(moved < 0 ? 1 : -1);
    swipeStart = null;
});

// ── the terminal ─────────────────────────────────────────────────────────────

const log = document.getElementById('terminal-log');
const input = document.getElementById('terminal-input');
const history = [];
let historyIndex = 0;

function print(text, type = '') {
    const line = document.createElement('li');
    if (type) line.className = 't-' + type;
    line.textContent = text;
    log.append(line);
    // keep the log short
    while (log.children.length > 40) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    return line;
}

function printLink(before, label, href) {
    const line = print(before);
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (href.startsWith('http')) {
        a.target = '_blank';
        a.rel = 'noopener';
    }
    line.append(a);
}

const PLANETS = {
    projects: 'projects', '01': 'projects', work: 'projects',
    route: 'route', '02': 'route', experience: 'route',
    about: 'about', '03': 'about', me: 'about',
    skills: 'skills', '04': 'skills',
    hood: 'hood', '05': 'hood', server: 'hood', backend: 'hood',
    contact: 'contact', '06': 'contact'
};

const COMMANDS = {
    help() {
        print('commands:', 'dim');
        print('  ls                 list the planets');
        print('  cd <planet>        fly to a planet (cd projects, cd about ...)');
        print('  open <project>     open a project (open rumbopilot)');
        print('  curl /api/...      ask my back-end (curl /api/projects)');
        print('  whoami, cv, github, linkedin, contact, home, clear');
    },
    ls() {
        print('01 projects   02 route   03 about   04 skills   05 hood   06 contact');
    },
    cd(arg) {
        const id = PLANETS[arg];
        if (!arg || arg === '~' || arg === '..') return COMMANDS.home();
        if (!id) return print(`cd: no planet called "${arg}". Type ls.`, 'err');
        print(`flying to ${id}...`, 'ok');
        openPlanet(id);
    },
    open(arg) {
        if (!arg) return print('open what? Try: open qr-codex', 'err');
        const wanted = arg.replace(/[^a-z0-9]/g, '');
        const project = projects.find(p => p.title.toLowerCase().replace(/[^a-z0-9]/g, '').includes(wanted) || p.slug.includes(wanted));
        if (!project) {
            if (PLANETS[arg]) return COMMANDS.cd(arg);
            return print(`open: no project called "${arg}"`, 'err');
        }
        print(`opening ${project.title}...`, 'ok');
        window.location.href = pageUrl('projects/' + project.slug);
    },
    async curl(arg) {
        if (!arg || !arg.startsWith('/api/')) return print('usage: curl /api/projects', 'err');
        const started = performance.now();
        try {
            const res = await fetch(apiUrl(arg));
            const data = await res.json();
            print(`HTTP ${res.status} in ${Math.round(performance.now() - started)} ms`, res.ok ? 'ok' : 'err');
            let text = JSON.stringify(data, null, 2);
            if (text.length > 900) text = text.slice(0, 900) + '\n... (cut, see the full answer in the browser)';
            print(text, 'dim');
        } catch (e) {
            print('curl: could not reach the server', 'err');
        }
    },
    whoami() {
        print('Fabian Corsalini, 18. Full-stack developer from Delft.');
        print('now: software developer intern at OptimaSys, Marbella');
        print('next: Applied Data Science & AI at BUas (Sept 2027)');
    },
    cv() {
        printLink('my cv: ', 'Fabian-Corsalini-CV.pdf', BASE + 'Fabian-Corsalini-CV.pdf');
    },
    github() {
        printLink('', 'github.com/Gilamby', 'https://github.com/Gilamby');
    },
    linkedin() {
        printLink('', 'linkedin.com/in/fabian-corsalini', 'https://www.linkedin.com/in/fabian-corsalini-731a583b5');
    },
    contact() {
        COMMANDS.cd('contact');
    },
    home() {
        print('back to the start', 'ok');
        closeAll();
    },
    clear() {
        log.innerHTML = '';
    },
    sudo() {
        print('nice try. this incident will be reported to Fabian.', 'err');
    },
    exit() {
        print('leaving the universe...', 'ok');
        close3d();
    }
};

// on GitHub Pages there is no server, so the API answers come from saved files
function apiUrl(path) {
    if (!html.classList.contains('static-site')) return path;
    const name = path.replace(/^\/api\//, '').replace(/[?=&/]+/g, '-').replace(/-$/, '');
    return `${BASE}api/${name || 'index'}.json`;
}
window.gilambyApiUrl = apiUrl;   // home.js uses it for the API panel

document.getElementById('terminal-form').addEventListener('submit', async event => {
    event.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (!line) return;
    history.push(line);
    historyIndex = history.length;
    print('$ ' + line, 'cmd');

    const [name, ...rest] = line.split(/\s+/);
    const command = COMMANDS[name.toLowerCase()];
    if (command) await command(rest.join(' ').toLowerCase());
    else if (PLANETS[name.toLowerCase()]) COMMANDS.cd(name.toLowerCase());
    else print(`${name}: command not found. Type help.`, 'err');
});

// arrow up and down: the commands you typed before
input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' && historyIndex > 0) {
        historyIndex--;
        input.value = history[historyIndex];
        event.preventDefault();
    }
    if (event.key === 'ArrowDown' && historyIndex < history.length) {
        historyIndex++;
        input.value = history[historyIndex] || '';
        event.preventDefault();
    }
});

print(html.classList.contains('static-site') ? 'gilamby universe v2.0, server snapshot loaded' : 'gilamby universe v2.0, connected to the server', 'ok');
print('type help, or click a planet', 'dim');


