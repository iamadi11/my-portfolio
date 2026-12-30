/**
 * The sky and the black hole, drawn for every pixel behind the world.
 *
 * Blood traces the light paths (`blood/game/lens.blood`); this shader only looks them up, so the picture costs a few
 * texture reads per pixel instead of a march through curved space.
 */
import {
    DataTexture,
    FloatType,
    Mesh,
    NearestFilter,
    PlaneGeometry,
    RedFormat,
    ShaderMaterial,
    Vector3,
    type Texture,
} from 'three';

/** Same numbers as `RAYS`, `STEPS`, `WIDEST` in lens.blood. */
export const LENS = { rays: 256, steps: 192, widest: 2.6 } as const;
export const LENS_SIZE = LENS.rays * LENS.steps + LENS.rays;

/** Shared with the light the disc throws on everything else. */
export const DISC = { inner: 2.7, outer: 11.5 } as const;

const fragmentShader = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D lens;
uniform sampler2D sky;
uniform sampler2D noise;
uniform vec3 eye;       // From the hole, in Schwarzschild radii.
uniform vec3 axis;      // The disc turns about this.
uniform vec3 right;     // In the disc.
uniform float edge;     // Angular radius of the shadow.
uniform float time;
uniform float warp;     // 0 to 1 while travelling.
uniform vec3 heading;
uniform float skyGain;
varying vec3 vRay;

const float PI = 3.14159265;
const float STEP = 9.424778 / float(${LENS.steps} - 1);
const int HALF = ${LENS.rays / 2};

float path(int ray, int at) { return texelFetch(lens, ivec2(ray, clamp(at, 0, ${LENS.steps - 1})), 0).r; }

vec3 hash3(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
}

/** Stars on a cube of cells around the eye: sharp at any resolution, stretched into arcs by the lens. */
vec3 stars(vec3 d, float spread) {
    vec3 sum = vec3(0.0);
    for (int layer = 0; layer < 2; layer++) {
        float scale = layer == 0 ? 46.0 : 130.0;
        vec3 p = d * scale;
        vec3 cell = floor(p);
        vec3 h = hash3(cell + float(layer) * 71.0);
        // Only cells the sphere of directions passes through the middle of can hold a whole star.
        vec3 at = normalize(cell + 0.08 + 0.84 * h);
        float near = length(at - d) * scale;
        vec3 k = hash3(cell.zxy + 11.0 + float(layer) * 7.0);
        float size = (layer == 0 ? 0.050 : 0.085);
        float px = spread * scale;
        float wide = max(size, px * 0.8);
        // As in a real sky: for every star, nearly three that are half as bright, and a rare one that outshines them all.
        float bright = min(pow(1.0 - k.x, -0.72) * (layer == 0 ? 0.16 : 0.085), 60.0) * (size * size) / (wide * wide);
        float inside = step(abs(length(cell + 0.08 + 0.84 * h) - scale), 0.5);
        vec3 tint = mix(vec3(1.0, 0.72, 0.5), vec3(0.62, 0.77, 1.0), smoothstep(0.15, 0.8, k.y));
        sum += tint * bright * inside * exp(-near * near / (wide * wide) * 2.2);
    }
    return sum;
}

vec3 heavens(vec3 d, float spread) {
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
    vec3 c = textureLod(sky, uv, clamp(log2(spread * 700.0), 0.0, 6.0)).rgb;
    // Stored with a square root so the dark clouds keep their steps.
    c *= c * skyGain;
    // Thick cloud hides the stars behind it.
    return c + stars(d, spread) * (1.0 - 0.9 * smoothstep(0.03, 0.3, dot(c, vec3(0.333))));
}

/** Near light speed the sky crowds together ahead, brighter and bluer, and thins out red behind. */
vec3 rushed(vec3 d) {
    float b = warp * 0.86, mu = dot(d, heading), from = (mu - b) / (1.0 - b * mu);
    vec3 side = d - mu * heading;
    return from * heading + side * sqrt(max(1.0 - from * from, 0.0) / max(1.0 - mu * mu, 1e-6));
}
vec3 shifted(vec3 c, vec3 d) {
    float b = warp * 0.86, k = sqrt(1.0 - b * b) / (1.0 - b * dot(d, heading));
    return c * k * k * mix(vec3(1.0), k > 1.0 ? vec3(0.72, 0.9, 1.25) : vec3(1.2, 0.72, 0.5), min(abs(k - 1.0), 1.0));
}

/** Colour of a glowing body, from ember to blue-white. */
vec3 glow(float t) {
    vec3 c = mix(vec3(1.0, 0.17, 0.025), vec3(1.0, 0.50, 0.17), smoothstep(0.12, 0.5, t));
    c = mix(c, vec3(1.0, 0.82, 0.60), smoothstep(0.45, 0.95, t));
    return mix(c, vec3(0.78, 0.89, 1.0), smoothstep(0.95, 1.7, t));
}

/** Streaks of gas, wound up by an orbit that is faster near the hole. Two copies take turns so they never wind tight. */
float gas(float r, float angle, float lod) {
    float speed = 0.9 / pow(r, 1.5) * 4.0;
    float sum = 0.0;
    for (int i = 0; i < 2; i++) {
        float age = fract(time / 40.0 + float(i) * 0.5);
        float a = (angle + float(i) * 2.1 - speed * (age - 0.5) * 40.0) * 0.15915494;
        float lane = r * 0.115;
        float n = textureLod(noise, vec2(a * 2.0, lane), lod).r * 0.5;
        n += textureLod(noise, vec2(a * 5.0 + 0.31, lane * 3.7), lod + 1.2).g * 0.32;
        n += textureLod(noise, vec2(a * 3.0 + 0.7, lane * 13.0), lod + 2.0).b * 0.26;
        sum += n * (1.0 - abs(age * 2.0 - 1.0));
    }
    return sum;
}

vec4 disc(float r, vec3 at, vec3 ray, float spread) {
    float inside = smoothstep(${DISC.inner.toFixed(2)}, ${(DISC.inner + 0.5).toFixed(2)}, r);
    float outside = 1.0 - smoothstep(5.0, ${DISC.outer.toFixed(2)}, r);
    if (inside * outside <= 0.0) return vec4(0.0);
    vec3 p = at / r;
    float angle = atan(dot(p, cross(axis, right)), dot(p, right));
    float facing = max(abs(dot(ray, axis)), 0.06);
    float n = gas(r, angle, clamp(log2(spread * 90.0 / facing), 0.0, 6.0));
    float cloud = smoothstep(0.34, 0.80, n + 0.10 * outside);
    // Gas coming towards the eye is brighter and bluer, gas leaving is dimmer and redder.
    float v = sqrt(0.5 / max(r - 1.0, 0.6));
    float shift = sqrt(1.0 - v * v) / (1.0 + v * dot(normalize(cross(axis, p)), ray)) * sqrt(1.0 - 1.0 / r);
    float heat = pow(${DISC.inner.toFixed(2)} / r, 0.72);
    float t = heat * mix(1.0, shift, 0.85) * (0.50 + 0.55 * n);
    float power = pow(heat, 2.1) * pow(shift, 2.4) * (0.05 + 1.5 * cloud * cloud);
    float body = inside * outside * clamp(0.18 + 0.95 * cloud, 0.0, 1.0);
    // Seen edge-on there is more gas along the ray.
    body = 1.0 - pow(1.0 - min(body, 0.985), 1.0 / sqrt(facing));
    return vec4(glow(t) * power * 8.5 * body, body);
}

/** Follows the ray that starts "off" away from the hole's middle: light and cover met on the way, and where it leaves. */
void follow(float off, vec3 up, vec3 across, float r0, float spread, out vec3 light, out float clear, out vec3 out_) {
    light = vec3(0.0);
    clear = 1.0;
    // Find the two traced rays on either side of this one.
    bool escapes = off >= edge;
    float k = escapes ? pow((off - edge) / (${LENS.widest.toFixed(2)} - edge), 1.0 / 3.0) : pow(1.0 - off / edge, 1.0 / 3.0);
    float x = clamp(k, 0.0, 1.0) * float(HALF - 1);
    int i = int(min(floor(x), float(HALF - 2)));
    float fx = x - float(i);
    i += escapes ? HALF : 0;
    float last = mix(texelFetch(lens, ivec2(i, ${LENS.steps}), 0).r, texelFetch(lens, ivec2(i + 1, ${LENS.steps}), 0).r, fx);

    // The ray's plane meets the disc's plane every half turn.
    float phi = atan(-dot(axis, up), dot(axis, across));
    if (phi < 0.0) phi += PI;
    for (int n = 0; n < 3; n++) {
        if (phi >= last) break;
        float y = phi / STEP;
        int j = int(y);
        float a = mix(path(i, j), path(i + 1, j), fx);
        float b = mix(path(i, j + 1), path(i + 1, j + 1), fx);
        float u = mix(a, b, y - float(j));
        if (u >= 1.0) break;
        if (u > 0.05) {
            float r = 1.0 / u;
            vec3 radial = cos(phi) * up + sin(phi) * across;
            vec3 along = cos(phi) * across - sin(phi) * up;
            vec3 heading = normalize(along - radial * (b - a) / STEP / u);
            vec4 d = disc(r, radial * r, heading, spread * (n == 0 ? abs(r0 - 0.6 * r) : 3.0 * r0));
            light += clear * d.rgb;
            clear *= 1.0 - d.a;
        }
        phi += PI;
    }
    if (!escapes) clear = 0.0;
    out_ = cos(last) * up + sin(last) * across;
}

void main() {
    vec3 ray = normalize(vRay);
    float r0 = length(eye);
    vec3 up = eye / r0;
    float c = -dot(ray, up);
    vec3 across = ray + c * up;
    float s = max(length(across), 1e-6);
    across /= s;
    float off = atan(s, c);
    float spread = length(fwidth(ray)) * 0.7;
    float px = length(vec2(dFdx(off), dFdy(off)));

    vec3 light = vec3(0.0);
    float clear = 1.0;
    vec3 out_ = ray;
    if (off < ${LENS.widest.toFixed(2)}) {
        follow(off, up, across, r0, spread, light, clear, out_);
    } else {
        float bend = (1.0 + c) / (r0 * s);
        float last = PI - off + bend;
        out_ = cos(last) * up + sin(last) * across;
    }
    if (clear > 0.002) {
        vec3 seen = out_;
        if (warp > 0.0) out_ = rushed(out_);
        float stretch = min(length(fwidth(out_)) * 0.7, 0.2);
        vec3 c = heavens(out_, max(stretch, spread));
        light += clear * (warp > 0.0 ? shifted(c, seen) : c);
    }
    // The ring of light round the shadow is thinner than a pixel: average several rays across it.
    if (abs(off - edge) < px * 7.0) {
        vec3 sum = vec3(0.0);
        for (int i = 0; i < 6; i++) {
            follow(off + px * (float(i) - 2.5) / 4.0, up, across, r0, spread, light, clear, out_);
            sum += min(light, vec3(12.0)) + clear * heavens(out_, 0.05);
        }
        light = sum / 6.0;
    }
    gl_FragColor = vec4(light, 1.0);
}`;

export function createHole(sky: Texture, noise: Texture) {
    const data = new Float32Array(LENS_SIZE);
    const lens = new DataTexture(data, LENS.rays, LENS.steps + 1, RedFormat, FloatType);
    lens.minFilter = lens.magFilter = NearestFilter;
    const axis = new Vector3(0, 1, 0);
    const material = new ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: {
            lens: { value: lens },
            sky: { value: sky },
            noise: { value: noise },
            eye: { value: new Vector3(0, 2, 16) },
            axis: { value: axis },
            right: { value: new Vector3(1, 0, 0) },
            edge: { value: 0.16 },
            time: { value: 0 },
            warp: { value: 0 },
            heading: { value: new Vector3(0, 0, -1) },
            skyGain: { value: 1 },
        },
        vertexShader: /* glsl */ `varying vec3 vRay;
void main() {
    // A triangle's worth of screen; the ray through each corner, in the world.
    vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
    vRay = mat3(inverse(viewMatrix)) * (far.xyz / far.w);
    gl_Position = vec4(position.xy, 1.0, 1.0);
}`,
        fragmentShader,
    });
    const mesh = new Mesh(new PlaneGeometry(2, 2), material);
    mesh.frustumCulled = false;
    mesh.renderOrder = -10;

    let traced = 0;
    return {
        mesh,
        uniforms: material.uniforms,
        /** `way`: the last step taken. `rush`: how close to the speed of light it looks, 0 to 1. */
        fly(way: Vector3, rush: number) {
            const moved = way.lengthSq() > 0.01;
            material.uniforms.warp.value = moved ? rush : 0;
            if (moved) material.uniforms.heading.value.copy(way).normalize();
        },
        /** `eye` is relative to the hole, in Schwarzschild radii. `trace` fills the table for a distance. */
        update(eye: Vector3, time: number, trace: (r: number, into: Float32Array) => void) {
            const r = eye.length();
            material.uniforms.eye.value.copy(eye);
            material.uniforms.time.value = time;
            if (Math.abs(r - traced) > r * 0.0004) {
                traced = r;
                trace(r, data);
                lens.needsUpdate = true;
                const u = 1 / r;
                material.uniforms.edge.value = Math.asin(Math.min(1, u / Math.sqrt(4 / 27 + u ** 3)));
            }
        },
    };
}
