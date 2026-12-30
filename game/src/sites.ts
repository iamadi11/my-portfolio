/** Every station and what moves on it: parts placed by `plans.ts`, the observation deck, and the machines Blood runs. */
import {
    AdditiveBlending,
    BatchedMesh,
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    CanvasTexture,
    CircleGeometry,
    Color,
    CylinderGeometry,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    InstancedMesh,
    LineBasicMaterial,
    LineSegments,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    PlaneGeometry,
    PointLight,
    Quaternion,
    RingGeometry,
    ShaderMaterial,
    SphereGeometry,
    SRGBColorSpace,
    Vector3,
    type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { PLANS } from './plans';
import { DRAWERS, F, FRAME_BARS, PARCEL_N, PARCELS, places, rs } from './sim';
import type { LoadModel, LoadTexture, Tier } from './textures';

/** Equal to the divisor in game/blender/hub.py. */
const LIGHT_SCALE = 4;
/** Lamps read brighter than physics says beside a disc this bright. */
const LAMP_GAIN = 14;
/** Beyond this many times its own size a part is drawn from the light set. */
const NEAR = 13;
/** Within this many metres everything is drawn in full, or small parts melt while you look at them. */
const CLOSE = 130;
/** Metres past which a place is not drawn at all: it would be a few pixels behind its marker. */
const GONE = 1900;

type Instance = { part: string; at: Matrix4; centre: Vector3; size: number; place: number; tint?: Color };

/** The parts in a file by name, each with the matrix that turns its packed numbers into metres. */
function parts(scene: Object3D) {
    const shapes = new Map<string, { geometry: BufferGeometry; own: Matrix4 }>();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        // gltfpack puts the mesh in a child of the named node, and drops colours that are all white.
        const name = (m.name in SIZES ? m.name : (m.parent?.name ?? '')).replace(/[._]?\d{3}$/, '');
        const { geometry } = m;
        const n = geometry.attributes.position.count;
        if (!geometry.attributes.color)
            geometry.setAttribute('color', new BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true));
        shapes.set(name, { geometry, own: m.matrixWorld.clone() });
    });
    return shapes;
}

/** All copies of all parts of one detail level, drawn together. */
function batch(scene: Object3D, list: Instance[], skin: MeshStandardMaterial, shadows: boolean) {
    const shapes = parts(scene);
    let [vertices, indices] = [0, 0];
    for (const { geometry } of shapes.values()) {
        vertices += geometry.attributes.position.count;
        indices += geometry.index!.count;
    }
    const all = new BatchedMesh(list.length, vertices, indices, skin);
    all.castShadow = shadows;
    all.receiveShadow = shadows;
    all.sortObjects = false;
    const ids = new Map([...shapes].map(([name, s]) => [name, all.addGeometry(s.geometry)]));
    const m = new Matrix4();
    list.forEach((it) => {
        if (!(it.part in SIZES)) throw new Error(`No part called ${it.part}`);
        // The light set leaves out pipes and vents too small to see from far away: those copies draw as nothing.
        const own = shapes.get(it.part)?.own;
        const i = all.addInstance(ids.get(it.part) ?? 0);
        all.setMatrixAt(i, own ? m.multiplyMatrices(it.at, own) : m.makeScale(0, 0, 0));
        all.setColorAt(i, it.tint ?? new Color('#fff'));
    });
    return all;
}

// prettier-ignore
/** Largest side of each part, metres: decides when it is worth drawing, and in how much detail. */
const SIZES: Record<string, number> = {
    zvezda: 34, mlm: 26, zarya: 14, lab: 10, node: 8, node3: 8, columbus: 7, pmm: 7, jem: 12, truss: 15, spine: 15, joint: 6,
    array: 39, irosa: 21, radiator: 25, rack: 6, cupola: 3, lock: 7, tower: 9, boom: 16, pallet: 5, beam: 5, crate: 2,
    crate2: 2, crate3: 2, halo: 8, ihab: 7, bus: 8, wing: 39, hangar: 7, engine: 6, port: 2, arm: 3.5, ribs: 20, dish: 36,
    bigdish: 91, rover: 6, habitat: 10, probe: 17, telescope: 12, relay: 40, fusebox: 0.5, cabinet: 1, instrument: 0.4,
    camera: 0.6, cart: 1.6, generator: 0.8, compressor: 1.7, pipe: 2, pipebend: 1.3, valve: 0.4, duct: 1.4, ductbend: 0.4,
    vent: 0.6,
};

/** Eight small instrument pictures for the deck's displays. */
function displays() {
    const c = document.createElement('canvas');
    [c.width, c.height] = [1024, 512];
    const g = c.getContext('2d')!;
    g.fillStyle = '#04080a';
    g.fillRect(0, 0, 1024, 512);
    const amber = '#ffb469';
    const pale = '#a9c7cf';
    const dim = '#2b4148';
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 8; k++) {
        g.save();
        g.translate((k % 4) * 256, (k >> 2) * 256);
        g.beginPath();
        g.rect(4, 4, 248, 248);
        g.clip();
        g.strokeStyle = dim;
        g.lineWidth = 1;
        for (let i = 0; i <= 8; i++) {
            g.strokeRect(12, 40 + i * 24, 232, 0.5);
            g.strokeRect(12 + i * 29, 40, 0.5, 192);
        }
        g.fillStyle = pale;
        g.font = '600 15px ui-monospace, Menlo, monospace';
        g.fillText(['ORBITS', 'TIDE', 'DISC LIGHT', 'TRAFFIC', 'HULL', 'RELAY', 'LENS', 'CHART'][k], 14, 28);
        g.lineWidth = 2;
        if (k === 0 || k === 7) {
            for (let i = 1; i < 6; i++) {
                g.strokeStyle = i === 3 ? amber : '#4d6f78';
                g.beginPath();
                g.ellipse(128, 136, i * 20, i * 13, 0.3, 0, 7);
                g.stroke();
                g.fillStyle = i === 3 ? amber : pale;
                g.fillRect(126 + Math.cos(i * 2.2) * i * 20, 134 + Math.sin(i * 2.2) * i * 13, 5, 5);
            }
            g.fillStyle = '#000';
            g.beginPath();
            g.arc(128, 136, 10, 0, 7);
            g.fill();
        } else if (k === 4) {
            for (let i = 0; i < 40; i++) {
                g.fillStyle = rnd() < 0.1 ? amber : rnd() < 0.5 ? '#36545c' : '#5f8691';
                g.fillRect(16 + (i % 8) * 29, 44 + Math.floor(i / 8) * 38, 24, 32);
            }
        } else if (k === 6) {
            for (let i = 0; i < 16; i++) {
                g.strokeStyle = i > 6 && i < 10 ? amber : '#5f8691';
                g.beginPath();
                g.moveTo(12, 50 + i * 11);
                g.quadraticCurveTo(
                    128,
                    50 + i * 11,
                    244,
                    50 + i * 11 + (i < 8 ? 1 : -1) * 260 * Math.exp(-Math.abs(i - 7.5) * 0.45)
                );
                g.stroke();
            }
        } else {
            for (const tone of [pale, amber]) {
                g.strokeStyle = tone;
                g.beginPath();
                let y = 100 + rnd() * 70;
                for (let x = 12; x < 244; x += 4) {
                    y += (rnd() - 0.5) * 22 + (136 - y) * 0.06;
                    g.lineTo(x, y);
                }
                g.stroke();
            }
        }
        g.restore();
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

/** Same colour wheel for the picture wall and the lamps that follow it. */
const hueColor = (deg: number, out: Color) =>
    out.setHSL((((deg % 360) + 360) % 360) / 360, 0.45, 0.55, SRGBColorSpace);

const FLAT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Lays a texture on a shape made of boxes in real metres, each face seen from straight ahead. */
function metres(g: BufferGeometry) {
    const { position: p, normal: n, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
        const [x, y] = [Math.abs(n.getX(i)), Math.abs(n.getY(i))];
        if (x > 0.7) uv.setXY(i, p.getZ(i), p.getY(i));
        else uv.setXY(i, p.getX(i), y > 0.7 ? p.getZ(i) : p.getY(i));
    }
}

export async function createSites(tier: Tier, load: LoadTexture, model: LoadModel) {
    const group = new Group();
    const shadows = tier !== 'low';
    const fine = tier === 'high' ? '' : '_2k';
    const small = tier === 'high' ? '' : '_small';
    const skin = new MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 1 });
    const surface = async (name: string, metres: number, more: object) => {
        const maps = await Promise.all([
            load(`${name}_col.webp`, { color: true, tile: true }),
            load(`${name}_nor.webp`, { tile: true }),
            load(`${name}_arm.webp`, { tile: true }),
        ]);
        maps.forEach((t) => t.repeat.setScalar(1 / metres));
        return new MeshStandardMaterial({
            map: maps[0],
            normalMap: maps[1],
            roughnessMap: maps[2],
            roughness: 1,
            ...more,
        });
    };
    const [far, deck, color, normal, arm, light, open, sky, plate, tread, paint, brushed] = await Promise.all(
        [
            model('parts_far.glb'),
            model('hub.glb'),
            load('parts_color_2k.webp', { color: true, flip: false }),
            load('parts_normal_2k.webp', { flip: false }),
            load('parts_arm_2k.webp', { flip: false }),
            load(`hub_light${small}.webp`, { color: true, flip: false, channel: 1 }),
            load(`hub_sky${small}.webp`, { flip: false, channel: 1 }),
            load('heavens_2k.webp', {}),
            surface('deckplate', 1.6, { metalness: 0.3, color: '#8f9396' }),
            surface('tread', 1.4, { metalness: 0.35, color: '#9b9c9e' }),
            surface('paint', 2, { metalness: 0.05, color: '#8d8f8e' }),
            surface('brushed', 1.2, { metalness: 0.95, color: '#a9aaac' }),
        ]
    );
    Object.assign(skin, { map: color, normalMap: normal, roughnessMap: arm, metalnessMap: arm });

    // --- Parts -------------------------------------------------------------------------------------------------------
    const frames = places.map((p) => {
        const g = new Group();
        g.position.set(...(p.at as [number, number, number]));
        // The hub and the archive face the hole; every other place faces its visitor.
        if (p.zone !== 'hub' && p.zone !== 'archive')
            g.rotation.y = Math.atan2(p.eye[0] - p.at[0], p.eye[2] - p.at[2]);
        g.updateMatrixWorld(true);
        group.add(g);
        return g;
    });
    const at = (id: string) => frames[places.findIndex((p) => p.id === id)];
    const list: Instance[] = [];
    const lamps: { at: Matrix4; color: Color; blink: number }[] = [];
    const [v, q, s, m4] = [new Vector3(), new Quaternion(), new Vector3(), new Matrix4()];
    const spin = new Group();
    places.forEach((p, place) => {
        const world = frames[place].matrixWorld;
        PLANS[p.id]?.(
            (part, x, y, z, { rx = 0, ry = 0, rz = 0, s: k = 1, tint } = {}) => {
                spin.position.set(x, y, z);
                spin.rotation.set(rx, ry, rz, 'YXZ');
                spin.scale.setScalar(k);
                spin.updateMatrix();
                const m = new Matrix4().multiplyMatrices(world, spin.matrix);
                list.push({
                    part,
                    at: m,
                    centre: new Vector3().setFromMatrixPosition(m),
                    size: (SIZES[part] ?? 5) * k,
                    place,
                    tint: tint ? new Color(tint) : undefined,
                });
            },
            (x, y, z, size, tone = '#ffd2a0', blink = false) => {
                const d = Array.isArray(size) ? size : [size, size, size];
                m4.compose(v.set(x, y, z), q.identity(), s.set(d[0], d[1], d[2]));
                lamps.push({
                    at: new Matrix4().multiplyMatrices(world, m4),
                    color: new Color(tone),
                    blink: blink ? 1 + ((lamps.length * 0.37) % 1) : 0,
                });
            }
        );
    });
    const sets = [batch(far.scene, list, skin, shadows)];
    group.add(sets[0]);
    /** Full detail arrives after the world is already up. */
    const detail =
        tier === 'low'
            ? null
            : async () => {
                  const full = await model('parts.glb');
                  if (!fine) {
                      // One at a time: each upload costs a frame, and three in a row are felt.
                      const maps = [
                          await load('parts_color.webp', { color: true, flip: false }),
                          await load('parts_normal.webp', { flip: false }),
                          await load('parts_arm.webp', { flip: false }),
                      ];
                      Object.assign(skin, {
                          map: maps[0],
                          normalMap: maps[1],
                          roughnessMap: maps[2],
                          metalnessMap: maps[2],
                      });
                      [color, normal, arm].forEach((t) => t.dispose());
                  }
                  const near = batch(full.scene, list, skin, shadows);
                  furnish(full.scene);
                  sets.push(near);
                  group.add(near);
              };

    const bulbs = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), lamps.length);
    lamps.forEach((l, i) => {
        bulbs.setMatrixAt(i, l.at);
        bulbs.setColorAt(i, l.color);
    });
    bulbs.frustumCulled = false;
    group.add(bulbs);

    // --- The observation deck ----------------------------------------------------------------------------------------
    const hub = at('profile');
    const baked = (m: MeshStandardMaterial, o: object = {}) => {
        const c = m.clone();
        Object.assign(c, {
            lightMap: light,
            lightMapIntensity: LIGHT_SCALE * Math.PI * LAMP_GAIN,
            aoMap: open,
            aoMapIntensity: 1,
            ...o,
        });
        return c;
    };
    const bright = (color: string, power: number) =>
        new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    const screens = displays();
    const finish: Record<string, MeshStandardMaterial | MeshBasicMaterial> = {
        paint: baked(paint),
        hull: baked(paint, { color: new Color('#a5a39c'), roughness: 1 }),
        dark: baked(plate, { color: new Color('#4a4d50') }),
        deck: baked(plate, { color: new Color('#8a8e92') }),
        tread: baked(tread),
        steel: baked(brushed),
        accent: baked(paint, { color: new Color('#a8552a') }),
        glow: bright('#ffd0a0', 2.2),
        cool: bright('#a8d4ff', 1.6),
        screen: new MeshBasicMaterial({ map: screens, color: new Color('#fff').multiplyScalar(1.5) }),
        glass: new MeshStandardMaterial({
            color: '#000',
            metalness: 0,
            roughness: 0.04,
            transparent: true,
            opacity: 0.06,
            depthWrite: false,
        }),
    };
    deck.scene.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        const name = (m.material as MeshStandardMaterial).name;
        m.material = finish[name];
        m.castShadow = shadows && !['glow', 'cool', 'screen', 'glass'].includes(name);
        m.receiveShadow = shadows;
    });
    hub.add(deck.scene);

    // --- The chart on the table: this universe, small ----------------------------------------------------------------
    const chart = new Group();
    chart.position.set(0, -1.15, -5);
    const K = 1 / 1500;
    const spots = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshBasicMaterial(), places.length + 1);
    spots.frustumCulled = false;
    const rays: number[] = [];
    places.forEach((p) => {
        const [x, y, z] = p.at.map((c) => c * K);
        rays.push(x, y, z, x, -1.05, z);
    });
    const stems = new LineSegments(
        new BufferGeometry().setAttribute('position', new Float32BufferAttribute(rays, 3)),
        new LineBasicMaterial({
            color: '#ffb87a',
            transparent: true,
            opacity: 0.22,
            blending: AdditiveBlending,
            depthWrite: false,
        })
    );
    const whirl = new Mesh(
        new CircleGeometry(2.05, 64),
        new ShaderMaterial({
            uniforms: { t: { value: 0 } },
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
            blending: AdditiveBlending,
            vertexShader: FLAT,
            // Rings at every 500 m, the bright disc, and a slow sweep.
            fragmentShader: /* glsl */ `uniform float t; varying vec2 vUv;
void main() {
    vec2 p = (vUv - 0.5) * 2.0 * 2.05 * 1500.0;
    float r = length(p), a = atan(p.y, p.x);
    float ring = smoothstep(14.0, 0.0, abs(mod(r + 250.0, 500.0) - 250.0)) * 0.3 * step(1200.0, r);
    float swirl = 0.6 + 0.4 * sin(a * 3.0 - r * 0.016 - t * 0.9) * sin(r * 0.05);
    float disc = smoothstep(270.0, 340.0, r) * smoothstep(1150.0, 330.0, r) * swirl;
    float sweep = pow(fract((a - t * 0.25) / 6.2832), 14.0) * 0.18 * step(1150.0, r);
    vec3 c = vec3(1.0, 0.56, 0.24) * disc * 1.5 + vec3(0.62, 0.78, 0.9) * (ring + sweep);
    gl_FragColor = vec4(c * smoothstep(3075.0, 2900.0, r), 1.0);
}`,
        })
    );
    whirl.rotation.x = -Math.PI / 2;
    const pit = new Mesh(new SphereGeometry(rs * 2.2 * K, 24, 16), new MeshBasicMaterial({ color: '#000' }));
    const beam = new Mesh(
        new CylinderGeometry(2.05, 1.8, 1.05, 48, 1, true),
        new ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
            blending: AdditiveBlending,
            vertexShader: FLAT,
            fragmentShader: `varying vec2 vUv; void main() { gl_FragColor = vec4(vec3(0.55, 0.75, 0.9) * 0.05 * pow(1.0 - vUv.y, 2.0), 1.0); }`,
        })
    );
    beam.position.y = -0.55;
    chart.add(spots, stems, whirl, pit, beam);
    hub.add(chart);

    // --- Machines ----------------------------------------------------------------------------------------------------
    const metal = new MeshStandardMaterial({ color: '#8b8d8f', metalness: 0.9, roughness: 0.42 });
    const dark = new MeshStandardMaterial({ color: '#1b1d20', metalness: 0.6, roughness: 0.5 });
    const cast = <T extends Mesh>(m: T) => ((m.castShadow = m.receiveShadow = shadows), m);
    const add = (id: string, geometry: BufferGeometry, material: Mesh['material'], x = 0, y = 0, z = 0) => {
        const m = cast(new Mesh(geometry, material));
        m.position.set(x, y, z);
        at(id).add(m);
        return m;
    };

    // Cashfree: each gate is two leaves; the rule in force decides which one is shut.
    // Darker than the frame: the disc shines straight on the shut leaves.
    const slate = paint.clone();
    slate.color.set('#5b6064');
    const shutter = mergeGeometries([
        ...[0, 1, 2, 3].map((b) => new BoxGeometry(0.35, 1.7, 17.2).translate(0, 1.05 + b * 2.15, 0)),
        ...[-8.2, -2.8, 2.8, 8.2].map((z) => new BoxGeometry(0.6, 8.3, 0.4).translate(0, 4.2, z)),
    ]);
    const edging = mergeGeometries(
        [0, 1, 2, 3].map((b) => new BoxGeometry(0.42, 0.14, 16.4).translate(0, 0.08 + b * 2.15, 0))
    );
    // The leaves run between two channels as tall as the gate and its open leaves.
    const rails = mergeGeometries(
        [-26, 0, 26].flatMap((x) =>
            [-8.85, 8.85].map((z) => new BoxGeometry(0.8, 36.4, 0.4).translate(x + 1.6, 0, z))
        )
    );
    [shutter, rails].forEach(metres);
    add('job-cashfree-payments', rails, slate);
    const leaves = [-26, 0, 26].map((x, i) => {
        const shut = bright('#ff6a3c', 1);
        const halves = [-1, 1].map((k) => {
            const leaf = new Group();
            const slats = cast(new Mesh(shutter, slate));
            const edges = new Mesh(edging, shut);
            slats.scale.y = edges.scale.y = k;
            leaf.add(slats, edges);
            leaf.position.x = x + 1.75;
            at('job-cashfree-payments').add(leaf);
            return leaf;
        });
        return { halves, shut, open: i === 0 ? 0 : 1, k: i };
    });
    at('job-cashfree-payments').rotation.y += 0.75;
    at('job-cashfree-payments').updateMatrixWorld(true);

    /** Small craft that fly set paths: [place, speed, path from 0 to 1 → position and heading]. */
    type Path = (u: number, out: Vector3) => void;
    const traffic: { place: string; n: number; speed: number; path: Path; size: number }[] = [
        {
            place: 'job-cashfree-payments',
            n: 9,
            speed: 0.05,
            size: 1,
            // Whatever the closed gate would refuse is turned away before it.
            path(u, out) {
                const x = -75 + u * 150;
                const gate = leaves.findIndex((l) => l.open < 0.5);
                const from = -26 + (gate < 0 ? 9 : gate) * 26 - 16;
                const d = Math.max(0, x - from);
                out.set(x - d * 0.35, -d * d * 0.02, d * 0.9);
            },
        },
        {
            place: 'job-moresand-technologies',
            n: 5,
            speed: 0.07,
            size: 0.7,
            path: (u, out) => out.set(-18 + u * 18, 3, -2),
        },
        {
            place: 'job-tata-1mg',
            n: 14,
            speed: 0.03,
            size: 0.8,
            path(u, out) {
                const x = -44 + u * 88;
                out.set(x, 4 + 7 * Math.sin(u * 21) * Math.sin(u * Math.PI), 6 + 3 * Math.cos(u * 13));
            },
        },
        {
            place: 'job-amby-tech',
            n: 4,
            speed: 0.035,
            size: 0.8,
            path: (u, out) => out.set(46 - u * 70, 9 * Math.sin(u * 9), 10 + 5 * Math.cos(u * 7)),
        },
        {
            place: 'job-o9-solutions',
            n: 5,
            speed: 0.04,
            size: 0.8,
            path: (u, out) =>
                out.set(Math.cos(u * 6.283) * 34, 6 * Math.sin(u * 12.566), Math.sin(u * 6.283) * 20 - 8),
        },
        {
            place: 'profile',
            n: 7,
            speed: 0.016,
            size: 1.1,
            path: (u, out) =>
                out.set(
                    Math.cos(u * 6.283) * 95,
                    26 * Math.sin(u * 6.283 + 1),
                    Math.sin(u * 6.283) * 62 + 10
                ),
        },
        {
            place: 'contact',
            n: 3,
            speed: 0.03,
            size: 1,
            path: (u, out) => out.set(-50 + u * 100, -8 + 6 * Math.sin(u * 5), 14),
        },
    ];
    const fleet = traffic.reduce((n, t) => n + t.n, 0);
    // A tug: cab, cargo boxes, two small panels, an engine bell.
    const tug = mergeGeometries([
        new BoxGeometry(0.9, 0.8, 0.8).translate(0, 0.05, 1.15),
        new BoxGeometry(0.6, 0.34, 0.3).translate(0, 0.12, 1.65),
        new BoxGeometry(1.15, 1.05, 0.78).translate(0, 0, 0.25),
        new BoxGeometry(1.15, 1.05, 0.78).translate(0, 0, -0.6),
        new BoxGeometry(0.24, 0.24, 2.6).translate(0, -0.6, 0.1),
        new BoxGeometry(3.4, 0.05, 0.6).translate(0, 0.62, 0.3),
        new CylinderGeometry(0.22, 0.42, 0.5, 12).rotateX(Math.PI / 2).translate(0, 0, -1.25),
    ]);
    const pods = new InstancedMesh(tug, metal, fleet);
    const flames = new InstancedMesh(new SphereGeometry(0.34, 8, 6), bright('#ffb27a', 3.4), fleet);
    pods.frustumCulled = flames.frustumCulled = false;
    pods.castShadow = shadows;
    group.add(pods, flames);

    // Eidos: the line parts in the middle when it is cut.
    const line = [-1, 1].map((k) => {
        const half = new Group();
        for (let i = 0; i < 2; i++) {
            const rail = cast(new Mesh(new BoxGeometry(13.4, 0.35, 0.35), metal));
            rail.position.set(k * 6.9, -1.6, i ? 1.3 : -1.3);
            half.add(rail);
        }
        for (let i = 0; i < 7; i++) {
            const tie = cast(new Mesh(new BoxGeometry(0.3, 0.3, 3.2), dark));
            tie.position.set(k * (0.8 + i * 2), -1.8, 0);
            half.add(tie);
        }
        const ring = cast(new Mesh(new CylinderGeometry(2.5, 2.5, 0.5, 24, 1, true), metal));
        ring.rotation.z = Math.PI / 2;
        ring.position.x = k * 0.5;
        const lit = new Mesh(new BoxGeometry(12.6, 0.09, 0.09), bright('#ffcf9a', 1.6));
        lit.position.set(k * 6.9, -1.38, 1.3);
        half.add(ring, lit);
        at('project-eidos').add(half);
        return half;
    });
    const parcels = new InstancedMesh(new BufferGeometry(), skin, PARCEL_N);
    const crate = new Matrix4();
    parcels.castShadow = shadows;
    parcels.frustumCulled = false;
    at('project-eidos').add(parcels);
    const PARCEL = ['#808080', '#ffb45e', '#ffffff', '#8fb4c4'].map((c) => new Color(c));

    /** A loose copy of a library part, for the few that move. */
    const loose: { part: string; mesh: Mesh }[] = [];
    const piece = (part: string) => {
        const mesh = cast(new Mesh(new BufferGeometry(), skin));
        mesh.matrixAutoUpdate = false;
        loose.push({ part, mesh });
        return mesh;
    };
    const furnish = (scene: Object3D) => {
        const shapes = parts(scene);
        for (const { part, mesh } of loose) {
            const s = shapes.get(part)!;
            mesh.geometry = s.geometry;
            mesh.matrix.copy(s.own);
            mesh.matrixWorldNeedsUpdate = true;
        }
        parcels.geometry = shapes.get('crate')!.geometry;
        crate.copy(shapes.get('crate')!.own);
    };

    // MCP UI: one module for every published version, and a light on the live one.
    const versions = Array.from({ length: 6 }, (_, i) => {
        const g = new Group();
        const body = new Group();
        body.rotation.x = Math.PI / 2;
        body.scale.setScalar(0.78);
        body.add(piece(i % 2 ? 'jem' : 'columbus'));
        if (i % 2) body.scale.setScalar(0.66);
        // Both kinds stand on their port.
        body.position.y = i % 2 ? 0.3 : -1;
        g.add(body);
        for (let k = 0; k <= i; k++) {
            const mark = new Mesh(new BoxGeometry(0.2, 0.7, 0.1), bright('#ffd2a0', 1.8));
            mark.position.set((k - i / 2) * 0.4, -1.6, 1.85);
            g.add(mark);
        }
        g.position.set(-15 + i * 6, 6, -3);
        at('project-mcp-ui').add(g);
        return g;
    });
    const live = add(
        'project-mcp-ui',
        new CylinderGeometry(2.1, 2.1, 0.22, 40),
        bright('#ffab5e', 2),
        0,
        2.6,
        -3
    );
    live.castShadow = false;
    // The press: a plate on a ram and two guide rods, hung from a trolley on the gantry.
    const ram = mergeGeometries([
        new CylinderGeometry(1.9, 1.9, 0.4, 32),
        new CylinderGeometry(0.9, 1.3, 0.6, 24).translate(0, 0.5, 0),
        new CylinderGeometry(0.34, 0.34, 6, 16).translate(0, 3.4, 0),
        ...[-1.2, 1.2].map((x) => new CylinderGeometry(0.12, 0.12, 6, 8).translate(x, 3, 0)),
    ]);
    const press = add('project-mcp-ui', ram, metal, 0, 15, -3);
    const trolley = new Group();
    trolley.scale.setScalar(0.62);
    trolley.add(piece('joint'));
    at('project-mcp-ui').add(trolley);

    // Spatial: nine frames; one that runs long breaks the budget line.
    const ok = new Color('#9fc4cf');
    const long = new Color('#ff6a3c');
    const stack = mergeGeometries([
        ...Array.from({ length: 14 }, (_, k) =>
            new BoxGeometry(2.6, 0.24, 2.6).translate(0, 0.22 + k * 0.428, 0)
        ),
        ...[-1, 1].flatMap((x) =>
            [-1, 1].map((z) => new BoxGeometry(0.16, 6, 0.16).translate(x * 1.05, 3, z * 1.05))
        ),
    ]);
    const heart = new BoxGeometry(1.7, 5.9, 1.7).translate(0, 3, 0);
    const bars = Array.from({ length: 9 }, (_, i) => {
        const m = add('project-spatial', stack, metal, -20 + i * 5, -2.9, 0);
        const inner = new Mesh(heart, new MeshBasicMaterial());
        m.add(inner);
        return { m, glow: inner.material };
    });
    const budget = add('project-spatial', new BoxGeometry(45, 0.1, 0.1), bright('#ffd2a0', 1.4), 0, 3.6, 1.7);
    budget.castShadow = false;
    // Two rails on outriggers carry the scanner, and posts at their ends hold the budget line.
    const track = mergeGeometries([
        ...[-2.3, 2.3].map((z) => new BoxGeometry(47, 0.25, 0.25).translate(0, -6.7, z)),
        ...Array.from({ length: 10 }, (_, i) =>
            new BoxGeometry(0.3, 0.25, 4.8).translate(-22.5 + i * 5, -6.92, 0)
        ),
        ...[-22.6, 22.6].map((x) => new BoxGeometry(0.16, 10.5, 0.16).translate(x, -1.65, 1.7)),
    ]);
    add('project-spatial', track, metal);
    // An open hoop that passes over the frames.
    const hoop = mergeGeometries([
        ...[-2.3, 2.3].flatMap((z) => [
            new BoxGeometry(0.2, 18.6, 0.2).translate(-0.5, 2.9, z),
            new BoxGeometry(0.2, 18.6, 0.2).translate(0.5, 2.9, z),
            new BoxGeometry(1.8, 0.5, 0.6).translate(0, -6.35, z),
            ...Array.from({ length: 9 }, (_, i) =>
                new BoxGeometry(1, 0.1, 0.1).translate(0, -4.2 + i * 2, z)
            ),
        ]),
        ...[-0.5, 0.5].map((x) => new BoxGeometry(0.2, 0.2, 4.8).translate(x, 12.2, 0)),
        new BoxGeometry(1.2, 0.5, 1.2).translate(0, 12.2, 0),
    ]);
    const scanner = add('project-spatial', hoop, metal);
    const scan = add(
        'project-spatial',
        new BoxGeometry(0.1, 17.6, 0.1),
        bright('#bfe6ff', 1.8),
        0,
        3.2,
        2.45
    );
    scan.castShadow = false;

    // Sidecar: nothing, a coarse preview, then the full picture.
    const picture = new ShaderMaterial({
        uniforms: { photo: { value: sky }, mode: { value: 2 } },
        vertexShader: FLAT,
        fragmentShader: /* glsl */ `uniform sampler2D photo; uniform float mode; varying vec2 vUv;
void main() {
    vec2 uv = vUv;
    if (mode < 1.5) uv = (floor(uv * vec2(20.0, 14.0)) + 0.5) / vec2(20.0, 14.0);
    vec3 c = textureLod(photo, vec2(0.42, 0.36) + uv * vec2(0.29, 0.5), mode < 1.5 ? 4.0 : 0.0).rgb;
    c *= c; // the sky is stored as a square root
    float edge = step(0.006, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
    gl_FragColor = vec4(mode < 0.5 ? vec3(0.006, 0.009, 0.011) : c * 5.5 * edge, 1.0);
}`,
    });
    add('project-sidecar', new PlaneGeometry(17, 15.4), picture, 2, 0, -1).castShadow = false;
    add('project-sidecar', new BoxGeometry(17.6, 16, 0.8), dark, 2, 0, -1.5);

    // Video Light Sync
    const wall = new ShaderMaterial({
        uniforms: { photo: { value: sky }, tint: { value: new Color() }, t: { value: 0 } },
        vertexShader: FLAT,
        fragmentShader: /* glsl */ `uniform sampler2D photo; uniform vec3 tint; uniform float t; varying vec2 vUv;
void main() {
    // A slow pan over the sky, graded to the hue the lamps follow.
    vec3 c = texture2D(photo, vec2(0.5 + 0.03 * sin(t * 0.05), 0.4) + vUv * vec2(0.2, 0.23)).rgb;
    c *= c; // the sky is stored as a square root
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    c = (mix(c, vec3(l), 0.75) * mix(vec3(0.4), tint, 0.6) * 14.0 + tint * 0.02);
    // LED cells, gone before they get too small for the screen to draw.
    vec2 at = vUv * vec2(160.0, 92.0), cell = abs(fract(at) - 0.5), w = fwidth(at);
    float grid = smoothstep(0.5, 0.36, max(cell.x, cell.y));
    gl_FragColor = vec4(c * mix(grid, 0.8, smoothstep(0.15, 0.45, max(w.x, w.y))), 1.0);
}`,
    });
    add('project-video-light-sync', new PlaneGeometry(25, 14.4), wall, 0, 0.4, -1).castShadow = false;
    add('project-video-light-sync', new BoxGeometry(25.8, 15.2, 0.8), dark, 0, 0.4, -1.5);
    const follow = new MeshBasicMaterial();
    for (const k of [-1, 1]) {
        add(
            'project-video-light-sync',
            new CylinderGeometry(0.34, 0.34, 15, 12),
            follow,
            k * 19.5,
            0,
            -1.4
        ).castShadow = false;
        add(
            'project-video-light-sync',
            new CylinderGeometry(0.16, 0.16, 11, 12).rotateZ(Math.PI / 2),
            follow,
            k * 7,
            -8.4,
            -1.6
        ).castShadow = false;
    }

    // Skill cores: a stack of memory plates in a cage. Opening one turns the plates out like pages.
    const PLATES = 16;
    const cores = places.filter((p) => p.zone === 'archive');
    const slabs = new InstancedMesh(
        new BoxGeometry(3.4, 0.2, 2.2),
        new MeshStandardMaterial({ color: '#4d5357', metalness: 0.8, roughness: 0.35 }),
        PLATES * cores.length
    );
    const edges = new InstancedMesh(
        new BoxGeometry(3.1, 0.07, 0.05),
        new MeshBasicMaterial(),
        PLATES * cores.length
    );
    slabs.castShadow = slabs.receiveShadow = shadows;
    slabs.frustumCulled = edges.frustumCulled = false;
    group.add(slabs, edges);
    for (const c of cores) {
        for (const y of [-4.1, 4.1]) {
            add(c.id, new CylinderGeometry(2.3, 2.6, 0.9, 24), metal, 0, y, 0);
            add(c.id, new CylinderGeometry(2.05, 2.05, 0.5, 24), dark, 0, y * 1.16, 0);
        }
        for (let i = 0; i < 4; i++) {
            const a = Math.PI / 4 + (i * Math.PI) / 2;
            add(
                c.id,
                new CylinderGeometry(0.09, 0.09, 7.6, 8),
                metal,
                Math.sin(a) * 2.15,
                0,
                Math.cos(a) * 2.15
            );
        }
        add(c.id, new CylinderGeometry(0.28, 0.28, 7.6, 12), bright('#ffb878', 1.5)).castShadow = false;
    }

    // Contact: rings of signal leave the dish.
    const pulse = Array.from({ length: 4 }, () => {
        const m = new Mesh(
            new RingGeometry(0.985, 1, 96),
            new MeshBasicMaterial({
                transparent: true,
                blending: AdditiveBlending,
                depthWrite: false,
                side: DoubleSide,
            })
        );
        const holder = new Group();
        holder.position.set(0, 8, -6);
        holder.rotation.set(0.75 - Math.PI / 2, 0.5, 0, 'YXZ');
        holder.add(m);
        at('contact').add(holder);
        return m;
    });

    furnish(far.scene);

    // Two lamps that can throw light: they stand at whichever place you are near.
    const work = [new PointLight('#ffd9b0', 0, 170, 2), new PointLight('#cfe2ff', 0, 170, 2)];
    group.add(...work);

    const [a, b, tone] = [new Vector3(), new Vector3(), new Color()];
    const up = new Vector3(0, 1, 0);
    const turned = new Quaternion();
    const seen: Uint8Array = new Uint8Array(list.length).fill(255);
    const matrix = new Matrix4();
    let gap = 0;

    return {
        group,
        detail,
        /** Whether a point is inside the observation deck. */
        indoors: (p: Vector3) => {
            v.copy(p).sub(hub.position);
            return Math.abs(v.x) < 17 && Math.abs(v.y) < 7 && v.z > -13 && v.z < 14;
        },
        /** Moves every part to match one simulation frame. */
        update(f: Float32Array, eye: Vector3) {
            const t = f[F.clock];
            const away = places.map((p) => v.set(p.at[0], p.at[1], p.at[2]).distanceTo(eye));
            frames.forEach((g, i) => (g.visible = away[i] < GONE));

            // Pick the detail of every part: 0 hidden, 1 light, 2 full.
            list.forEach((it, i) => {
                const d = it.centre.distanceTo(eye) / it.size;
                const want =
                    away[it.place] > GONE || d > 420
                        ? 0
                        : (d < NEAR || d * it.size < CLOSE) && sets[1]
                          ? 2
                          : 1;
                if (seen[i] === want + sets.length * 4) return;
                seen[i] = want + sets.length * 4;
                sets[0].setVisibleAt(i, want === 1);
                sets[1]?.setVisibleAt(i, want === 2);
            });
            lamps.forEach((l, i) => {
                const on = l.blink
                    ? Math.max(0.02, Math.max(0, Math.sin(t * 2.1 + l.blink * 9)) ** 30 * 9)
                    : 2.4;
                bulbs.setColorAt(i, tone.copy(l.color).multiplyScalar(on));
            });
            bulbs.instanceColor!.needsUpdate = true;

            // Chart
            chart.visible = away[0] < 160;
            if (chart.visible) {
                (whirl.material as ShaderMaterial).uniforms.t.value = t;
                const known = f[F.found];
                places.forEach((p, i) => {
                    const hot = i === f[F.target] || i === f[F.active];
                    const got = (known / 2 ** i) % 2 >= 1;
                    m4.compose(
                        v.set(p.at[0], p.at[1], p.at[2]).multiplyScalar(K),
                        q.identity(),
                        s.setScalar(hot ? 0.05 : got ? 0.034 : 0.022)
                    );
                    spots.setMatrixAt(i, m4);
                    spots.setColorAt(
                        i,
                        tone.set(got ? '#ffb469' : '#9fc4d4').multiplyScalar(hot ? 5 : got ? 2.6 : 1.1)
                    );
                });
                m4.compose(
                    v.copy(eye).multiplyScalar(K),
                    q.identity(),
                    s.setScalar(0.03 + 0.012 * Math.sin(t * 4))
                );
                spots.setMatrixAt(places.length, m4);
                spots.setColorAt(places.length, tone.set('#fff').multiplyScalar(4));
                spots.instanceMatrix.needsUpdate = spots.instanceColor!.needsUpdate = true;
            }

            // Cashfree
            for (const l of leaves) {
                l.open += ((l.k === f[F.rule] ? 0 : 1) - l.open) * 0.06;
                l.halves.forEach((h, i) => (h.position.y = (i ? 1 : -1) * l.open * 9.4));
                l.shut.color.set('#ff6a3c').multiplyScalar(0.12 + 3 * (1 - l.open));
            }

            // Traffic
            let k = 0;
            for (const r of traffic) {
                const g = at(r.place);
                for (let i = 0; i < r.n; i++, k++) {
                    const u = (t * r.speed + i / r.n) % 1;
                    r.path(u, a);
                    r.path(Math.min(1, u + 0.004), b);
                    const size = g.visible ? r.size * Math.min(1, u * 14, (1 - u) * 14) + 1e-4 : 1e-4;
                    b.sub(a);
                    if (b.lengthSq() < 1e-9) b.set(1, 0, 0);
                    turned.setFromUnitVectors(v.set(0, 0, 1), b.normalize());
                    m4.compose(a, turned, s.setScalar(size));
                    pods.setMatrixAt(k, matrix.multiplyMatrices(g.matrixWorld, m4));
                    m4.compose(a.addScaledVector(b, -1.5 * size), turned, s.setScalar(size));
                    flames.setMatrixAt(k, matrix.multiplyMatrices(g.matrixWorld, m4));
                }
            }
            pods.instanceMatrix.needsUpdate = flames.instanceMatrix.needsUpdate = true;

            // Eidos
            gap += (f[F.cut] - gap) * 0.14;
            line.forEach((h, i) => {
                h.position.x = (i ? 1 : -1) * gap * 2.2;
                h.rotation.z = (i ? -1 : 1) * gap * 0.05;
            });
            for (let i = 0; i < PARCEL_N; i++) {
                const n = PARCELS + i * 3;
                const state = f[n + 2];
                const edge = state ? Math.min(1, Math.max(0.001, (2.85 - Math.abs(f[n])) * 4)) : 0.001;
                m4.compose(v.set(f[n] * 4.7, f[n + 1] * 0.9 - 0.5, 0), q.identity(), s.setScalar(edge));
                parcels.setMatrixAt(i, m4.multiply(crate));
                parcels.setColorAt(i, PARCEL[state]);
            }
            parcels.instanceMatrix.needsUpdate = true;
            if (parcels.instanceColor) parcels.instanceColor.needsUpdate = true;

            // MCP UI
            versions.forEach((g, i) => {
                const y = i < f[F.versions] ? 6 : 17;
                g.position.y += (y - g.position.y) * 0.1;
                g.visible = g.position.y < 16.5;
            });
            live.position.x = -15 + f[F.live] * 6;
            press.position.set(-15 + (f[F.versions] - 1) * 6, 15 - 4 * Math.sin(Math.PI * f[F.press]), -3);
            trolley.position.set(press.position.x, 16.6, -3);

            // Spatial
            scanner.position.x = scan.position.x = (f[F.scan] - 0.5) * 45;
            bars.forEach(({ m, glow }, i) => {
                m.scale.y = f[FRAME_BARS + i];
                const over = f[FRAME_BARS + i] > 1.3;
                glow.color.copy(over ? long : ok).multiplyScalar(over ? 1 + 2.5 * f[F.warning] : 0.7);
            });

            picture.uniforms.mode.value = f[F.picture];
            wall.uniforms.t.value = t;
            hueColor(f[F.screenHue], wall.uniforms.tint.value as Color);
            hueColor(f[F.lampHue], follow.color);

            // Cores
            cores.forEach((c, n) => {
                const open = f[DRAWERS + n];
                for (let i = 0; i < PLATES; i++) {
                    const y = (i - (PLATES - 1) / 2) * 0.46;
                    const angle =
                        open * Math.sin(i * 0.52 + t * 0.12) * 1.15 + 0.03 * Math.sin(t * 0.7 + i + n);
                    turned.setFromAxisAngle(up, angle);
                    v.set(c.at[0], c.at[1] + y, c.at[2]);
                    a.set(0, 0, open * 0.5)
                        .applyQuaternion(turned)
                        .add(v);
                    slabs.setMatrixAt(n * PLATES + i, m4.compose(a, turned, s.setScalar(1)));
                    b.set(0, 0, 1.12).applyQuaternion(turned).add(a);
                    edges.setMatrixAt(n * PLATES + i, m4.compose(b, turned, s));
                    const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 - i * 0.7 + n * 2);
                    edges.setColorAt(
                        n * PLATES + i,
                        tone.set('#ffb878').multiplyScalar(0.25 + open * 1.6 + pulse * 0.7)
                    );
                }
            });
            slabs.instanceMatrix.needsUpdate = edges.instanceMatrix.needsUpdate = true;
            edges.instanceColor!.needsUpdate = true;

            pulse.forEach((m, i) => {
                const u = (t * 0.22 + i / 4) % 1;
                m.position.z = 26 + u * 36;
                m.scale.setScalar(5 + u * 9);
                (m.material as MeshBasicMaterial).color
                    .set('#ffb27a')
                    .multiplyScalar((0.006 + 0.6 * f[F.signal]) * (1 - u) * Math.min(1, u * 6));
            });

            // Work lights
            let near = 0;
            for (let i = 1; i < places.length; i++) if (away[i] < away[near]) near = i;
            const p = places[near];
            const strength = near === 0 ? 0 : Math.max(0, 1 - away[near] / 260);
            const across = v.set(p.eye[0] - p.at[0], 0, p.eye[2] - p.at[2]).normalize();
            const reach = p.zone === 'archive' ? 7 : 26;
            const [l0, l1] = work;
            l0.position.set(
                p.at[0] + across.x * reach - across.z * reach,
                p.at[1] + reach * 0.8,
                p.at[2] + across.z * reach + across.x * reach
            );
            l1.position.set(
                p.at[0] + across.x * reach + across.z * reach,
                p.at[1] - reach * 0.7,
                p.at[2] + across.z * reach - across.x * reach
            );
            l0.intensity = strength * reach * reach * 4;
            l1.intensity = strength * reach * reach * 0.9;
            if (p.id === 'project-video-light-sync') {
                l0.color.copy(follow.color);
                l1.color.copy(follow.color);
            } else {
                l0.color.set('#ffd9b0');
                l1.color.set('#cfe2ff');
            }
            follow.color.multiplyScalar(2.6);
        },
    };
}
