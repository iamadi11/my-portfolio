/**
 * Packs what the Blender scripts made into game/assets: compressed meshes and WebP pictures.
 *
 *   node game/pack.mjs parts <work dir of blender/library.py> <out>
 *   node game/pack.mjs hub <work dir of blender/hub.py> <out>
 */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import sharp from 'sharp';

const [what, from, out] = process.argv.slice(2);
// Textures are applied by the page, so keep the coordinates gltfpack would call unused (-kv).
const mesh = (src, to, ...more) =>
    execFileSync('npx', [
        'gltfpack',
        '-i',
        join(from, src),
        '-o',
        join(out, to),
        '-cc',
        '-kn',
        '-km',
        '-kv',
        '-vpn',
        '-vp',
        '14',
        '-vtf',
        '-vc',
        '8',
        ...more,
    ]);
const picture = (src, to, size, quality) =>
    sharp(join(from, src))
        .removeAlpha()
        .resize(size)
        .webp({ quality, smartSubsample: true })
        .toFile(join(out, to));

if (what === 'parts') {
    mesh('parts_raw.glb', 'parts.glb', '-si', '0.65');
    mesh('parts_raw.glb', 'parts_far.glb', '-si', '0.16', '-sa');
    await Promise.all(
        ['color', 'normal', 'arm'].flatMap((m) => [
            picture(`${m}.png`, `parts_${m}.webp`, 4096, 82),
            picture(`${m}.png`, `parts_${m}_2k.webp`, 2048, 80),
        ])
    );
} else {
    mesh('hub_raw.glb', 'hub.glb');
    await Promise.all([
        picture('hub_light.png', 'hub_light.webp', 2048, 84),
        picture('hub_light.png', 'hub_light_small.webp', 1024, 84),
        picture('hub_sky.png', 'hub_sky.webp', 2048, 60),
        picture('hub_sky.png', 'hub_sky_small.webp', 1024, 70),
    ]);
}
