// Static production entry assets; not browser transfer measurements, CWV, FPS or a scene-memory profile.
// Usage: node scripts/measure-portfolio.mjs .next-build-folder
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = process.argv[2] ?? '.next';
const html = readFileSync(join(dist, 'server/app/index.html'), 'utf8');
const scripts = new Map();
for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    const src = match[1].match(/\bsrc="([^"]+)"/)?.[1];
    if (!src?.startsWith('/_next/')) continue;
    const data = readFileSync(join(dist, src.replace(/^\/_next\//, '')));
    scripts.set(src, {
        src,
        noModule: /\bnomodule(?:\s|=|$)/i.test(match[1]),
        raw: data.length,
        gzip: gzipSync(data).length,
    });
}
const assets = [...scripts.values()];
const sum = (list, key) => list.reduce((total, asset) => total + asset[key], 0);
const modern = assets.filter((asset) => !asset.noModule);
console.log(
    JSON.stringify(
        {
            artifact: dist,
            modernScriptCount: modern.length,
            modernRawBytes: sum(modern, 'raw'),
            modernGzipBytes: sum(modern, 'gzip'),
            noModuleGzipBytes: sum(
                assets.filter((asset) => asset.noModule),
                'gzip'
            ),
            htmlRawBytes: Buffer.byteLength(html),
            htmlGzipBytes: gzipSync(html).length,
            svgElementsInHtml: [...html.matchAll(/<svg\b/g)].length,
            pathElementsInHtml: [...html.matchAll(/<path\b/g)].length,
            note: 'Sum of static entry-script assets. Modern browsers skip noModule. Conditional/on-demand loads and real browser performance require separate measurement.',
            assets,
        },
        null,
        2
    )
);
