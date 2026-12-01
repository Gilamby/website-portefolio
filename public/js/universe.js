// ── The 3D universe ──────────────────────────────────────────────────────────
// Made with three.js. You look at planet Gilamby from space, and around it
// the planets of my story go around on one orbit. A black hole pulls in a
// stream of code: that is the "under the hood" part (the back-end).
// All textures are drawn by code on a <canvas>, so there are no image files.

import * as THREE from '/vendor/three.module.min.js';
import { EffectComposer } from '/vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '/vendor/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '/vendor/addons/postprocessing/OutputPass.js';
import { Lensflare, LensflareElement } from '/vendor/addons/objects/Lensflare.js';

// ── small helpers ──

function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// run fn(k) with k going from 0 to 1 in "seconds"
function animate(seconds, fn) {
    return new Promise(resolve => {
        const start = performance.now();
        function step(now) {
            const t = Math.min((now - start) / (seconds * 1000), 1);
            fn(Math.min(1, Math.max(0, easeInOut(t))));
            if (t < 1) requestAnimationFrame(step);
            else resolve();
        }
        requestAnimationFrame(step);
    });
}

function mix(a, b, t) {
    t = Math.min(Math.max(t, 0), 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// ── noise: random but smooth values, used to draw planet surfaces ──
// I sample the noise on the sphere itself, so the texture has no seam.

function makeNoise(seed) {
    const random = n => {
        const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
        return x - Math.floor(x);
    };
    const smooth = t => t * t * (3 - 2 * t);
    const lerp = (a, b, t) => a + (b - a) * t;
    const corner = (x, y, z) => random(x + y * 57 + z * 113);

    function noise(x, y, z) {
        const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
        const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
        const a = lerp(lerp(corner(xi, yi, zi), corner(xi + 1, yi, zi), xf), lerp(corner(xi, yi + 1, zi), corner(xi + 1, yi + 1, zi), xf), yf);
        const b = lerp(lerp(corner(xi, yi, zi + 1), corner(xi + 1, yi, zi + 1), xf), lerp(corner(xi, yi + 1, zi + 1), corner(xi + 1, yi + 1, zi + 1), xf), yf);
        return lerp(a, b, zf);
    }

    // a few layers of noise on top of each other: big shapes and small details
    return function (x, y, z, layers = 5) {
        let total = 0, size = 1, weight = 0.5;
        for (let i = 0; i < layers; i++) {
            total += noise(x * size, y * size, z * size) * weight;
            size *= 2;
            weight *= 0.5;
        }
        return total;
    };
}

// draw a texture pixel by pixel. pixel(h, lat, ...) gives [r, g, b, a] for every pixel.
function sphereTexture(seed, scale, width, pixel) {
    const height = width / 2;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    const fbm = makeNoise(seed);

    for (let y = 0; y < height; y++) {
        const lat = Math.PI / 2 - (y / height) * Math.PI;
        for (let x = 0; x < width; x++) {
            const lon = (x / width) * Math.PI * 2;
            const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
            const h = fbm(px * scale + 10, py * scale + 10, pz * scale + 10);
            const [r, g, b, a = 255] = pixel(h, lat, fbm, px, py, pz);
            const i = (y * width + x) * 4;
            image.data[i] = r;
            image.data[i + 1] = g;
            image.data[i + 2] = b;
            image.data[i + 3] = a;
        }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

// the looks of the planets
const SURFACES = {
    // a gas giant with soft bands, like Jupiter
    gas: (seed, light, dark) => sphereTexture(seed, 2.2, 512, (h, lat, fbm, x, y, z) => {
        const band = Math.sin(lat * 16 + fbm(x * 3, y * 3, z * 3, 3) * 5);
        return mix(dark, light, 0.5 + band * 0.32 + (h - 0.5) * 0.7);
    }),
    // a rocky planet with dust, like Mars
    rock: (seed, light, dark) => sphereTexture(seed, 3, 512, h => mix(dark, light, (h - 0.3) * 2.2)),
    // an ocean world with a few islands
    ocean: seed => sphereTexture(seed, 2.4, 512, h => h > 0.58
        ? mix([86, 120, 84], [190, 176, 140], (h - 0.58) * 5)
        : mix([6, 26, 64], [22, 92, 150], h * 1.7)),
    // an ice planet: white and pale blue
    ice: seed => sphereTexture(seed, 2.8, 512, (h, lat) => mix([110, 140, 185], [236, 242, 250], (h - 0.35) * 2 + Math.abs(lat) * 0.3)),
    // planet Gilamby: like the earth seen from space
    earth: () => sphereTexture(7, 1.8, 1024, (h, lat) => {
        if (Math.abs(lat) > 1.28 - h * 0.3) return [222, 230, 240];          // ice at the poles
        if (h < 0.53) return mix([3, 16, 44], [14, 58, 116], h * 1.7);        // sea
        if (h < 0.555) return [172, 162, 126];                                // beach
        return mix([48, 86, 46], [146, 124, 84], (h - 0.555) * 4);            // land
    }),
    // white clouds, see-through where there are no clouds
    clouds: () => sphereTexture(21, 3, 1024, (h, lat, fbm, x, y, z) => {
        const c = fbm(x * 3, y * 6, z * 3);
        return [255, 255, 255, Math.max(0, (c - 0.5) * 3.2) * 255];
    })
};

// lines of code, used for the stream that falls into the black hole.
// These are real lines from the code of this website.
const CODE = [
    "router.get('/projects', (req, res) => {",
    "  const rows = db.prepare('SELECT * FROM projects').all();",
    "  res.json({ count: rows.length, projects: rows });",
    "app.use(helmet({ contentSecurityPolicy: { ... } }));",
    "const ok = await bcrypt.compare(password, hash);",
    "if (!ok) return res.status(401).render('admin/login');",
    "INSERT INTO visits (day, page, device, count) VALUES (?, ?, ?, 1)",
    "ON CONFLICT (day, page, device) DO UPDATE SET count = count + 1",
    "const res = await fetch(url, { signal: AbortSignal.timeout(8000) });",
    "this.camera.position.lerpVectors(fromPos, toPos, k);",
    "for (const c of this.chapters) c.angle += speed * move;",
    "git commit -m \"Universe: planets and a black hole\"",
    "npm test   # 12 tests, 0 failed",
    "<h1 id=\"hero-name\">Fabian Corsalini</h1>",
    ".stage { position: relative; overflow: hidden; }",
    "export class Universe { constructor({ stage, canvas }) {"
];

// a long texture with many lines of code, for the stream
function codeStreamTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.font = '26px monospace';
    ctx.textBaseline = 'top';
    for (let row = 0; row < 15; row++) {
        let x = -Math.random() * 400;
        while (x < canvas.width) {
            const line = CODE[Math.floor(Math.random() * CODE.length)];
            ctx.fillStyle = Math.random() < 0.2 ? 'rgba(255, 190, 120, 0.95)' : `rgba(210, 230, 255, ${0.5 + Math.random() * 0.5})`;
            ctx.fillText(line, x, row * 34 + 4);
            x += ctx.measureText(line).width + 40;
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
}

// the glowing disk around the black hole: hot near the hole, cooler outside
function diskTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(256, 256, 70, 256, 256, 256);
    gradient.addColorStop(0, 'rgba(255, 245, 220, 1)');
    gradient.addColorStop(0.15, 'rgba(255, 180, 90, 0.95)');
    gradient.addColorStop(0.45, 'rgba(200, 90, 40, 0.5)');
    gradient.addColorStop(1, 'rgba(80, 20, 10, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    // thin rings make it look like it is turning
    ctx.strokeStyle = 'rgba(255, 230, 190, 0.25)';
    for (let r = 80; r < 250; r += 6) {
        ctx.lineWidth = Math.random() * 2;
        ctx.beginPath();
        ctx.arc(256, 256, r, Math.random() * 6, Math.random() * 6 + 3);
        ctx.stroke();
    }
    return new THREE.CanvasTexture(canvas);
}

// a soft round glow
function glowTexture(color) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
}

function glowSprite(color, size, opacity = 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    sprite.scale.set(size, size, 1);
    return sprite;
}

// a thin glowing edge around a planet (brighter where you look past the planet)
function atmosphere(radius, color, strength = 1) {
    return new THREE.Mesh(
        new THREE.SphereGeometry(radius, 48, 32),
        new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
            uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
            vertexShader: `
                varying vec3 vNormal;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }`,
            fragmentShader: `
                uniform vec3 color;
                uniform float strength;
                varying vec3 vNormal;
                void main() {
                    float edge = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
                    gl_FragColor = vec4(color, 1.0) * edge * strength;
                }`
        })
    );
}

// ── the planets of my story ──

const CHAPTERS = [
    { id: 'projects', nr: '01', name: 'Projects', size: 3.4, surface: () => SURFACES.gas(1, [236, 214, 170], [150, 96, 56]), air: '#f3c98a', ring: true, start: 0.3 },
    { id: 'route', nr: '02', name: 'My route', size: 2.1, surface: () => SURFACES.rock(2, [214, 120, 74], [92, 40, 24]), air: '#ff9a6a', start: 1.5 },
    { id: 'about', nr: '03', name: 'About me', size: 2.4, surface: () => SURFACES.ocean(3), air: '#7fd0ff', start: 2.6 },
    { id: 'skills', nr: '04', name: 'Skills', size: 2.7, surface: () => SURFACES.gas(4, [206, 220, 240], [74, 96, 150]), air: '#a9c8ff', start: 3.8 },
    { id: 'contact', nr: '06', name: 'Contact', size: 1.7, surface: () => SURFACES.ice(5), air: '#dff4ff', start: 5.0 }
];

// the orbit of the planets (on a phone it is made smaller in resize())
const ORBIT = { x: 0, y: 10, z: -8, width: 34, depth: 20 };
const HOME_TARGET = new THREE.Vector3(0, 3, 0);

export function hasWebGL() {
    try {
        const test = document.createElement('canvas');
        return Boolean(window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl')));
    } catch (e) {
        return false;
    }
}

export class Universe {
    constructor({ stage, canvas, labels, onSelect }) {
        this.stage = stage;
        this.labels = labels;
        this.onSelect = onSelect;
        this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.paused = false;        // planets stop moving while a panel is open
        this.flying = false;
        this.focused = null;
        this.hovered = null;
        this.running = false;
        this.visible = true;
        this.pointer = new THREE.Vector2(-9, -9);
        this.mouse = { x: 0, y: 0 };
        this.ray = new THREE.Raycaster();

        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        this.renderer.setClearColor(0x020409);
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
        this.target = HOME_TARGET.clone();

        // bloom: bright things (the sun, the black hole, the air of the planets) give a soft glow
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.4, 0.75);
        this.composer.addPass(this.bloom);
        this.composer.addPass(new OutputPass());

        this.buildSky();
        this.buildHomePlanet();
        this.buildChapters();
        this.buildBlackHole();
        this.buildDetails();
        this.buildLabels();

        this.resize();
        this.camera.position.copy(this.homePosition());
        this.camera.lookAt(this.target);

        window.addEventListener('resize', () => this.resize());
        stage.addEventListener('pointermove', e => this.onPointerMove(e));
        stage.addEventListener('pointerleave', () => this.pointer.set(-9, -9));
        canvas.addEventListener('click', () => {
            if (this.hovered && !this.flying) this.onSelect(this.hovered);
        });

        // stop drawing when the universe is not on the screen
        new IntersectionObserver(entries => {
            this.visible = entries[0].isIntersecting;
            if (this.visible && this.running) this.loop();
        }).observe(stage);
    }

    buildSky() {
        // one strong sun from the side gives every planet a day side and a night side
        this.scene.add(new THREE.AmbientLight(0x223355, 0.35));
        const sunPosition = new THREE.Vector3(-260, 120, -200);
        // the light comes from the front left, so we see the day side of the planets
        const sun = new THREE.DirectionalLight(0xfff4e6, 3.2);
        sun.position.set(-120, 60, 80);
        this.scene.add(sun);
        const rim = new THREE.DirectionalLight(0x6fa8ff, 0.8);       // a cool light from the back right
        rim.position.set(120, 20, -120);
        this.scene.add(rim);

        // the sun itself, far away, with a lens flare like a real camera
        const star = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }));
        star.position.copy(sunPosition);
        this.scene.add(star);
        const corona = glowSprite('rgba(255, 220, 170, 0.9)', 70, 0.6);
        corona.position.copy(sunPosition);
        this.scene.add(corona);
        const flare = new Lensflare();
        flare.addElement(new LensflareElement(glowTexture('rgba(255, 240, 220, 1)'), 300, 0, new THREE.Color(0xfff0dd)));
        flare.addElement(new LensflareElement(glowTexture('rgba(140, 180, 255, 0.6)'), 70, 0.4));
        flare.addElement(new LensflareElement(glowTexture('rgba(255, 200, 140, 0.5)'), 110, 0.65));
        flare.addElement(new LensflareElement(glowTexture('rgba(120, 220, 255, 0.4)'), 50, 0.9));
        flare.position.copy(sunPosition);
        this.scene.add(flare);

        // stars
        const amount = 3500;
        const positions = new Float32Array(amount * 3);
        const colors = new Float32Array(amount * 3);
        const color = new THREE.Color();
        for (let i = 0; i < amount; i++) {
            const v = new THREE.Vector3().randomDirection().multiplyScalar(300 + Math.random() * 500);
            positions.set([v.x, v.y, v.z], i * 3);
            color.setHSL(0.55 + Math.random() * 0.1, 0.3, 0.7 + Math.random() * 0.3);
            colors.set([color.r, color.g, color.b], i * 3);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.stars = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true }));
        this.scene.add(this.stars);

        // a real video of a nebula behind everything
        const video = document.createElement('video');
        video.src = this.stage.dataset.nebula;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.crossOrigin = 'anonymous';
        if (!this.still) video.play().catch(() => {});
        const background = new THREE.VideoTexture(video);
        background.colorSpace = THREE.SRGBColorSpace;
        this.scene.background = background;
        this.nebulaVideo = video;
    }

    buildHomePlanet() {
        this.home = new THREE.Mesh(
            new THREE.SphereGeometry(40, 128, 96),
            new THREE.MeshStandardMaterial({ map: SURFACES.earth(), roughness: 0.85 })
        );
        this.home.position.set(0, -46, 0);
        this.home.rotation.x = 1.25;          // tilt it, so we look at the land and the sea, not at the pole
        this.scene.add(this.home);

        this.clouds = new THREE.Mesh(
            new THREE.SphereGeometry(40.4, 128, 96),
            new THREE.MeshStandardMaterial({ map: SURFACES.clouds(), transparent: true, depthWrite: false, roughness: 1 })
        );
        this.clouds.position.copy(this.home.position);
        this.clouds.rotation.x = 1.25;
        this.scene.add(this.clouds);

        const air = atmosphere(42.5, '#4f9dff', 1.2);
        air.position.copy(this.home.position);
        this.scene.add(air);
    }

    buildChapters() {
        this.chapters = CHAPTERS.map(info => {
            const group = new THREE.Group();
            const planet = new THREE.Mesh(
                new THREE.SphereGeometry(info.size, 64, 48),
                new THREE.MeshStandardMaterial({ map: info.surface(), roughness: 0.9 })
            );
            planet.rotation.z = 0.3;
            planet.userData.id = info.id;
            group.add(planet);
            group.add(atmosphere(info.size * 1.06, info.air, 0.55));

            if (info.ring) {
                const ring = new THREE.Mesh(
                    new THREE.RingGeometry(info.size * 1.4, info.size * 2.2, 96),
                    new THREE.MeshStandardMaterial({ color: 0xe8d2a8, side: THREE.DoubleSide, transparent: true, opacity: 0.45, roughness: 1 })
                );
                ring.rotation.x = 1.25;
                group.add(ring);
            }

            // a few small moons go around some planets
            const moons = [];
            const moonCount = { projects: 3, about: 1, skills: 2 }[info.id] || 0;
            for (let i = 0; i < moonCount; i++) {
                const moon = new THREE.Mesh(
                    new THREE.SphereGeometry(info.size * 0.15, 16, 12),
                    new THREE.MeshStandardMaterial({ color: 0xbdb8b0, roughness: 1 })
                );
                group.add(moon);
                moons.push({ mesh: moon, distance: info.size * (2 + i * 0.6), speed: 0.6 - i * 0.15, angle: i * 2 });
            }

            this.scene.add(group);
            return { ...info, group, planet, moons, angle: info.start };
        });

        // the orbit line (its points are set in resize)
        this.orbitLine = new THREE.LineLoop(
            new THREE.BufferGeometry(),
            new THREE.LineBasicMaterial({ color: 0x8fb4e8, transparent: true, opacity: 0.22 })
        );
        this.scene.add(this.orbitLine);
    }

    buildBlackHole() {
        const group = new THREE.Group();
        group.position.set(-34, 21, -46);

        const hole = new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
        hole.userData.id = 'hood';
        group.add(hole);

        // the hot disk, seen almost from the side
        this.disk = new THREE.Mesh(
            new THREE.RingGeometry(2.9, 10, 128),
            new THREE.MeshBasicMaterial({ map: diskTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        this.disk.rotation.x = 1.3;
        this.disk.rotation.y = -0.25;
        group.add(this.disk);
        group.add(glowSprite('rgba(255, 170, 90, 0.9)', 13, 0.55));

        // a stream of code that curves into the black hole
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(40, -10, 10),
            new THREE.Vector3(26, -2, 0),
            new THREE.Vector3(12, 1, -4),
            new THREE.Vector3(4, 0.5, -1),
            new THREE.Vector3(0, 0, 0)
        ]);
        const steps = 120;
        const positions = [];
        const uvs = [];
        const indices = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const point = curve.getPoint(t);
            const width = 0.3 + Math.pow(1 - t, 1.6) * 9;      // wide far away, thin at the hole
            positions.push(point.x, point.y + width / 2, point.z, point.x, point.y - width / 2, point.z);
            uvs.push(t * 6, 1, t * 6, 0);
            if (i < steps) {
                const a = i * 2;
                indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        this.codeTexture = codeStreamTexture();
        this.stream = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
            map: this.codeTexture, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1
        }));
        group.add(this.stream);

        this.scene.add(group);
        this.blackHole = { id: 'hood', nr: '05', name: 'Under the hood', size: 3, group, planet: hole };
    }

    buildDetails() {
        // an asteroid belt: many small rocks on a wide ring
        const rocks = 360;
        this.belt = new THREE.InstancedMesh(
            new THREE.IcosahedronGeometry(0.22, 0),
            new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 1, flatShading: true }),
            rocks
        );
        this.beltRocks = [];
        for (let i = 0; i < rocks; i++) {
            this.beltRocks.push({
                angle: Math.random() * Math.PI * 2,
                spread: 1.18 + Math.random() * 0.16,
                height: (Math.random() - 0.5) * 1.6,
                size: 0.3 + Math.random() * 0.7,
                spin: Math.random() * Math.PI
            });
        }
        this.scene.add(this.belt);

        // a small satellite around planet Gilamby, with a blinking light
        this.satellite = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xdfe6f5, metalness: 0.6, roughness: 0.4 }));
        const panelMaterial = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide });
        const left = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), panelMaterial);
        const right = left.clone();
        left.position.x = -1.3;
        right.position.x = 1.3;
        this.satLight = glowSprite('rgba(255, 90, 90, 1)', 1.1, 1);
        this.satLight.position.y = 0.45;
        this.satellite.add(body, left, right, this.satLight);
        this.scene.add(this.satellite);

        // a comet that flies by now and then
        this.comet = new THREE.Mesh(
            new THREE.PlaneGeometry(14, 0.3),
            new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255, 255, 255, 1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })
        );
        this.scene.add(this.comet);
        this.nextComet = 3;
    }

    buildLabels() {
        for (const c of [...this.chapters, this.blackHole]) {
            const label = document.createElement('div');
            label.className = 'planet-label';
            label.innerHTML = `<b>${c.nr}</b> ${c.name}`;
            this.labels.append(label);
            c.label = label;
        }
        this.clickable = [...this.chapters.map(c => c.planet), this.blackHole.planet];

        // the target that jumps to the planet under the mouse
        this.reticle = document.createElement('div');
        this.reticle.className = 'reticle';
        this.reticle.innerHTML = '<i></i><i></i><i></i><i></i><span></span>';
        this.labels.append(this.reticle);
    }

    orbitPoint(angle) {
        // a flat circle, tilted: the back of the orbit is higher than the front
        const x = Math.cos(angle) * ORBIT.width;
        const z = Math.sin(angle) * ORBIT.depth;
        return new THREE.Vector3(ORBIT.x + x, ORBIT.y - z * 0.28, ORBIT.z + z);
    }

    placeBelt(time) {
        const matrix = new THREE.Matrix4();
        const rotation = new THREE.Quaternion();
        const scale = new THREE.Vector3();
        const position = new THREE.Vector3();
        this.beltRocks.forEach((rock, i) => {
            const a = rock.angle + time * 0.01;
            const x = Math.cos(a) * ORBIT.width * rock.spread;
            const z = Math.sin(a) * ORBIT.depth * rock.spread;
            rotation.setFromEuler(new THREE.Euler(rock.spin + time * 0.3, rock.spin, 0));
            scale.setScalar(rock.size);
            position.set(ORBIT.x + x, ORBIT.y - z * 0.28 + rock.height, ORBIT.z + z);
            matrix.compose(position, rotation, scale);
            this.belt.setMatrixAt(i, matrix);
        });
        this.belt.instanceMatrix.needsUpdate = true;
    }

    homePosition() {
        // on a narrow (phone) screen the camera goes further back
        const back = Math.max(1, 0.95 / this.camera.aspect);
        return new THREE.Vector3(0, 6 * back, 46 * back);
    }

    find(id) {
        return [...this.chapters, this.blackHole].find(c => c.id === id);
    }

    resize() {
        const width = this.stage.clientWidth;
        const height = this.stage.clientHeight;
        this.renderer.setSize(width, height, false);
        this.composer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        // a narrow screen gets a smaller orbit, so all planets fit
        const narrow = this.camera.aspect < 1;
        ORBIT.width = narrow ? 15 : 34;
        ORBIT.depth = narrow ? 14 : 20;
        const points = [];
        for (let i = 0; i <= 128; i++) points.push(this.orbitPoint((i / 128) * Math.PI * 2));
        this.orbitLine.geometry.setFromPoints(points);
        this.placeBelt(0);

        if (!this.flying && !this.focused) this.camera.position.copy(this.homePosition());
    }

    onPointerMove(event) {
        const box = this.stage.getBoundingClientRect();
        this.pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1;
        this.pointer.y = -((event.clientY - box.top) / box.height) * 2 + 1;
        this.mouse.x = this.pointer.x;
        this.mouse.y = this.pointer.y;
    }

    // ── flying ──

    async flyTo(id) {
        const c = this.find(id);
        if (!c || this.flying) return;
        this.flying = true;
        this.paused = true;
        this.focused = id;

        const planet = c.group.position.clone();
        const fromPos = this.camera.position.clone();
        const fromTarget = this.target.clone();

        // stand in front of the planet, a bit above it
        const direction = this.homePosition().sub(planet).normalize();
        const toPos = planet.clone().add(direction.multiplyScalar(c.size * 6 + 4)).add(new THREE.Vector3(0, c.size * 0.6, 0));
        // look a bit to the right of the planet, so the planet is on the left and the panel on the right
        const right = new THREE.Vector3().subVectors(planet, toPos).cross(new THREE.Vector3(0, 1, 0)).normalize();
        const wide = this.camera.aspect > 1.1;
        const toTarget = planet.clone().add(right.multiplyScalar(wide ? c.size * 1.6 : 0)).add(new THREE.Vector3(0, wide ? 0 : -c.size * 0.9, 0));

        await animate(this.still ? 0.01 : 1.6, k => {
            this.camera.position.lerpVectors(fromPos, toPos, k);
            this.target.lerpVectors(fromTarget, toTarget, k);
        });
        this.flying = false;
    }

    async flyHome() {
        if (this.flying) return;
        this.flying = true;
        const fromPos = this.camera.position.clone();
        const fromTarget = this.target.clone();
        const toPos = this.homePosition();
        await animate(this.still ? 0.01 : 1.4, k => {
            this.camera.position.lerpVectors(fromPos, toPos, k);
            this.target.lerpVectors(fromTarget, HOME_TARGET, k);
        });
        this.focused = null;
        this.paused = false;
        this.flying = false;
    }

    // ── arriving: a flash of light hits planet Gilamby and throws up some rocks ──

    arrive() {
        if (this.still) return;
        this.flyIn();
        setTimeout(() => this.impact(), 3600);
    }

    // the camera comes from far away, through the asteroid belt, to the start position
    async flyIn() {
        this.flying = true;
        const home = this.homePosition();
        const path = new THREE.CatmullRomCurve3([
            new THREE.Vector3(60, 40, 260),
            new THREE.Vector3(30, 22, 120),
            new THREE.Vector3(8, 12, 70),
            home.clone()
        ]);
        const fromTarget = new THREE.Vector3(-20, 10, -60);
        await animate(4, k => {
            this.camera.position.copy(path.getPoint(k));
            this.target.lerpVectors(fromTarget, HOME_TARGET, k);
        });
        this.flying = false;
    }

    impact() {
        const flash = glowSprite('rgba(220, 230, 255, 1)', 1, 1);
        flash.position.set(0, -4, 2);
        this.scene.add(flash);

        const amount = 80;
        const positions = new Float32Array(amount * 3);
        const speeds = [];
        for (let i = 0; i < amount; i++) {
            positions.set([0, -5, 2], i * 3);
            speeds.push(new THREE.Vector3((Math.random() - 0.5) * 16, Math.random() * 12 + 2, (Math.random() - 0.5) * 10));
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const debris = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xc8d4ff, size: 3, sizeAttenuation: false, transparent: true }));
        this.scene.add(debris);

        const start = performance.now();
        const step = now => {
            const t = (now - start) / 1000;
            const k = Math.min(t / 1.8, 1);
            flash.scale.setScalar(4 + Math.sqrt(k) * 40);
            flash.material.opacity = 1 - k;
            speeds.forEach((v, i) => {
                positions[i * 3] = v.x * t;
                positions[i * 3 + 1] = -5 + v.y * t - 6 * t * t;      // up, then down again
                positions[i * 3 + 2] = 2 + v.z * t;
            });
            geometry.attributes.position.needsUpdate = true;
            debris.material.opacity = 1 - k;
            if (k < 1) requestAnimationFrame(step);
            else this.scene.remove(flash, debris);
        };
        requestAnimationFrame(step);
    }

    // ── drawing ──

    start() {
        this.running = true;
        this.last = performance.now();
        this.loop();
    }

    loop() {
        if (this.looping) return;
        this.looping = true;
        const frame = now => {
            if (!this.running || !this.visible) {
                this.looping = false;
                return;
            }
            const seconds = Math.min((now - this.last) / 1000, 0.05);
            this.last = now;
            this.update(seconds, now / 1000);
            this.composer.render();
            this.placeLabels();
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    update(seconds, time) {
        const move = this.still ? 0 : seconds;

        // planets go around, slower when you point at one
        const speed = this.hovered ? 0.012 : 0.04;
        for (const c of this.chapters) {
            if (!this.paused) c.angle += speed * move;
            c.group.position.copy(this.orbitPoint(c.angle));
            c.planet.rotation.y += 0.15 * move;
            for (const m of c.moons) {
                m.angle += m.speed * move;
                m.mesh.position.set(Math.cos(m.angle) * m.distance, Math.sin(m.angle * 0.7) * 0.4, Math.sin(m.angle) * m.distance);
            }
        }
        if (!this.still) this.placeBelt(time);
        this.home.rotation.y += 0.008 * move;
        this.clouds.rotation.y += 0.012 * move;
        this.disk.rotation.z -= 0.3 * move;
        this.codeTexture.offset.x -= 0.12 * move;       // the code flows into the black hole
        this.stars.rotation.y += 0.002 * move;

        // the satellite goes around planet Gilamby, just above the air
        const satAngle = time * 0.12;
        this.satellite.position.set(Math.cos(satAngle) * 30, -14 + Math.sin(satAngle) * 6, Math.sin(satAngle) * 24);
        this.satellite.rotation.y = -satAngle;
        this.satLight.material.opacity = Math.sin(time * 4) > 0.6 ? 1 : 0.15;

        // the comet
        if (!this.still) {
            this.nextComet -= seconds;
            if (this.nextComet < 0) {
                this.nextComet = 8 + Math.random() * 8;
                this.cometStart = time;
                this.cometFrom = new THREE.Vector3(60 + Math.random() * 60, 50 + Math.random() * 30, -120);
            }
            const age = this.cometStart ? time - this.cometStart : 99;
            if (age < 1.6) {
                const direction = new THREE.Vector3(-1, -0.45, 0).normalize();
                this.comet.position.copy(this.cometFrom).addScaledVector(direction, age * 70);
                this.comet.rotation.z = Math.atan2(direction.y, direction.x);
                this.comet.material.opacity = Math.sin((age / 1.6) * Math.PI);
            } else {
                this.comet.material.opacity = 0;
            }
        }

        // the camera moves a little with the mouse (only at home)
        if (!this.focused && !this.flying) {
            const home = this.homePosition();
            this.camera.position.x += (home.x + this.mouse.x * 3 - this.camera.position.x) * 0.04;
            this.camera.position.y += (home.y + this.mouse.y * 1.5 - this.camera.position.y) * 0.04;
        }
        this.camera.lookAt(this.target);

        // which planet is under the mouse?
        this.ray.setFromCamera(this.pointer, this.camera);
        const hit = this.ray.intersectObjects(this.clickable)[0];
        const id = hit ? hit.object.userData.id : null;
        if (id !== this.hovered) {
            this.hovered = id;
            this.stage.classList.toggle('is-pointer', Boolean(id));
        }
    }

    // put the HTML labels on the right place on the screen
    placeLabels() {
        const width = this.stage.clientWidth;
        const height = this.stage.clientHeight;
        const point = new THREE.Vector3();
        const toScreen = p => [(p.x + 1) / 2 * width, (1 - p.y) / 2 * height];

        for (const c of [...this.chapters, this.blackHole]) {
            point.copy(c.group.position).add(new THREE.Vector3(0, -c.size * 1.3, 0)).project(this.camera);
            const [x, y] = toScreen(point);
            c.label.style.opacity = point.z < 1 && !this.focused ? 1 : 0;
            c.label.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
            c.label.classList.toggle('is-hover', c.id === this.hovered);
        }

        // the target around the planet under the mouse
        const target = this.hovered ? this.find(this.hovered) : null;
        if (target && !this.focused) {
            point.copy(target.group.position).project(this.camera);
            const [x, y] = toScreen(point);
            const edge = target.group.position.clone().add(new THREE.Vector3(target.size * 1.5, 0, 0)).project(this.camera);
            const size = Math.max(44, Math.abs(edge.x - point.x) * width);
            this.reticle.style.width = this.reticle.style.height = size + 'px';
            this.reticle.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
            this.reticle.querySelector('span').textContent = `${target.nr}  ${target.name}  ·  open`;
            this.reticle.classList.add('is-on');
        } else {
            this.reticle.classList.remove('is-on');
        }
    }
}
