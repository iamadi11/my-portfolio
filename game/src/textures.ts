import { LinearSRGBColorSpace, RepeatWrapping, SRGBColorSpace, Texture, type WebGLRenderer } from 'three';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type Tier = 'high' | 'balanced' | 'low';
/** Resolves an asset name to its published, hashed address. */
export type Url = (name: string) => string;

/** Decodes off the main thread and uploads now, so no texture hitches the first frames. */
export function textureLoader(renderer: WebGLRenderer, url: Url) {
    return async (name: string, { color = false, tile = false, flip = true, channel = 0 } = {}) => {
        const blob = await (await fetch(url(name))).blob();
        const image = await createImageBitmap(blob, {
            imageOrientation: flip ? 'flipY' : 'none',
            premultiplyAlpha: 'none',
            colorSpaceConversion: 'none',
        });
        const t = new Texture(image);
        t.flipY = false; // Bitmaps are flipped while decoding.
        t.colorSpace = color ? SRGBColorSpace : LinearSRGBColorSpace;
        if (tile) t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = tile ? 8 : 1;
        t.channel = channel;
        t.needsUpdate = true;
        renderer.initTexture(t);
        image.close(); // The graphics card has its own copy; this one would double the memory.
        return t;
    };
}
export type LoadTexture = ReturnType<typeof textureLoader>;

/** Models are published gzipped, because hosts do not compress `.glb` files by themselves. */
export function modelLoader(gltf: GLTFLoader, url: Url) {
    return async (name: string) => {
        const { body } = await fetch(url(name));
        const file = await new Response(body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        return gltf.parseAsync(file, '');
    };
}
export type LoadModel = ReturnType<typeof modelLoader>;
