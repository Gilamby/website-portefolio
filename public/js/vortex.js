// ── The code black hole on the title screen ─────────────────────────────────
// Lines of code (real lines from this website) turn around a black hole
// and fall in. The closer they get, the smaller, faster and hotter they are.

(function () {
    const canvas = document.getElementById('vortex');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const code = [
        "app.get('/api/projects')", 'res.json(projects)', 'SELECT * FROM projects', 'db.prepare(sql).all()',
        'await fetch(url)', 'bcrypt.compare(password, hash)', 'router.post("/contact")', 'git push origin main',
        'npm test', 'new THREE.Scene()', 'ctx.arc(x, y, r, 0, Math.PI * 2)', 'display: grid;', '<h1>Fabian</h1>',
        'export class Universe', 'if (!ok) return res.status(401)', 'const stats = getStats(30)', 'requestAnimationFrame(frame)',
        'ON CONFLICT DO UPDATE', 'helmet({ contentSecurityPolicy })', 'for (const p of projects)', '{ "count": 10 }'
    ];

    let width = 0, height = 0, cx = 0, cy = 0, hole = 50, reach = 300;
    let pieces = [];

    function newPiece(far) {
        return {
            text: code[Math.floor(Math.random() * code.length)],
            angle: Math.random() * Math.PI * 2,
            radius: (far ? hole * 2.5 : hole * 1.5) + Math.random() * reach
        };
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        // on a wide screen the black hole is on the right, on a phone at the bottom
        const wide = width > 900;
        cx = wide ? width * 0.72 : width * 0.5;
        cy = wide ? height * 0.5 : height * 0.82;
        hole = Math.min(width, height) * (wide ? 0.075 : 0.09);
        reach = wide ? width * 0.3 : width * 0.55;          // how far from the hole the code starts
        pieces = [];
        for (let i = 0; i < (wide ? 110 : 60); i++) pieces.push(newPiece(false));
    }

    function drawPiece(p) {
        // the disk is seen from the side, so it looks flat (y * 0.36)
        const x = cx + Math.cos(p.angle) * p.radius;
        const y = cy + Math.sin(p.angle) * p.radius * 0.36;
        const closeness = Math.min(1, (hole * 6) / p.radius);          // 0 = far, 1 = at the hole
        const size = Math.max(6, Math.min(17, p.radius / 16));
        const hot = closeness > 0.55;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(Math.cos(p.angle) * 0.36, -Math.sin(p.angle)));
        ctx.font = `${size}px "JetBrains Mono", monospace`;
        ctx.fillStyle = hot
            ? `rgba(255, ${Math.round(220 - closeness * 90)}, ${Math.round(160 - closeness * 110)}, ${0.35 + closeness * 0.6})`
            : `rgba(190, 215, 255, ${0.12 + closeness * 0.7})`;
        ctx.fillText(p.text, 0, 0);
        ctx.restore();
    }

    function drawHole() {
        // light bent around the hole: a bright orange ring
        const glow = ctx.createRadialGradient(cx, cy, hole * 0.9, cx, cy, hole * 3.2);
        glow.addColorStop(0, 'rgba(255, 200, 130, 0.9)');
        glow.addColorStop(0.12, 'rgba(255, 140, 60, 0.45)');
        glow.addColorStop(0.5, 'rgba(120, 60, 160, 0.12)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, hole * 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(cx, cy, hole, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 230, 190, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, hole * 1.04, 0, Math.PI * 2);
        ctx.stroke();
    }

    let last = performance.now();
    function frame(now) {
        const seconds = Math.min((now - last) / 1000, 0.05);
        last = now;
        ctx.clearRect(0, 0, width, height);

        for (const p of pieces) {
            if (!still) {
                // closer = faster (like a real orbit), and slowly pulled in
                p.angle += seconds * (40 / Math.max(p.radius, hole)) * 2.2;
                p.radius -= seconds * (8 + (hole * 900) / p.radius);
                if (p.radius < hole * 1.02) Object.assign(p, newPiece(true));
            }
        }

        // pieces behind the hole first, then the hole, then the pieces in front
        for (const p of pieces) if (Math.sin(p.angle) < 0) drawPiece(p);
        drawHole();
        for (const p of pieces) if (Math.sin(p.angle) >= 0) drawPiece(p);

        if (!still && !document.documentElement.classList.contains('entered')) requestAnimationFrame(frame);
        else if (!still) setTimeout(() => requestAnimationFrame(frame), 500);   // paused while the title is hidden
    }

    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(frame);
})();
