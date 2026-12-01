// ── The intro of the home page ──────────────────────────────────────────────
// 1. The title screen shows who I am, with a START button.
// 2. START plays two short space videos: into a ring of fire, then hyperspace.
// 3. Then the page shows why I want to study at BUas, and everything below it.

(function () {
    const html = document.documentElement;
    const portal = document.getElementById('portal');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    // The preview version (a folder of files) uses paths like "../" instead of "/".
    const BASE = html.dataset.base || '/';

    // On GitHub Pages there is no server, so the API answers come from saved files.
    // home.js uses this for the "Try my back-end" panel.
    window.gilambyApiUrl = function (path) {
        if (!html.classList.contains('static-site')) return path;
        const name = path.replace(/^\/api\//, '').replace(/[?=&/]+/g, '-').replace(/-$/, '');
        return `${BASE}api/${name || 'index'}.json`;
    };

    // ── 1. title screen ──

    document.getElementById('start-btn').addEventListener('click', event => {
        event.preventDefault();
        enter();
    });

    document.getElementById('replay').addEventListener('click', () => {
        try { sessionStorage.removeItem('gilamby-entered'); } catch (e) { /* no storage */ }
        html.classList.remove('entered');
        window.scrollTo(0, 0);
        document.getElementById('start-btn').focus();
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
        const title = document.getElementById('system-title');
        title.setAttribute('tabindex', '-1');
        title.focus({ preventScroll: true });
    }

    // ── 2. the portal ──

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

        text.textContent = 'Leaving Delft';
        await playFor(ring, 2.2);                 // CSS zooms into the ring while it plays

        text.textContent = 'Every dream starts with a jump';
        await playFor(warp, 2.4, 4);              // the fast part of the warp video
        ring.classList.remove('is-on');
        ring.pause();

        text.textContent = 'Next stop: Breda';
        white.classList.add('is-on');
        await wait(500);
        warp.pause();
        warp.classList.remove('is-on');
        text.textContent = '';
    }
})();
