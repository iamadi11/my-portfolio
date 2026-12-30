/** Turns `game/world.json` into `blood/game/layout.blood`, and into plain positions for the renderer. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const world = JSON.parse(readFileSync(join(import.meta.dirname, '../game/world.json'), 'utf8'));
const f = (n) => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(4)}`);
const table = (name, doc, rows) =>
    `/// ${doc}\npub const ${name}: [f32; ${rows.flat().length}] = [\n${rows.map((r) => `    ${r.map(f).join(', ')},`).join('\n')}\n]\n`;
const ident = (id) => id.toUpperCase().replaceAll('-', '_');
const add = (a, b) => a.map((v, i) => v + b[i]);
const rad = (deg) => (deg * Math.PI) / 180;

/** Where a site is, where a visitor stops, and what they look at. */
function stop(p) {
    const at = p.at ?? [p.r * Math.sin(rad(p.az)), p.y, p.r * Math.cos(rad(p.az))];
    if (p.eye) return { at, eye: add(at, p.eye), look: add(at, p.look) };
    const from = Math.atan2(-at[0], -at[2]) + rad(p.turn);
    const eye = add(at, [Math.sin(from) * p.dist, p.lift, Math.cos(from) * p.dist]);
    // Aim to the right of the site, so it stands left of its panel.
    return { at, eye, look: add(at, [Math.cos(from) * p.aim, 0, -Math.sin(from) * p.aim]) };
}
export const places = world.places.map((p) => ({ ...p, ...stop(p) }));
const find = (id) => places.find((p) => p.id === id);
export const zones = world.zones.map((z) => {
    if (z.at) return z;
    const p = find(z.place);
    return {
        ...z,
        at: add(
            p.at,
            p.eye.map((v, i) => (v - p.at[i]) * z.back)
        ),
        look: p.at,
    };
});
export const worlds = world.worlds.map((w) => ({ ...w, at: add(find(w.near).at, w.at) }));

export function layout() {
    const hub = find('profile').at;
    writeFileSync(
        join(import.meta.dirname, 'game/layout.blood'),
        [
            '/// Generated from `game/world.json` by `blood/layout.mjs`. Do not edit.\nnamespace game.layout\n',
            `/// Schwarzschild radius, metres.\npub const RS: f32 = ${f(world.rs)}\n`,
            table('START', 'Where play begins: eye, look.', [[...world.start.at, ...world.start.look]]),
            table(
                'PLACES',
                'Sites: x, y, z, solid radius, stopping eye x, y, z, look x, y, z.',
                places.map((p) => [...p.at, p.solid, ...p.eye, ...p.look])
            ),
            table(
                'ZONES',
                'Arrivals: eye x, y, z, look x, y, z.',
                zones.map((z) => [...z.at, ...z.look])
            ),
            table(
                'WORLDS',
                'Planets and moons: x, y, z, radius.',
                worlds.map((w) => [...w.at, w.radius])
            ),
            table(
                'BOXES',
                'Solid boxes: centre x, y, z, half size x, y, z.',
                world.boxes.map((b) => [...add(hub, b.at), ...b.size.map((v) => v / 2)])
            ),
            ...places.map((p, i) => `pub const ${ident(p.id)}: u64 = ${i}`),
            '',
        ].join('\n')
    );
    // The renderer reads the same answers instead of repeating the sums.
    writeFileSync(
        join(import.meta.dirname, '../game/chart.json'),
        `${JSON.stringify({ rs: world.rs, disc: world.disc, places: places.map(({ id, zone, label, action, at, eye, look }) => ({ id, zone, label, action, at, eye, look })), zones, worlds }, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v), 4)}\n`
    );
}
if (import.meta.main) layout();
