import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three';

import { breathe } from './textures';

/** Four unrelated channels of cloud noise that repeat without a seam. */
export async function noiseTexture(size = 512, seed = 5) {
    let s = seed;
    const random = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const sum = new Float32Array(size * size * 4);
    for (let cells = 8, weight = 0.5; cells <= size / 2; cells *= 2, weight *= 0.56) {
        const grid = Float32Array.from({ length: cells * cells * 4 }, random);
        const scale = cells / size;
        for (let y = 0; y < size; y++) {
            if (y % 16 === 0) await breathe();
            const v = y * scale;
            const y0 = Math.floor(v);
            const fy = (v - y0) ** 2 * (3 - 2 * (v - y0));
            const row0 = y0 * cells;
            const row1 = ((y0 + 1) % cells) * cells;
            for (let x = 0; x < size; x++) {
                const u = x * scale;
                const x0 = Math.floor(u);
                const fx = (u - x0) ** 2 * (3 - 2 * (u - x0));
                const x1 = (x0 + 1) % cells;
                for (let c = 0; c < 4; c++) {
                    const top = grid[(row0 + x0) * 4 + c] * (1 - fx) + grid[(row0 + x1) * 4 + c] * fx;
                    const low = grid[(row1 + x0) * 4 + c] * (1 - fx) + grid[(row1 + x1) * 4 + c] * fx;
                    sum[(y * size + x) * 4 + c] += (top * (1 - fy) + low * fy) * weight;
                }
            }
        }
    }
    let [lo, hi] = [Infinity, -Infinity];
    for (let i = 0; i < sum.length; i++) {
        if (sum[i] < lo) lo = sum[i];
        if (sum[i] > hi) hi = sum[i];
    }
    await breathe();
    const data = new Uint8Array(sum.length);
    for (let i = 0; i < sum.length; i++) data[i] = ((sum[i] - lo) / (hi - lo)) * 255;
    const map = new DataTexture(data, size, size, RGBAFormat);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
}
