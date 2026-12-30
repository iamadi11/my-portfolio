/** Shrinks the downloaded planet maps and surface scans into game/assets. node game/maps.mjs <download folder> <out> (sources: docs/assets.md) */
import fs from 'node:fs';
import sharp from 'sharp';

const [P, out] = process.argv.slice(2);
const o = { limitInputPixels: false };
const save = (s, n, q = 82) => s.webp({ quality: q }).toFile(out + n);
const one = (d) => d + fs.readdirSync(d).find((f) => /\.(jpg|png)$/.test(f));
await Promise.all([
    save(sharp(one(P + 'planets/jupiter/'), o).resize(4096, 2048), 'giant.webp', 84),
    save(
        sharp(one(P + 'planets/mars/'), o)
            .resize(4096, 2048)
            .greyscale(),
        'desert.webp',
        80
    ),
    // The survey has no pictures of the poles: stretch the known rows over them.
    (async () => {
        const b = await sharp(P + 'planets/europa_4k.jpg', o).toBuffer({ resolveWithObject: true });
        const { width: w, height: h } = b.info;
        const t = Math.round(h * 0.07),
            m = Math.round(h * 0.09);
        await save(
            sharp(
                await sharp(b.data)
                    .extract({ left: 0, top: t, width: w, height: h - t - m })
                    .resize(4096, 2048, { fit: 'fill' })
                    .toBuffer()
            ).normalise(),
            'ice.webp',
            80
        );
    })(),
    save(
        sharp(P + 'textures/rock_boulder_dry/rock_boulder_dry_Diffuse_2k.jpg')
            .resize(1024)
            .modulate({ saturation: 0.35 }),
        'regolith_col.webp'
    ),
    save(
        sharp(P + 'textures/rock_boulder_dry/rock_boulder_dry_nor_gl_2k.jpg').resize(1024),
        'regolith_nor.webp',
        86
    ),
    save(
        sharp(P + 'textures/dark_rock/dark_rock_Diffuse_2k.jpg')
            .resize(1024)
            .linear(3.2, 8)
            .modulate({ saturation: 0.6 }),
        'stone_col.webp'
    ),
    save(sharp(P + 'textures/dark_rock/dark_rock_nor_gl_2k.jpg').resize(1024), 'stone_nor.webp', 86),
    ...[
        ['deckplate', 'MetalPlates006'],
        ['tread', 'DiamondPlate008C'],
        ['paint', 'Metal049A'],
        ['brushed', 'Metal009'],
    ].flatMap(([n, t]) => [
        save(sharp(`${P}textures/${t}/${t}_2K-JPG_Color.jpg`).resize(1024), n + '_col.webp'),
        save(sharp(`${P}textures/${t}/${t}_2K-JPG_NormalGL.jpg`).resize(1024), n + '_nor.webp', 86),
        save(sharp(`${P}textures/${t}/${t}_2K-JPG_Roughness.jpg`).resize(1024), n + '_arm.webp'),
    ]),
]);

// Half size for the lighter tiers.
await Promise.all(
    ['giant', 'desert', 'ice'].map((n) =>
        sharp(`${out}${n}.webp`).resize(2048).webp({ quality: 80 }).toFile(`${out}${n}_small.webp`)
    )
);
