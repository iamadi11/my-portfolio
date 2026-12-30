/** Draws the frames the Blood simulation returns. */
import {
    CubeCamera,
    DirectionalLight,
    HalfFloatType,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    PCFShadowMap,
    PerspectiveCamera,
    PMREMGenerator,
    Scene,
    SphereGeometry,
    Vector3,
    WebGLCubeRenderTarget,
    WebGLRenderer,
    type WebGLRenderTarget,
} from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { createHole } from './hole';
import { noiseTexture } from './noise';
import { createPost } from './post';
import { F, places, rs, type Sim } from './sim';
import { createSites, type Result } from './sites';
import { breathe, modelLoader, textureLoader, type Tier, type Url } from './textures';
import { CLUSTER, createWorlds } from './worlds';

const EXPOSURE = 1.05;
/** Half the width of the ground the shadow map covers, metres. */
const REACH = 62;

export async function createScene(
    canvas: HTMLCanvasElement,
    sim: Sim,
    tier: Tier,
    url: Url,
    progress: (done: number) => void,
    results: Record<string, Result[]>
) {
    const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = tier !== 'low';
    renderer.shadowMap.type = PCFShadowMap;
    renderer.info.autoReset = false;
    const post = createPost(renderer, { high: 4, balanced: 2, low: 0 }[tier]);

    const scene = new Scene();
    const camera = new PerspectiveCamera(50, 1, 0.3, 9000);
    const load = textureLoader(renderer, url);
    const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const model = modelLoader(gltf, url);
    let done = 0;
    const step = <T>(p: Promise<T>) => p.then((v) => (progress(++done / 3), v));
    const [sky, worlds, sites, noise] = await Promise.all([
        step(load(tier === 'high' ? 'heavens.webp' : 'heavens_2k.webp', { tile: true })),
        step(createWorlds(sim, tier, load)),
        step(createSites(tier, load, model, results)),
        noiseTexture(),
    ]);

    const hole = createHole(sky, noise);
    // Nothing behind the hole shows through it.
    const shadow = new Mesh(
        new SphereGeometry(rs * 2.4, 32, 24),
        new MeshBasicMaterial({ colorWrite: false })
    );
    scene.add(hole.mesh, shadow, worlds.group, sites.group);

    const disc = new DirectionalLight('#ffc489', 5);
    disc.castShadow = tier !== 'low';
    disc.shadow.mapSize.setScalar(tier === 'high' ? 2048 : 1024);
    disc.shadow.bias = -0.0016;
    disc.shadow.normalBias = 0.35;
    disc.shadow.radius = 3;
    Object.assign(disc.shadow.camera, {
        left: -REACH,
        right: REACH,
        top: REACH,
        bottom: -REACH,
        near: 1,
        far: 420,
    });
    const cluster = new DirectionalLight('#b9cfff', 0.7);
    cluster.position.copy(CLUSTER);
    // The visitor's own floodlights, off to one side so shapes keep their shading.
    const flood = new DirectionalLight('#fff1e0', 0);
    scene.add(disc, disc.target, cluster, flood, flood.target);

    // Metal needs something to reflect: the real sky and hole, seen from where the visitor is.
    const cube = new WebGLCubeRenderTarget(tier === 'high' ? 256 : 128, { type: HalfFloatType });
    const around = new CubeCamera(1, 10, cube);
    const heavens = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const seen = new Vector3(Infinity, 0, 0);
    let light: WebGLRenderTarget | null = null;
    function reflect() {
        seen.copy(eye);
        heavens.add(hole.mesh);
        around.update(renderer, heavens);
        const next = pmrem.fromCubemap(cube.texture);
        scene.environment = next.texture;
        light?.dispose();
        light = next;
        scene.add(hole.mesh);
    }

    const eye = new Vector3();
    const was = new Vector3();
    const ground = new Vector3(
        ...(places.find((p) => p.id === 'job-iiit-lucknow')!.at as [number, number, number])
    );
    const look = new Vector3();
    const small = new Vector3();
    let [width, height] = [0, 0];
    let scale = 0;

    function draw(f: Float32Array, dt: number) {
        eye.set(f[F.eyeX], f[F.eyeY], f[F.eyeZ]);
        look.set(f[F.fwdX], f[F.fwdY], f[F.fwdZ]);
        camera.position.copy(eye);
        camera.up.set(f[F.upX], f[F.upY], f[F.upZ]);
        camera.lookAt(small.copy(eye).add(look));
        const fov = MathUtils.radToDeg(f[F.fov]);
        if (Math.abs(camera.fov - fov) > 0.001) {
            camera.fov = fov;
            camera.updateProjectionMatrix();
        }
        camera.updateMatrixWorld();
        hole.update(small.copy(eye).divideScalar(rs), f[F.clock], sim.trace);
        hole.fly(small.subVectors(eye, was), f[F.rush]);
        was.copy(eye);
        worlds.update(eye, f[F.clock], dt);
        sites.update(f, eye);

        // On the moon nothing around sends light back into the shade, so it stays dark and the lit side looks harder.
        const bare = 1 - MathUtils.smoothstep(eye.distanceTo(ground), 120, 420);
        scene.environmentIntensity = MathUtils.lerp(1.6, 0.5, bare);
        disc.intensity = 8 * f[F.light] * (1 + 1.6 * bare);
        // The shadow box travels with the visitor, in whole steps so its edges do not crawl.
        disc.target.position
            .copy(eye)
            .addScaledVector(look, REACH * 0.85)
            .divideScalar(4)
            .round()
            .multiplyScalar(4);
        disc.position
            .copy(disc.target.position)
            .addScaledVector(small.copy(disc.target.position).normalize(), -200);
        flood.target.position.copy(eye).add(look);
        flood.position
            .copy(eye)
            .addScaledVector(small.set(-look.z, 0, look.x).normalize(), -0.75)
            .addScaledVector(camera.up, 0.6);
        flood.intensity = sites.indoors(eye) ? 0 : MathUtils.lerp(0.4, 0.08, bare);
        if (f[F.rush] < 0.4 && eye.distanceTo(seen) > 260) reflect();

        renderer.info.reset();
        post.uniforms.exposure.value = EXPOSURE;
        post.uniforms.time.value = f[F.clock];
        post.uniforms.rush.value = f[F.rush];
        post.render(scene, camera);
    }

    /** Vertical view angle for a shape of screen, radians. */
    const fov = (aspect: number) => MathUtils.degToRad(aspect < 1 ? 66 : 50);
    const cap = { high: 1.5, balanced: 1.25, low: 1 }[tier];
    function resize(w: number, h: number, quality: number) {
        const ratio = Math.min(devicePixelRatio, cap);
        if (width !== w || height !== h) {
            [width, height] = [w, h];
            renderer.setPixelRatio(ratio);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            scale = 0;
        }
        // Slow devices draw fewer pixels and stretch them; the page canvas itself never changes size.
        if (Math.abs(scale - quality) > 0.01) {
            scale = quality;
            post.resize(Math.round(w * ratio * quality), Math.round(h * ratio * quality));
        }
    }

    // Programs depend on what they draw into and reflect, so both must be in place, or every one is built twice.
    eye.set(0, 0, rs * 60);
    hole.update(small.copy(eye).divideScalar(rs), 0, sim.trace);
    await breathe();
    reflect();
    seen.setScalar(Infinity);
    for (const part of [hole.mesh, ...worlds.group.children, ...sites.group.children]) {
        await breathe();
        post.bind();
        renderer.compile(part, camera, scene);
    }
    await breathe();
    post.bind();
    await renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    return {
        draw,
        resize,
        fov,
        info: renderer.info,
        /** Fetches full detail, once the world can already be flown through. */
        refine: () => sites.detail?.(),
        dispose: () => renderer.dispose(),
    };
}
export type GameScene = Awaited<ReturnType<typeof createScene>>;
