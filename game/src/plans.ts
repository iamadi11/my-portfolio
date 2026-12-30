/**
 * How each place is put together from the parts library (`game/blender/library.py`).
 *
 * Every plan is drawn as its visitor sees it: x to the right, y up, z towards the visitor, metres from the middle of the
 * place. The visitor stops 50 to 90 m away with the page's panel over the right of the screen.
 */
export type Put = (
    part: string,
    x: number,
    y: number,
    z: number,
    o?: { rx?: number; ry?: number; rz?: number; s?: number; tint?: string }
) => void;
/** A small light: position, size, colour, and whether it blinks. */
export type Lamp = (
    x: number,
    y: number,
    z: number,
    size: number | [number, number, number],
    color?: string,
    blink?: boolean
) => void;
export type Plan = (put: Put, lamp: Lamp) => void;

const Q = Math.PI / 2;
const WARM = '#ffd2a0';
const RED = '#ff4a30';
const COOL = '#a8d4ff';
const RUST = '#a9744f';

/** A straight girder of `n` truss sections, 15.2 m each, centred. */
function girder(put: Put, n: number, x: number, y: number, z: number, way: 'x' | 'y' | 'z', tint?: string) {
    for (let i = 0; i < n; i++) {
        const d = (i - (n - 1) / 2) * 15.1;
        if (way === 'x') put('truss', x + d, y, z, { ry: Q, tint });
        else if (way === 'y') put('truss', x, y + d, z, { rx: Q, tint });
        else put('truss', x, y, z + d, { tint });
    }
}

/** Lit windows along a module. */
function windows(lamp: Lamp, x: number, y: number, z: number, n: number, gap: number, dz = 0) {
    for (let i = 0; i < n; i++)
        lamp(x + (i - (n - 1) / 2) * gap, y, z + (i - (n - 1) / 2) * dz, [0.5, 0.32, 0.12], WARM);
}

export const PLANS: Record<string, Plan> = {
    // The hub. Its deck is a model of its own (blender/hub.py); this is the station around it.
    profile(put, lamp) {
        for (const s of [-1, 1]) {
            girder(put, 3, s * 41, 1, 0, 'x');
            put('joint', s * 66, 1, 0, { ry: Q });
            put('array', s * 71, 22, 0, { rz: Q });
            put('array', s * 71, -21, 0, { rz: Q });
            put('array', s * 56, 22, 0, { rz: Q });
            put('array', s * 56, -21, 0, { rz: Q });
            put('radiator', s * 34, -10, 8, { ry: s * Q });
            put('radiator', s * 34, 12, -6, { ry: -s * Q });
            put('rack', s * 26, 7.6, 1);
            put('pallet', s * 45, -5, 3, { rx: 0.2 });
            lamp(s * 79, 1, 0, 0.7, RED, true);
            lamp(s * 63.5, 42, 0, 0.5, RED, true);
            put('port', s * 11, 0.9, 16.2, { ry: Q, s: 1.6 });
        }
        // Living quarters hang below, working modules sit on the roof.
        put('zvezda', -6, -11, 4, { ry: 0.02 });
        put('lab', 9, -9.6, 4);
        put('node3', 17.6, -9.6, 4);
        put('columbus', 9, -9.6, -3.4);
        put('jem', 9, -9.8, 13);
        put('cupola', 17.6, -13, 4, { rx: Math.PI });
        put('tower', 0, 12.6, -3);
        put('halo', -10, 10.8, -4);
        put('ihab', -10, 10.8, 4.4);
        put('node', 8, 10.5, 2);
        put('lock', 14.5, 10.8, 2);
        put('hangar', 7.6, 10.6, -6);
        put('dish', 0, 22, -4, { s: 0.36, rx: 0.5, ry: 2.4 });
        put('boom', -3, 16, 6, { rx: 0.5 });
        put('arm', -15, 15.4, 4, { s: 2 });
        put('crate', -4, 8.6, 9);
        put('crate2', -2, 8.6, 9.4);
        put('crate3', 1, 8.7, 10);
        put('probe', 24, 26, -12, { ry: 0.6, s: 0.8 });
        windows(lamp, 9, -9, 6.6, 6, 1.4);
        windows(lamp, -10, 11, 8, 3, 1.2);
        for (const x of [-16, 16]) {
            lamp(x, 7.9, 14.4, 0.35, COOL, true);
            lamp(x, -5.9, 14.4, 0.35, COOL, true);
        }
        // Props inside the deck, along its walls.
        for (const s of [-1, 1]) {
            put('cabinet', s * 14.6, -3.5, 11, { ry: -s * Q, s: 1.1 });
            put('cabinet', s * 14.6, -3.5, 9.95, { ry: -s * Q, s: 1.1 });
            put('cart', s * 13.4, -3.4, -9.4, { ry: s * 0.4 });
            put('instrument', s * 13.4, -2.58, -9.5, { ry: s * 0.6, s: 1.3 });
            put('fusebox', s * 15.5, 0.1, 4.6, { ry: -s * Q });
            for (let i = 0; i < 6; i++) put('duct', s * 11.8, 4.9, -10 + i * 1.42 * 2.6, { s: 2.6 });
            for (let i = 0; i < 9; i++) put('pipe', s * 14.9, -3.72, -9 + i * 1.95, { rx: Q });
            put('valve', s * 14.9, -3.6, 0.6, { rx: Q });
            put('camera', s * 14.6, 4.2, -11, { ry: s * 2.6, s: 1.6 });
        }
        put('compressor', 13.2, -3.4, 7, { ry: 1.2 });
        put('generator', -13.6, -3.7, 6.6, { ry: 0.8 });
        put('crate', -12.6, -3.2, 3, { s: 0.9 });
        put('crate3', 12.4, -3.3, 2.6, { ry: 0.3 });
    },

    // Amby Tech: a yard with a ship still being built.
    'job-amby-tech'(put, lamp) {
        for (const y of [-17, 17]) {
            girder(put, 5, 0, y, -9, 'x');
            girder(put, 5, 0, y, 13, 'x');
        }
        for (const x of [-36, 0, 36]) {
            for (const y of [-17, 17]) put('truss', x, y, 2, { rx: 0 });
            girder(put, 2, x, 0, -11, 'y');
        }
        // The hull, from finished stern to bare bow.
        put('engine', -28, 0, 2, { s: 1.7, ry: Math.PI });
        put('engine', -31, 6, -2, { s: 0.9, ry: Math.PI });
        put('engine', -31, -6, -2, { s: 0.9, ry: Math.PI });
        put('zvezda', -15, 0, 2, { ry: Q, s: 1.35 });
        put('jem', -1, 0, 2, { ry: Q, s: 1.35 });
        put('bus', 10, 0, 2, { ry: 0, s: 1.3 });
        put('spine', 21, 0, 2, { ry: Q, s: 0.85 });
        put('joint', 31, 0, 2, { ry: Q });
        put('ribs', 38, 0, 2, { s: 0.7 });
        for (const [x, y, r] of [
            [-10, 11, 0.5],
            [14, 12, -0.4],
            [26, -11, 2.7],
            [4, -12, 3.4],
        ]) {
            put('boom', x, y, 6, { rx: 1.2, rz: r });
            put('arm', x + 1.5, y * 0.62, 8, { s: 1.8, rz: r });
        }
        put('rack', 30, 12, 8);
        put('rack', 22, 12.4, 9);
        put('pallet', -22, -12, 10);
        put('crate', 18, -12, 10);
        put('crate2', 21, -12.5, 10);
        put('habitat', -42, 9, 6, { ry: 0.4 });
        put('wing', -47, -2, -14, { ry: 0.3 });
        put('radiator', 44, 20, -8, { ry: 0.2 });
        for (let i = -4; i <= 4; i++) {
            lamp(i * 9, 12.8, 13, [2.4, 0.16, 0.3], WARM);
            lamp(i * 9, -12.8, -9, [2.4, 0.16, 0.3], WARM);
        }
        for (const x of [-38, 38]) for (const y of [-22, 22]) lamp(x, y, 13, 0.6, RED, true);
        windows(lamp, -14, 1.2, 5.4, 7, 1.7);
        lamp(33, 3.4, 5, 0.32, '#cfe6ff', true);
        lamp(27, -3, 5.4, 0.26, '#cfe6ff', true);
    },

    // Cashfree Payments: a checkpoint with three gates across one lane.
    'job-cashfree-payments'(put, lamp) {
        for (const x of [-26, 0, 26]) {
            for (const s of [-1, 1]) {
                put('truss', x, s * 13, 0, {});
                put('truss', x, 0, s * 11.5, { rx: Q, s: 1.05 });
            }
            for (const y of [-1, 1]) for (const z of [-1, 1]) put('node3', x, y * 13, z * 12, { s: 0.85 });
            lamp(x, 17.6, 0, 0.6, RED, true);
            for (const z of [-8, 8]) lamp(x, 8.9, z, [0.3, 0.16, 3], WARM);
        }
        girder(put, 4, 0, 17.5, -11, 'x');
        girder(put, 4, 0, -17.5, -11, 'x');
        put('halo', -13, 21, -11, { ry: Q });
        put('ihab', -4.5, 21, -11, { ry: Q });
        put('lab', 6, 21, -11);
        put('cupola', 6, 18, -8.4, { rx: Q });
        put('columbus', 14, 21, -11, { ry: Q });
        put('array', -34, 26, -14, { rz: 0.2 });
        put('array', 36, 27, -14, { rz: -0.15 });
        put('relay', 4, -26, -14, { s: 0.6, ry: 0.4 });
        put('radiator', -14, -24, -12);
        windows(lamp, 0, 21.6, -8.3, 12, 2.1);
    },

    // Moresand: the old station still docked to the one replacing it.
    'job-moresand-technologies'(put, lamp) {
        const old = { tint: RUST };
        put('zvezda', -30, -6, -8, { ry: 0.5, s: 1.2, ...old });
        put('mlm', -34, 11, -10, { ry: 1.9, s: 1.1, ...old });
        put('zarya', -20, -10, 2, { ry: 0.9, s: 1.2, ...old });
        put('truss', -26, 3, -5, { ry: 0.6, rz: 0.12, ...old });
        put('truss', -38, 1, -16, { ry: 0.9, rz: 0.3, ...old });
        put('radiator', -46, 6, -10, { ry: 1.1, rz: 0.2, ...old });
        put('tower', -28, -15, -6, { rz: 2.9, ...old });
        put('crate', -21, 5, 4, { rx: 0.7, ...old });
        put('crate3', -18, 8, 6, { rz: 0.5, ...old });
        // New
        girder(put, 3, 17, 0, -4, 'x');
        put('halo', 5, 8, -4, { ry: Q });
        put('ihab', 13.4, 8, -4, { ry: Q });
        put('node', 21.5, 8, -4);
        put('lab', 30, 8, -4);
        put('hangar', 21.5, 14, -4);
        put('jem', 21.5, 8, 5, { s: 0.95 });
        put('bus', 10, -8, -4);
        put('irosa', 14, 24, -10, { rz: Q });
        put('irosa', 24, 24, -10, { rz: Q });
        put('irosa', 34, 24, -10, { rz: Q });
        put('radiator', 26, -14, -6, { ry: 0.3 });
        put('dish', 38, 16, -2, { s: 0.3, rx: 0.9, ry: 0.7 });
        // The bridge between them
        put('boom', -9, 1, 0, { ry: Q });
        put('boom', -9, 4, 0, { ry: Q });
        put('port', -1, 2.4, 0, { s: 1.8 });
        windows(lamp, 12, 9, -1.1, 8, 1.5);
        windows(lamp, 30, 8.8, -1.4, 5, 1.5);
        for (let i = 0; i < 5; i++) lamp(-16 + i * 3.4, 5.2, 0, [1.6, 0.1, 0.1], WARM);
        lamp(-34, 21, -10, 0.5, RED, true);
        lamp(40, 24, -4, 0.5, COOL, true);
    },

    // Tata 1mg: one spine, many bays, parcels always moving.
    'job-tata-1mg'(put, lamp) {
        girder(put, 5, 0, 0, -4, 'x');
        ['columbus', 'pmm', 'jem', 'columbus', 'pmm', 'jem'].forEach((part, i) => {
            const x = -31 + i * 12.4;
            const flat = part === 'pmm' ? Q : 0;
            put('node3', x, 8.4, -4, { rx: Q });
            put(part, x, 16.6, -4, { rx: Q, ry: flat });
            put('rack', x, -7.6, -2.4);
            put('rack', x, -13.4, -2.4);
            for (let k = 0; k < 4; k++)
                put(k % 2 ? 'crate' : 'crate2', x + (k - 1.5) * 1.5, -10 - (k % 3) * 3, 0.6, { s: 1.1 });
            lamp(x, 11.8, -1, [1.6, 0.12, 0.2], WARM);
            lamp(x, -4.9, 0, [3.6, 0.12, 0.16], COOL);
        });
        put('tower', 0, 7, 4);
        put('habitat', 1, 15, 6, { ry: 0.3 });
        put('array', -46, 14, -10, { rz: 1.2 });
        put('array', 47, 14, -10, { rz: -1.2 });
        put('radiator', -44, -10, -8, { ry: 0.2 });
        put('radiator', 44, -10, -8, { ry: Math.PI });
        put('hangar', 40, 3, 2, { s: 1.3 });
        put('lock', -40, 3, 2, { s: 1.2 });
        lamp(-60, 30, -10, 0.6, RED, true);
        lamp(60, 30, -10, 0.6, RED, true);
    },

    // o9 Solutions: survey masts among the asteroids.
    'job-o9-solutions'(put, lamp) {
        [
            [-24, 3, -8],
            [-8, 4, -14],
            [8, 3, -10],
            [24, 2, -4],
        ].forEach(([x, n, z], i) => {
            girder(put, n, x, (n - 3) * 7.5, z, 'y');
            put('port', x, (n - 3) * 7.5 + n * 7.6 + 0.6, z, { rz: Q, s: 2 });
            put('dish', x, (n - 3) * 7.5 + n * 7.6 + 5, z, { s: 0.26, rx: 0.8, ry: i * 1.4 });
            put('pallet', x + 3.6, -4 + i * 3, z + 2, { rz: Q });
            put('pallet', x + 3.6, -14 + i * 4, z + 2, { rz: Q });
            lamp(x, (n - 3) * 7.5 + n * 7.6 + 10.6, z, 0.5, RED, true);
            for (let k = 0; k < n * 3; k++)
                lamp(x + 1.6, (n - 3) * 7.5 + (k - n * 1.5 + 0.5) * 5, z + 4.3, 0.18, WARM);
        });
        girder(put, 3, 0, -20, -8, 'x');
        put('habitat', -5, -14, -3, { ry: 0.2, s: 1.1 });
        put('bus', 10, -13, -2, { ry: 0.6 });
        put('lab', -19, -14, 2, { ry: 0.3 });
        put('probe', 14, 14, 12, { ry: 0.7, rz: 0.2 });
        put('probe', -34, 16, 8, { ry: 2.4, rz: -0.3 });
        put('irosa', 32, -14, -8, { rz: 0.3 });
        windows(lamp, -19, -13.2, 4.8, 5, 1.6);
    },

    // IIIT Lucknow: an observatory on the ground of a small moon, about 6 m below the middle of the place.
    'job-iiit-lucknow'(put, lamp) {
        put('dish', 0, 10, -8, { s: 0.92, ry: 0.5 });
        put('dish', -34, 1, -34, { s: 0.5, ry: 0.5 });
        put('dish', -50, -2, -48, { s: 0.5, ry: 0.5 });
        put('habitat', -18, -3.6, 8, { ry: 0.5, s: 1.15 });
        put('habitat', -27, -4, 0, { ry: 1.4 });
        put('jem', -12, -3.4, 0, { ry: 0.9 });
        put('rover', 9, -4.4, 16, { ry: 2.2 });
        put('crate', -8, -4.8, 14);
        put('crate2', -6, -5.1, 15, { ry: 0.8 });
        put('crate3', -9, -5, 17, { ry: 0.3 });
        put('truss', 17, 0, -12, { rx: Q });
        put('irosa', 17, 9, -12, { ry: 0.6 });
        put('cabinet', -3, -5, 12, { s: 1.8 });
        windows(lamp, -17, -2.8, 11.4, 4, 1.6, -0.8);
        for (let i = 0; i < 8; i++) lamp(4 + i * 1.4, -5.6, 26 - i * 5, 0.16, WARM);
        lamp(0, 27.6, -8, 0.5, RED, true);
        lamp(17, 8, -12, 0.3, RED, true);
    },

    // Eidos: a sender and a receiver with a line between them.
    'project-eidos'(put, lamp) {
        put('lab', -26, 0, 0);
        put('node', -18.6, 0, 0);
        put('port', -14.6, 0, 0, { s: 1.8 });
        put('hangar', -26, 6.4, 0);
        put('irosa', -30, 17, -4, { rz: Q });
        put('irosa', -22, 17, -4, { rz: Q });
        put('node3', 18, 0, 0, { ry: Q });
        put('port', 14.4, 0, 0, { s: 1.8 });
        put('halo', 25, 0, 0, { ry: Q });
        put('tower', 25, 7, 0);
        put('radiator', 30, -8, -5);
        put('radiator', -34, -8, -5, { ry: Math.PI });
        put('dish', 25, 15, 0, { s: 0.22, rx: 0.7, ry: 1 });
        windows(lamp, -26, 0.6, 2.6, 5, 1.6);
        windows(lamp, 25, 0.8, 2.9, 4, 1.6);
        lamp(-26, 28, -4, 0.35, RED, true);
        lamp(25, 20, 0, 0.35, RED, true);
    },

    // MCP UI studio: versions dock side by side on one spine.
    'project-mcp-ui'(put, lamp) {
        girder(put, 3, 0, -3, -3, 'x');
        put('spine', -26, -2, -3, { ry: Q, s: 0.8 });
        put('halo', -26, 5, -2);
        put('cupola', -26, 9, -2);
        put('node', 26, -2, -3);
        put('wing', -27, -26, -8, { ry: Q, s: 0.8 });
        put('radiator', 26, -10, -6, { ry: 0.3 });
        put('array', 6, -14, -10, { rz: 0.03 });
        for (let i = 0; i < 6; i++) put('port', -15 + i * 6, 1.6, -3, { rz: Q, s: 1.5 });
        windows(lamp, -26, 5.6, 2.2, 3, 1.1);
        lamp(-26, 11, -2, 0.35, RED, true);
    },

    // Spatial: nine frames on a rail and a scanner that measures them.
    'project-spatial'(put, lamp) {
        girder(put, 3, 0, -11, 0, 'x');
        for (let i = 0; i < 9; i++) put('node3', -20 + i * 5, -5, 0, { rx: Q, s: 0.55 });
        put('bus', -28, -8, 0, { ry: Q });
        put('lab', 27, -10, 0);
        put('cupola', 27, -6.8, 0);
        put('array', 0, -22, -6);
        put('radiator', -36, -14, -6, { ry: Math.PI });
        lamp(-28, -4, 0, 0.35, RED, true);
        windows(lamp, 27, -9.4, 2.6, 5, 1.5);
    },

    // Sidecar: a telescope and the picture it sends.
    'project-sidecar'(put, lamp) {
        put('telescope', -20, 9, -10, { s: 2, ry: 0.7, rz: 0.35 });
        put('bus', -24, -5, -8, { ry: 0.6, s: 1.1 });
        put('truss', -21, 1, -9, { rx: 1.1, s: 0.8 });
        girder(put, 2, 4, -10, -3, 'x');
        for (const x of [-7.4, 11.4]) {
            put('truss', x, 0, -2.4, { rx: Q, s: 1.1 });
            put('node3', x, -9, -2.4, { s: 0.7 });
            put('node3', x, 9, -2.4, { s: 0.7 });
        }
        put('truss', 2, 9, -2.8, { ry: Q });
        put('irosa', -34, -10, -12, { rz: 0.3 });
        lamp(-7.4, 11.2, -2, 0.3, RED, true);
        lamp(11.4, 11.2, -2, 0.3, RED, true);
    },

    // Video Light Sync: a wall of picture and the lamps that follow it.
    'project-video-light-sync'(put, lamp) {
        girder(put, 2, 0, -9.6, -3, 'x');
        girder(put, 2, 0, 10.4, -3, 'x');
        for (const s of [-1, 1]) {
            put('truss', s * 14, 0, -3, { rx: Q, s: 1.2 });
            put('boom', s * 21, 0, 2, { rx: Q });
            put('port', s * 21, 9, 2, { rz: Q, s: 0.9 });
            put('port', s * 21, -9, 2, { rz: Q, s: 0.9 });
        }
        put('hangar', 0, -15, -4);
        put('lab', -9, -15, -4);
        put('radiator', 14, -16, -6);
        windows(lamp, -9, -14.4, -1.4, 5, 1.5);
    },

    // The archive: five cores on one long platform, planned around the middle one.
    'skills-performance'(put, lamp) {
        for (const z of [-3.6, 5]) girder(put, 6, 0, -8.4, z - 3, 'x');
        for (const x of [-38, 38]) {
            put('tower', x, -2, -2);
            put('dish', x, 9, -3, { s: 0.34, rx: 0.8, ry: x > 0 ? 0.6 : -0.6 });
            put('array', x * 1.6, -8, -4);
        }
        for (const x of [-22.5, -7.5, 7.5, 22.5]) {
            put('cabinet', x, -3.9, -4, { s: 2 });
            put('rack', x, -1.6, -8);
            lamp(x, -4.2, 3.4, [5, 0.08, 0.1], COOL);
        }
        put('halo', -14, -14.6, -2, { ry: Q });
        put('ihab', -5, -14.6, -2, { ry: Q });
        put('columbus', 4, -14.6, -2, { ry: Q });
        put('zvezda', 22, -15, -3, { ry: Q });
        windows(lamp, -6, -14, 1, 12, 1.7);
        lamp(-38, 15, -3, 0.35, RED, true);
        lamp(38, 15, -3, 0.35, RED, true);
    },

    // Contact: the relay that carries messages out.
    contact(put, lamp) {
        put('bigdish', 0, 8, -6, { s: 0.5, rx: 0.75, ry: 0.5 });
        put('tower', 0, -10, -4, { s: 1.4 });
        put('joint', 0, -18, -4, { rx: Q, s: 1.3 });
        put('lab', -8, -20, -4);
        put('node', 1, -20, -4);
        put('pmm', 9.5, -20, -4);
        for (const s of [-1, 1]) {
            girder(put, 1, s * 21, -20, -4, 'x');
            put('array', s * 48, -20, -4);
            lamp(s * 68, -20, -4, 0.6, RED, true);
        }
        put('dish', -17, -10, -2, { s: 0.3, rx: 0.6, ry: 1.2 });
        put('dish', 17, -10, -2, { s: 0.3, rx: 0.9, ry: -0.8 });
        windows(lamp, 0, -19.3, -1.2, 12, 1.8);
    },
};
