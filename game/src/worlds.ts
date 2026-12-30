/** Planets, moons, drifting rock and the dust that shows how fast you are moving. */
import {
    AdditiveBlending,
    BackSide,
    BufferAttribute,
    BufferGeometry,
    type Camera,
    Color,
    DynamicDrawUsage,
    Frustum,
    Group,
    IcosahedronGeometry,
    InstancedBufferAttribute,
    InstancedMesh,
    LineSegments,
    MathUtils,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    Quaternion,
    ShaderMaterial,
    Sphere,
    SphereGeometry,
    Vector3,
    type Texture,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { worlds, type Sim } from './sim';
import { breathe, type LoadTexture, Tier } from './textures';

/** The young stars in the nebula: the cool light opposite the disc's warm one. */
export const CLUSTER = new Vector3(0.86, 0.16, 0.3).normalize();

type Look = {
    dark: string;
    mid: string;
    pale: string;
    air: string;
    thick: number;
    relief: number;
    /** Thin cloud that drifts over the ground, 0 to 1. */
    haze: number;
    tilt: [number, number, number];
};
/** Real maps give the shapes; the colours are ours, so no world here is one you have seen. */
const LOOKS: Record<string, Look> = {
    giant: {
        dark: '#2c3a47',
        mid: '#857a78',
        pale: '#dccfb9',
        air: '#e8c7a0',
        thick: 0.2,
        relief: 0,
        haze: 0,
        tilt: [0.5, 1.9, 0.75],
    },
    desert: {
        dark: '#2c1712',
        mid: '#a5522e',
        pale: '#eab98c',
        air: '#ff9a62',
        thick: 0.75,
        relief: 0.7,
        haze: 1,
        tilt: [0.2, 2.3, -0.3],
    },
    ice: {
        dark: '#465b6b',
        mid: '#aebfc8',
        pale: '#f2f7fa',
        air: '#9fd0ff',
        thick: 0.22,
        relief: 0.35,
        haze: 0,
        tilt: [-0.3, 1.1, 0.25],
    },
};

const vertexShader = /* glsl */ `varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec3 vT;
void main() {
    vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
    vT = normalize(mat3(modelMatrix) * cross(vec3(0.0, 1.0, 0.0), normal + vec3(1e-4, 0.0, 0.0)));
    vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
}`;

function planet(look: Look, map: Texture) {
    return new ShaderMaterial({
        vertexShader,
        uniforms: {
            map: { value: map },
            dark: { value: new Color(look.dark) },
            mid: { value: new Color(look.mid) },
            pale: { value: new Color(look.pale) },
            air: { value: new Color(look.air) },
            thick: { value: look.thick },
            relief: { value: look.relief },
            haze: { value: look.haze },
            banded: { value: look.relief ? 0 : 1 },
            cluster: { value: CLUSTER },
            drift: { value: 0 },
        },
        fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 dark, mid, pale, air, cluster; uniform float thick, relief, haze, banded, drift;
varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec3 vT;
float high(vec2 uv) { return dot(texture2D(map, uv).rgb, vec3(0.35, 0.45, 0.20)); }
float soft(vec2 uv) { return texture2D(map, uv, 2.0).g; }
// The photographed cloud belts, moved: other latitudes, other widths, no famous spot.
// The shift must stay gentler than the slope of uv.y itself, or belts fold back and smear into ladders.
float belts(vec2 uv) {
    float v = uv.y + 0.009 * sin(uv.y * 41.0 + 1.0) + 0.002 * sin(uv.y * 97.0), low = v * 0.9 + 0.09;
    float a = high(vec2(uv.x, low)), b = high(vec2(0.31 - uv.x, 1.02 - v));
    // Towards the poles the picture would pinch into spokes: keep only the belt itself there.
    float h = mix(high(vec2(0.7, low)), mix(a, b, 0.75 - 0.5 * smoothstep(0.35, 0.65, uv.y)), smoothstep(0.12, 0.34, min(uv.y, 1.0 - uv.y)));
    return 0.40 + (h - 0.5) * 1.5 + 0.13 * sin(v * 58.0);
}
void main() {
    vec2 uv = vUv + vec2(drift, 0.0);
    vec3 n = normalize(vN), t = normalize(vT), b = cross(n, t);
    // The picture again, much smaller and without its broad shapes, for what it is too coarse to show from close by.
    vec2 fine = uv * (banded > 0.5 ? vec2(4.0, 11.0) : vec2(7.0, 5.0));
    vec2 curl = texture2D(map, fine).rg - textureLod(map, fine, 5.0).rg;
    if (banded > 0.5) uv += curl * vec2(0.012, 0.004);
    float h = banded > 0.5 ? belts(uv) : high(uv);
    h += (curl.x + curl.y) * (banded > 0.5 ? 0.16 : 0.3) * smoothstep(0.03, 0.2, min(vUv.y, 1.0 - vUv.y));
    if (relief > 0.0) {
        // Treat pale ground as high ground: enough to catch the light along craters and ridges.
        // Four texels apart and blurred, or the slope shows the picture's compression instead of the ground.
        vec2 px = 4.0 / vec2(textureSize(map, 0));
        n = normalize(n - (t * (soft(uv + vec2(px.x, 0.0)) - soft(uv - vec2(px.x, 0.0))) + b * (soft(uv + vec2(0.0, px.y)) - soft(uv - vec2(0.0, px.y)))) * relief);
    }
    vec3 ground = h < 0.45 ? mix(dark, mid, smoothstep(0.08, 0.45, h)) : mix(mid, pale, smoothstep(0.45, 0.85, h));
    vec3 sun = normalize(-vP), eye = normalize(cameraPosition - vP), round = normalize(vN);
    float up = dot(round, sun);
    if (haze > 0.0) {
        // Dust clouds and the shade under them, from the same picture stretched along the wind.
        vec2 w = vec2(uv.x * 2.0 + drift * 6.0, uv.y * 0.7 + 0.14);
        float shade = smoothstep(0.38, 0.62, textureLod(map, w + vec2(0.006, 0.004), 3.5).g), cloud = smoothstep(0.38, 0.62, textureLod(map, w, 3.5).g);
        ground = mix(ground * (1.0 - 0.45 * shade * haze), pale, cloud * 0.42 * haze);
    }
    // Light that skims through the air to the edge of night loses its blue.
    vec3 dusk = mix(vec3(1.0, 0.36, 0.16), vec3(1.0), smoothstep(0.0, 0.35, up));
    float day = smoothstep(-thick * 0.12, 1.0, dot(n, sun)) * smoothstep(-thick * 0.25 - 0.02, 0.06, up);
    vec3 light = vec3(1.0, 0.76, 0.52) * dusk * day * 3.3 + vec3(0.50, 0.70, 1.0) * max(dot(n, cluster), 0.0) * 0.22 + vec3(0.010, 0.009, 0.012);
    float rim = pow(1.0 - max(dot(round, eye), 0.0), 3.2);
    // Air glows where the light reaches it, most where you look through more of it. None of it glows at night.
    float lit = smoothstep(-0.08, 0.6, up);
    vec3 c = mix(ground * light, air * dusk * lit * 2.4, clamp(rim * (0.25 + thick) * lit, 0.0, 0.9));
    c += air * dusk * lit * thick * 0.05;
    gl_FragColor = vec4(c, 1.0);
}`,
    });
}

function halo(look: Look) {
    return new ShaderMaterial({
        vertexShader,
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { air: { value: new Color(look.air) }, thick: { value: look.thick } },
        fragmentShader: /* glsl */ `uniform vec3 air; uniform float thick; varying vec3 vN; varying vec3 vP;
void main() {
    vec3 n = normalize(vN), eye = normalize(cameraPosition - vP);
    float edge = pow(clamp(-dot(n, eye) * 3.1, 0.0, 1.0), 3.0);
    // Bright over the day, red along the edge of night, dark beyond it.
    float up = dot(n, normalize(-vP)), lit = smoothstep(-0.16, 0.55, up);
    vec3 dusk = mix(vec3(1.0, 0.36, 0.16), vec3(1.0), smoothstep(-0.05, 0.4, up));
    // Lit from behind, the air glows forward towards you.
    float forward = 1.0 + pow(max(dot(-eye, normalize(-vP)), 0.0), 6.0) * 1.6;
    gl_FragColor = vec4(air * dusk * edge * lit * forward * (0.15 + thick) * 1.6, 1.0);
}`,
    });
}

/** A sphere pushed in and out by the shapes Blood computes. */
function shaped(sim: Sim, kind: number, detail: number) {
    const g = mergeVertices(
        new IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'),
        1e-5
    );
    const at = g.getAttribute('position') as BufferAttribute;
    const r = sim.rockShape(kind, at.array as Float32Array);
    for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) * r[i], at.getY(i) * r[i], at.getZ(i) * r[i]);
    g.computeVertexNormals();
    return g;
}

/**
 * The moon: a ball with its pole at the base, so the ground visitors walk the eye over gets the finest mesh and the far
 * side the coarsest. Colour follows height: dark lava in the low plains, pale dust on the rims.
 */
async function moonShape(sim: Sim, around: number) {
    const step = (Math.PI * 2) / around;
    const at: number[] = [0, 1, 0];
    for (
        let a = 0.004;
        a < Math.PI - 0.02;
        a += Math.max(a < 0.6 ? 0.29 * step : 2 * step, Math.sin(a) * step)
    )
        for (let i = 0; i < around; i++)
            at.push(Math.sin(a) * Math.sin(i * step), Math.cos(a), Math.sin(a) * Math.cos(i * step));
    const south = at.push(0, -1, 0) / 3 - 1;
    const faces: number[] = [];
    for (let i = 0; i < around; i++) {
        const next = (i + 1) % around;
        faces.push(0, 1 + i, 1 + next, south, south - around + next, south - around + i);
        for (let k = 1; k + around < south; k += around)
            faces.push(k + i, k + around + i, k + next, k + next, k + around + i, k + around + next);
    }
    const dirs = Float32Array.from(at);
    // In slices, so the page can answer in between.
    const r = new Float32Array(dirs.length / 3);
    const slice = Math.ceil(r.length / 6);
    for (let i = 0; i < r.length; i += slice) {
        await breathe();
        r.set(sim.rockShape(6, dirs.subarray(i * 3, (i + slice) * 3)), i);
    }
    await breathe();
    const tint = new Float32Array(dirs.length);
    for (let i = 0; i < r.length; i++) {
        for (let k = 0; k < 3; k++) dirs[i * 3 + k] *= r[i];
        // How far it stands above the ground a few steps up and down the ball: rims are pale, bowls hold shade.
        const [up, down] = [r[Math.max(0, i - 5 * around)], r[Math.min(south, i + 5 * around)]];
        const stands = MathUtils.clamp((r[i] - (up + down) / 2) * 40, -0.14, 0.2);
        tint.fill(0.84 + 0.28 * MathUtils.smoothstep(r[i], 0.975, 1.004) + stands, i * 3, i * 3 + 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(dirs, 3));
    g.setAttribute('color', new BufferAttribute(tint, 3));
    g.setIndex(new BufferAttribute(Uint32Array.from(faces), 1));
    await breathe();
    g.computeVertexNormals();
    return g;
}

/** Stones half sunk in the ground around the base, more small ones than large ones. */
function stones(sim: Sim, n: number, radius: number, skin: MeshStandardMaterial) {
    const roll = (i: number, k: number) =>
        MathUtils.euclideanModulo(Math.sin(i * 12.99 + k * 78.23) * 43758.5, 1);
    const dirs = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
        const turn = roll(i, 1) * Math.PI * 2;
        const a = 0.15 + 0.5 * roll(i, 2);
        dirs.set([Math.sin(a) * Math.sin(turn), Math.cos(a), Math.sin(a) * Math.cos(turn)], i * 3);
    }
    const r = sim.rockShape(6, dirs);
    const mesh = new InstancedMesh(shaped(sim, 3, 7), skin, n);
    const [p, q, s, m] = [new Vector3(), new Quaternion(), new Vector3(), new Matrix4()];
    for (let i = 0; i < n; i++) {
        const size = Math.min(1.9, 0.13 * (roll(i, 3) + 0.01) ** -0.8);
        p.fromArray(dirs, i * 3).multiplyScalar(radius * r[i] - size * 0.2);
        q.set(roll(i, 4) - 0.5, roll(i, 5) - 0.5, roll(i, 6) - 0.5, roll(i, 7) - 0.5).normalize();
        s.set(1, 0.6 + 0.4 * roll(i, 8), 0.8 + 0.4 * roll(i, 9)).multiplyScalar(size);
        mesh.setMatrixAt(i, m.compose(p, q, s));
    }
    return mesh;
}

/** Real rock photographed on Earth, laid on from three sides so nothing stretches. `grey` keeps only its pattern, not its colour. */
function rockMaterial(
    maps: { map: Texture; normalMap: Texture },
    metres: number,
    tint: string,
    grey = false
) {
    const m = new MeshStandardMaterial({ color: tint, roughness: 0.96, metalness: 0 });
    m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, {
            rockMap: { value: maps.map },
            rockNormal: { value: maps.normalMap },
            rockScale: { value: 1 / metres },
        });
        s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vRock; varying vec3 vRockN;')
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
    float grown = 1.0;
    #ifdef USE_INSTANCING
        grown = length(instanceMatrix[0].xyz);
    #else
        grown = length(modelMatrix[0].xyz);
    #endif
    vRock = position * grown; vRockN = normal;`
            );
        s.fragmentShader = s.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
uniform sampler2D rockMap, rockNormal; uniform float rockScale; varying vec3 vRock; varying vec3 vRockN;
vec3 rockBlend() { vec3 w = pow(abs(normalize(vRockN)), vec3(5.0)); return w / (w.x + w.y + w.z); }
vec4 rockAt(sampler2D t, float s) { vec3 p = vRock * rockScale * s, w = rockBlend(); return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }`
            )
            .replace(
                '#include <map_fragment>',
                `// From afar the small tile would show as a grid: fade it to its average.
    float far_ = smoothstep(0.015, 0.12, length(fwidth(vRock)) * rockScale);
    vec3 near_ = mix(rockAt(rockMap, 1.0).rgb, textureLod(rockMap, vec2(0.5), 9.0).rgb, far_), wide_ = rockAt(rockMap, 0.13).rgb;
    ${grey ? 'near_ = vec3(dot(near_, vec3(0.333))); wide_ = mix(vec3(0.45), wide_, 0.5);' : ''}
    diffuseColor.rgb *= near_ * (0.35 + 1.5 * dot(wide_, vec3(0.333))) * 1.7;`
            )
            .replace(
                '#include <normal_fragment_maps>',
                `vec3 bump_ = (rockAt(rockNormal, 1.0).xyz - 0.5) * 1.1 * (1.0 - far_) + (rockAt(rockNormal, 0.13).xyz - 0.5) * 1.5;
    vec3 side_ = normalize(cross(normal, vec3(0.31, 0.90, 0.29)));
    normal = normalize(normal + side_ * bump_.x + cross(normal, side_) * bump_.y);`
            );
    };
    return m;
}

export async function createWorlds(sim: Sim, tier: Tier, load: LoadTexture) {
    const group = new Group();
    const rock = async (name: string) => {
        const [map, normalMap] = await Promise.all([
            load(`${name}_col.webp`, { color: true, tile: true }),
            load(`${name}_nor.webp`, { tile: true }),
        ]);
        return { map, normalMap };
    };
    const [regolith, stone, ...maps] = await Promise.all([
        rock('regolith'),
        rock('stone'),
        ...['giant', 'desert', 'ice'].map((n) =>
            load(`${n}${tier === 'high' ? '' : '_small'}.webp`, { color: true, tile: true })
        ),
    ]);
    const detail = { high: [128, 96], balanced: [96, 64], low: [64, 40] }[tier];
    const turning: ShaderMaterial[] = [];
    for (const w of worlds) {
        await breathe();
        const at = new Vector3(...(w.at as [number, number, number]));
        if (w.id === 'moon') {
            const ground = rockMaterial(regolith, 9, '#c4c7cc', true);
            ground.vertexColors = true;
            const moon = new Mesh(await moonShape(sim, { high: 320, balanced: 256, low: 160 }[tier]), ground);
            moon.scale.setScalar(w.radius);
            await breathe();
            const many = { high: 1200, balanced: 700, low: 300 }[tier];
            for (const m of [moon, stones(sim, many, w.radius, rockMaterial(stone, 2.5, '#ffffff', true))]) {
                m.position.copy(at);
                m.receiveShadow = m.castShadow = true;
                group.add(m);
            }
            continue;
        }
        const look = LOOKS[w.id];
        const skin = planet(look, maps[['giant', 'desert', 'ice'].indexOf(w.id)] as Texture);
        const ball = new Mesh(new SphereGeometry(w.radius, detail[0], detail[1]), skin);
        ball.position.copy(at);
        ball.rotation.set(...look.tilt);
        turning.push(skin);
        const air = new Mesh(
            new SphereGeometry(w.radius * (1.02 + look.thick * 0.055), detail[0], detail[1]),
            halo(look)
        );
        air.position.copy(at);
        group.add(ball, air);
    }

    // Asteroids, where Blood says they are.
    await breathe();
    const list = sim.rocks();
    await breathe();
    const kinds = Array.from({ length: 6 }, (): number[] => []);
    const share = { high: 1, balanced: 0.7, low: 0.45 }[tier];
    for (let i = 0; i < list.length / 8; i++) if ((i * 0.618) % 1 < share) kinds[list[i * 8 + 7]].push(i * 8);
    const stoneSkin = rockMaterial(stone, 5, '#b7a89a');
    const [p, s, q, axis, m4] = [
        new Vector3(),
        new Vector3(),
        new Quaternion(),
        new Vector3(),
        new Matrix4(),
    ];
    const tints = Float32Array.from({ length: list.length / 8 }, (_, i) => 0.7 + ((i * 3.016) % 1) * 0.6);
    const field = async (kind: number, detail: number, most: number) => {
        await breathe();
        const mesh = new InstancedMesh(shaped(sim, kind, detail), stoneSkin, most);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
        mesh.instanceColor.setUsage(DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.castShadow = tier !== 'low';
        mesh.receiveShadow = true;
        group.add(mesh);
        return mesh;
    };
    // The full shape for rocks that look big, a light one for the rest.
    const fields: { at: number[]; near: InstancedMesh; far: InstancedMesh }[] = [];
    for (const [kind, at] of kinds.entries())
        fields.push({
            at,
            near: await field(kind, { high: 18, balanced: 13, low: 8 }[tier], at.length),
            far: await field(kind, 5, at.length),
        });

    // Dust: short lines that stretch with speed, in a box that travels with you.
    const N = { high: 900, balanced: 600, low: 300 }[tier];
    const seeds = new Float32Array(N * 6);
    const ends = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
        const at = [Math.random(), Math.random(), Math.random()];
        seeds.set([...at, ...at], i * 6);
        ends[i * 2 + 1] = 1;
    }
    const dustShape = new BufferGeometry();
    dustShape.setAttribute('position', new BufferAttribute(seeds, 3));
    dustShape.setAttribute('end', new BufferAttribute(ends, 1));
    const dust = new LineSegments(
        dustShape,
        new ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            uniforms: { eye: { value: new Vector3() }, trail: { value: new Vector3() }, gain: { value: 1 } },
            vertexShader: /* glsl */ `attribute float end; uniform vec3 eye, trail; varying float vA;
void main() {
    const float SIDE = 90.0;
    vec3 p = (fract(position - eye / SIDE) - 0.5) * SIDE;
    float d = length(p);
    vA = smoothstep(SIDE * 0.5, SIDE * 0.2, d) * smoothstep(1.0, 5.0, d) * (1.0 - end * 0.9);
    vec4 v = viewMatrix * vec4(p + eye + trail * end + vec3(0.0, end * 0.03, 0.0), 1.0);
    gl_Position = projectionMatrix * v;
}`,
            fragmentShader: `uniform float gain; varying float vA; void main() { gl_FragColor = vec4(vec3(1.0, 0.82, 0.62) * vA * gain, 1.0); }`,
        })
    );
    dust.frustumCulled = false;
    // The camera that draws the scene; every frame draws the dust.
    let camera: Camera | undefined;
    dust.onBeforeRender = (_, __, c) => void (camera = c);
    group.add(dust);

    const was = new Vector3();
    const seen = new Frustum();
    const ball = new Sphere();
    return {
        group,
        update(eye: Vector3, clock: number, dt: number) {
            for (const m of turning) m.uniforms.drift.value = clock * 0.0002;
            if (camera)
                seen.setFromProjectionMatrix(
                    m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
                );
            for (const { near, far, at } of fields) {
                near.count = far.count = 0;
                for (const k of at) {
                    p.set(list[k], list[k + 1], list[k + 2]);
                    const away = p.distanceTo(eye);
                    // Out of view, and too far for its shadow to fall into it. No shape is wider than 1.8 radii.
                    ball.set(p, list[k + 3] * 1.8);
                    if (camera && away > 200 && !seen.intersectsSphere(ball)) continue;
                    axis.set(
                        Math.cos(list[k + 5]) * Math.sin(list[k + 4]),
                        Math.sin(list[k + 5]),
                        Math.cos(list[k + 5]) * Math.cos(list[k + 4])
                    );
                    q.setFromAxisAngle(axis, list[k + 6] * clock + k);
                    const mesh = away < list[k + 3] * 24 ? near : far;
                    const v = tints[k / 8];
                    mesh.setMatrixAt(mesh.count, m4.compose(p, q, s.setScalar(list[k + 3])));
                    mesh.instanceColor!.setXYZ(mesh.count++, v * 1.05, v, v * 0.93);
                }
                for (const mesh of [near, far])
                    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
            }
            const u = dust.material.uniforms;
            u.eye.value.copy(eye);
            // As long as the distance covered while a film shutter is open.
            const trail = u.trail.value as Vector3;
            trail
                .subVectors(was, eye)
                .multiplyScalar(0.02 / Math.max(dt, 0.004))
                .clampLength(0, 7);
            u.gain.value = 0.1 + Math.min(0.2, trail.length() * 0.12);
            was.copy(eye);
        },
    };
}
