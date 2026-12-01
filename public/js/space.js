// ── Stars behind every page ──────────────────────────────────────────────────
// A fixed canvas with three layers of stars. When you scroll, the close
// stars move a bit faster than the far ones, so it feels like depth.

(function () {
    const canvas = document.createElement('canvas');
    canvas.className = 'space-bg';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors = ['#ffffff', '#cfe8ff', '#e6d6ff', '#fff1d6'];
    let stars = [];
    let width = 0;
    let height = 0;

    function makeStars() {
        stars = [];
        const amount = Math.round((width * height) / 5000);
        for (let i = 0; i < amount; i++) {
            stars.push({
                x: Math.random() * width,
                y: Math.random() * height,
                size: Math.random() * 1.4 + 0.3,
                depth: Math.random(),              // 0 = far away, 1 = close
                color: colors[Math.floor(Math.random() * colors.length)],
                blink: Math.random() * Math.PI * 2
            });
        }
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        makeStars();
    }

    function draw(time) {
        ctx.clearRect(0, 0, width, height);
        const scroll = window.scrollY;

        for (const s of stars) {
            // move with the scroll, and start again at the bottom
            let y = (s.y - scroll * (0.05 + s.depth * 0.2)) % height;
            if (y < 0) y += height;

            const alpha = still ? 0.7 : 0.45 + Math.sin(time / 1000 + s.blink) * 0.3;
            ctx.globalAlpha = Math.max(alpha, 0.1);
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, y, s.size * (0.6 + s.depth * 0.6), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (!still) requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    if (still) window.addEventListener('scroll', () => draw(0), { passive: true });
    resize();
    requestAnimationFrame(draw);
})();
