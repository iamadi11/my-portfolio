/** Planets, moons, drifting rock and the dust that shows how fast you are moving. */
import {
    AdditiveBlending,
    BackSide,
    BufferAttribute,
    BufferGeometry,
    Color,
    DynamicDrawUsage,
    Group,
    IcosahedronGeometry,
    InstancedBufferAttribute,
    InstancedMesh,
    LineSegments,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    Quaternion,
    ShaderMaterial,
    SphereGeometry,
    Vector3,
    type Texture,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { worlds, type Sim } from './sim';
import type { LoadTexture, Tier } from './textures';

/** The young stars in the nebula: the cool light opposite the disc's warm one. */
export const CLUSTER = new Vector3(0.86, 0.16, 0.3).normalize();

type Look = {
    dark: string;
    mid: string;
    pale: string;
    air: string;
    thick: number;
    relief: number;
    tilt: [number, number, number];
};
/** Real maps give the shapes; the colours are ours, so no world here is one you have seen. */
const LOOKS: Record<string, Look> = {
    giant: {
        dark: '#4a2c22',
        mid: '#b98a63',
        pale: '#f3dfc4',
        air: '#ffb27a',
        thick: 0.55,
        relief: 0,
        tilt: [0.42, 0.3, 0.2],
    },
    desert: {
        dark: '#2c1712',
        mid: '#a5522e',
        pale: '#eab98c',
        air: '#ff9a62',
        thick: 0.75,
        relief: 1.5,
        tilt: [0.2, 2.3, -0.3],
    },
    ice: {
        dark: '#5b6f7e',
        mid: '#aebfc8',
        pale: '#f2f7fa',
        air: '#9fd0ff',
        thick: 0.22,
        relief: 1.2,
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
            cluster: { value: CLUSTER },
            drift: { value: 0 },
        },
        fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 dark, mid, pale, air, cluster; uniform float thick, relief, drift;
varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec3 vT;
float high(vec2 uv) { return dot(texture2D(map, uv).rgb, vec3(0.35, 0.45, 0.20)); }
void main() {
    vec2 uv = vUv + vec2(drift, 0.0);
    vec3 n = normalize(vN), t = normalize(vT), b = cross(n, t);
    float h = high(uv);
    if (relief > 0.0) {
        // Treat pale ground as high ground: enough to catch the light along craters and ridges.
        vec2 px = vec2(1.0 / 2048.0, 1.0 / 1024.0);
        n = normalize(n - (t * (high(uv + vec2(px.x, 0.0)) - high(uv - vec2(px.x, 0.0))) + b * (high(uv + vec2(0.0, px.y)) - high(uv - vec2(0.0, px.y)))) * relief);
    }
    vec3 ground = h < 0.45 ? mix(dark, mid, smoothstep(0.08, 0.45, h)) : mix(mid, pale, smoothstep(0.45, 0.85, h));
    vec3 toHole = normalize(-vP), eye = normalize(cameraPosition - vP), round = normalize(vN);
    float soft = thick * 0.35;
    float day = smoothstep(-soft, 1.0, dot(n, toHole)) * step(-soft - 0.02, dot(round, toHole));
    vec3 light = vec3(1.0, 0.76, 0.52) * day * 3.3 + vec3(0.50, 0.70, 1.0) * max(dot(n, cluster), 0.0) * 0.30 + vec3(0.010, 0.009, 0.012);
    float rim = pow(1.0 - max(dot(round, eye), 0.0), 3.2);
    float lit = smoothstep(-0.35, 0.7, dot(round, toHole));
    vec3 c = ground * light;
    // Air scatters light in from the side it is lit, most where you look through more of it.
    c = mix(c, air * lit * 2.2, clamp(rim * thick, 0.0, 0.92));
    c += air * lit * thick * 0.05;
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
    float lit = smoothstep(-0.45, 0.6, dot(n, normalize(-vP)));
    // Lit from behind, the air glows forward towards you.
    float forward = pow(max(dot(-eye, normalize(-vP)), 0.0), 6.0) * 1.6;
    gl_FragColor = vec4(air * edge * (lit + forward) * thick * 1.5, 1.0);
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

/** Real rock photographed on Earth, laid on from three sides so nothing stretches. */
function rockMaterial(maps: { map: Texture; normalMap: Texture }, metres: number, tint: string) {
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
    worlds.forEach((w) => {
        const at = new Vector3(...(w.at as [number, number, number]));
        if (w.id === 'moon') {
            const moon = new Mesh(
                shaped(sim, 6, { high: 110, balanced: 80, low: 48 }[tier]),
                rockMaterial(regolith, 9, '#cfc4b8')
            );
            moon.position.copy(at);
            moon.scale.setScalar(w.radius);
            moon.receiveShadow = moon.castShadow = true;
            group.add(moon);
            return;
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
    });

    // Asteroids, where Blood says they are.
    const list = sim.rocks();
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
    const field = (kind: number, detail: number, most: number) => {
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
    const fields = kinds.map((at, kind) => ({
        at,
        near: field(kind, { high: 18, balanced: 13, low: 8 }[tier], at.length),
        far: field(kind, 5, at.length),
    }));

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
    group.add(dust);

    const was = new Vector3();
    return {
        group,
        update(eye: Vector3, clock: number, dt: number) {
            for (const m of turning) m.uniforms.drift.value = clock * 0.0002;
            for (const { near, far, at } of fields) {
                near.count = far.count = 0;
                for (const k of at) {
                    axis.set(
                        Math.cos(list[k + 5]) * Math.sin(list[k + 4]),
                        Math.sin(list[k + 5]),
                        Math.cos(list[k + 5]) * Math.cos(list[k + 4])
                    );
                    q.setFromAxisAngle(axis, list[k + 6] * clock + k);
                    p.set(list[k], list[k + 1], list[k + 2]);
                    const mesh = p.distanceTo(eye) < list[k + 3] * 24 ? near : far;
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
                .clampLength(0, 26);
            u.gain.value = 0.1 + Math.min(0.5, trail.length() * 0.12);
            was.copy(eye);
        },
    };
}
