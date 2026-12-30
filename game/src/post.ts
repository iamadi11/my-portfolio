/** The lens and film: glow around bright things, exposure, tone and grain. The scene is drawn in linear light first. */
import {
    HalfFloatType,
    LinearFilter,
    Mesh,
    OrthographicCamera,
    PlaneGeometry,
    RGBAFormat,
    RGBFormat,
    Scene,
    ShaderMaterial,
    UnsignedInt101111Type,
    Vector2,
    WebGLRenderTarget,
    type Camera,
    type WebGLRenderer,
} from 'three';

const vertexShader = `varying vec2 uv_; void main() { uv_ = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LEVELS = 6;

/** Thirteen taps that do not flicker when small bright points move (Jimenez, SIGGRAPH 2014). */
const DOWN = /* glsl */ `uniform sampler2D from; uniform vec2 px; uniform float first; varying vec2 uv_;
vec3 t(float x, float y) { return min(texture2D(from, uv_ + vec2(x, y) * px).rgb, vec3(60.0)); }
float w(vec3 c) { return 1.0 / (1.0 + max(c.r, max(c.g, c.b)) * first); }
void main() {
    vec3 a = t(-2., 2.), b = t(0., 2.), c = t(2., 2.), d = t(-2., 0.), e = t(0., 0.), f = t(2., 0.), g = t(-2., -2.), h = t(0., -2.), i = t(2., -2.);
    vec3 j = t(-1., 1.), k = t(1., 1.), l = t(-1., -1.), m = t(1., -1.);
    vec3 s0 = (j + k + l + m) * 0.25, s1 = (a + b + d + e) * 0.25, s2 = (b + c + e + f) * 0.25, s3 = (d + e + g + h) * 0.25, s4 = (e + f + h + i) * 0.25;
    float w0 = 0.5 * w(s0), w1 = 0.125 * w(s1), w2 = 0.125 * w(s2), w3 = 0.125 * w(s3), w4 = 0.125 * w(s4);
    gl_FragColor = vec4((s0 * w0 + s1 * w1 + s2 * w2 + s3 * w3 + s4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.0);
}`;
const UP = /* glsl */ `uniform sampler2D from; uniform vec2 px; uniform float gain; varying vec2 uv_;
void main() {
    vec3 s = texture2D(from, uv_).rgb * 4.0;
    s += (texture2D(from, uv_ + vec2(px.x, 0.)).rgb + texture2D(from, uv_ - vec2(px.x, 0.)).rgb + texture2D(from, uv_ + vec2(0., px.y)).rgb + texture2D(from, uv_ - vec2(0., px.y)).rgb) * 2.0;
    s += texture2D(from, uv_ + px).rgb + texture2D(from, uv_ - px).rgb + texture2D(from, uv_ + vec2(px.x, -px.y)).rgb + texture2D(from, uv_ + vec2(-px.x, px.y)).rgb;
    gl_FragColor = vec4(s / 16.0, gain);
}`;
const FINISH = /* glsl */ `uniform sampler2D frame; uniform sampler2D halo; uniform float exposure; uniform float glow; uniform float time; uniform float aspect; uniform float dark; uniform float rush;
varying vec2 uv_;
// Film-like curve that lets bright colours pass through orange and yellow on their way to white.
vec3 film(vec3 c) {
    mat3 to = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    mat3 from = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    c = to * c;
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    return clamp(from * c, 0.0, 1.0);
}
void main() {
    vec2 out_ = uv_ - 0.5;
    vec3 c;
    if (rush > 0.001) {
        // Speed smears the edge of the view towards the middle.
        c = vec3(0.0);
        // Every pixel starts a little further along, so the copies melt into one line.
        float first = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (int i = 0; i < 14; i++) c += min(texture2D(frame, uv_ - out_ * rush * 0.16 * (float(i) + first) / 14.0).rgb, vec3(12.0));
        c /= 14.0;
    } else c = texture2D(frame, uv_).rgb;
    c = mix(c, texture2D(halo, uv_).rgb, glow);
    float edge = dot(out_ * vec2(min(aspect, 1.6), 1.0), out_ * vec2(min(aspect, 1.6), 1.0));
    c *= exposure * (1.0 - 0.42 * smoothstep(0.12, 0.85, edge));
    c = film(c);
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    float n = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(c * (1.0 - dark) + (n - 0.5) * 0.013, 1.0);
}`;

/** Smooths stair steps after the film curve, where a bright edge has already become an ordinary one (after Lottes, 2009). */
const SMOOTH = /* glsl */ `uniform sampler2D from; uniform vec2 px; varying vec2 uv_;
float l(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
    vec4 mid = texture2D(from, uv_);
    float m = l(mid.rgb);
    // Half steps: whole ones turn every star into a small cross.
    float nw = l(texture2D(from, uv_ + vec2(-.5, -.5) * px).rgb), ne = l(texture2D(from, uv_ + vec2(.5, -.5) * px).rgb);
    float sw = l(texture2D(from, uv_ + vec2(-.5, .5) * px).rgb), se = l(texture2D(from, uv_ + vec2(.5, .5) * px).rgb);
    float low = min(m, min(min(nw, ne), min(sw, se))), high = max(m, max(max(nw, ne), max(sw, se)));
    if (high - low < max(0.06, high * 0.14)) { gl_FragColor = mid; return; }
    vec2 way = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
    way /= min(abs(way.x), abs(way.y)) + max((nw + ne + sw + se) * 0.03, 0.008);
    way = clamp(way, -3.0, 3.0) * px;
    vec3 a = 0.5 * (texture2D(from, uv_ - way / 6.0).rgb + texture2D(from, uv_ + way / 6.0).rgb);
    vec3 b = a * 0.5 + 0.25 * (texture2D(from, uv_ - way * 0.5).rgb + texture2D(from, uv_ + way * 0.5).rgb);
    float lb = l(b);
    gl_FragColor = vec4(lb < low || lb > high ? a : b, 1.0);
}`;

export function createPost(renderer: WebGLRenderer, samples: number) {
    const target = () =>
        new WebGLRenderTarget(1, 1, {
            type: HalfFloatType,
            minFilter: LinearFilter,
            magFilter: LinearFilter,
            depthBuffer: false,
        });
    // Packed colour takes half the memory of half floats, where the device can draw into it. Nothing here needs alpha.
    const packed = renderer.extensions.has('EXT_color_buffer_float');
    const frame = new WebGLRenderTarget(1, 1, {
        format: packed ? RGBFormat : RGBAFormat,
        type: packed ? UnsignedInt101111Type : HalfFloatType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        samples,
    });
    const chain = Array.from({ length: LEVELS }, target);
    const flat = (fragmentShader: string, uniforms: Record<string, unknown>, more = {}) =>
        new ShaderMaterial({
            vertexShader,
            fragmentShader,
            depthTest: false,
            depthWrite: false,
            uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
            ...more,
        });
    const down = flat(DOWN, { from: null, px: new Vector2(), first: 0 });
    // Blending by the shader's own alpha: each wider glow mixes over the sharper one below it.
    const up = flat(UP, { from: null, px: new Vector2(), gain: 0.5 }, { transparent: true });
    const finish = flat(FINISH, {
        frame: frame.texture,
        halo: chain[0].texture,
        exposure: 1,
        glow: 0.16,
        time: 0,
        aspect: 1,
        dark: 0,
        rush: 0,
    });
    const film = new WebGLRenderTarget(1, 1, { depthBuffer: false });
    const smooth_ = flat(SMOOTH, { from: film.texture, px: new Vector2() });
    const quad = new Mesh(new PlaneGeometry(2, 2), down);
    quad.frustumCulled = false;
    const stage = new Scene().add(quad);
    const eye = new OrthographicCamera();
    const pass = (material: ShaderMaterial, to: WebGLRenderTarget | null) => {
        quad.material = material;
        renderer.setRenderTarget(to);
        renderer.render(stage, eye);
    };

    return {
        uniforms: finish.uniforms as Record<
            'exposure' | 'glow' | 'time' | 'aspect' | 'dark' | 'rush',
            { value: number }
        >,
        /** Points the renderer at the picture's own target, for building programs against it. */
        bind: () => renderer.setRenderTarget(frame),
        resize(width: number, height: number) {
            frame.setSize(width, height);
            film.setSize(width, height);
            smooth_.uniforms.px.value.set(1 / width, 1 / height);
            chain.forEach((t, i) => t.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))));
            finish.uniforms.aspect.value = width / height;
        },
        render(scene: Scene, camera: Camera) {
            renderer.autoClear = true;
            renderer.setRenderTarget(frame);
            renderer.render(scene, camera);
            renderer.autoClear = false;
            chain.forEach((t, i) => {
                const from = i ? chain[i - 1] : frame;
                down.uniforms.from.value = from.texture;
                down.uniforms.px.value.set(1 / from.width, 1 / from.height);
                down.uniforms.first.value = i ? 0 : 1;
                pass(down, t);
            });
            for (let i = LEVELS - 1; i > 0; i--) {
                up.uniforms.from.value = chain[i].texture;
                up.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height);
                up.uniforms.gain.value = 0.62;
                pass(up, chain[i - 1]);
            }
            pass(finish, film);
            pass(smooth_, null);
        },
        dispose: () => [frame, film, ...chain].forEach((t) => t.dispose()),
    };
}
