/** Actual box volumes used to build the SVG, not test stand-ins. */
import type { InstrumentId } from '@/lib/project-instruments';

export type Part = {
    id: string;
    name: string;
    x: number;
    y: number;
    z: number;
    w: number;
    d: number;
    h: number;
    moving?: string;
};

export function instrumentParts(id: InstrumentId): Part[] {
    const parts: Part[] = [];
    const add = (
        name: string,
        x: number,
        y: number,
        z: number,
        w: number,
        d: number,
        h: number,
        moving?: string
    ): void => {
        parts.push({ id: `${name}-${parts.length}`, name, x, y, z, w, d, h, moving });
    };
    // Every device sits on four feet. Fasteners are mounted on the base, not random decoration.
    for (const x of [-144, 132]) for (const y of [-57, 45]) add('foot', x, y, -9, 12, 12, 9);
    add('bedplate', -153, -65, 0, 306, 130, 8);
    add('inset', -148, -60, 8, 296, 120, 2);
    for (const x of [-142, 138])
        for (const y of [-54, 50]) {
            add('screw-seat', x, y, 10, 5, 5, 1);
            add('screw', x + 1.5, y + 1.5, 11, 2, 2, 1);
        }
    if (id === 'eidos') {
        // Six independent parallel lanes. Cards never merge or cross another card's path.
        for (let i = 0; i < 6; i++) {
            const y = -47 + i * 18;
            add('lane-deck', -128, y - 3, 10, 254, 18, 5);
            add('lane-guide', -128, y - 3, 15, 254, 2, 4);
            add('lane-guide', -128, y + 13, 15, 254, 2, 4);
            add('card', -117, y, 15, 22, 10, 3, `write-${i + 1}`);
            add('key-tab', -112, y + 10, 16, 7, 2, 1, `write-${i + 1}`);
        }
        add('receiver-end', 126, -54, 10, 4, 112, 14);
        for (const y of [-63, 56]) add('gate-guide', 14, y, 10, 7, 7, 70);
        for (let i = 0; i < 6; i++) add('gate-tooth', 13, -48 + i * 18, 15, 9, 14, 13, 'gate');
        add('gate-bar', 13, -56, 28, 9, 112, 5, 'gate');
        add('gate-crossbar', 12, -63, 80, 11, 126, 6);
    } else if (id === 'mcp-ui') {
        // Publication press: guided platen, type bed, archive, independent output windows.
        add('press-bed', -34, -36, 10, 76, 62, 12);
        for (const x of [-35, 35]) for (const y of [-35, 22]) add('press-post', x, y, 22, 6, 6, 82);
        // Four real bearing blocks leave a through-hole for the translating shaft.
        add('press-head-left', -39, -39, 104, 36, 72, 12);
        add('press-head-right', 11, -39, 104, 34, 72, 12);
        add('press-head-back', -3, -39, 104, 14, 31, 12);
        add('press-head-front', -3, 6, 104, 14, 27, 12);
        add('ram', -3, -8, 67, 14, 14, 74, 'press');
        add('platen', -28, -28, 61, 62, 50, 6, 'press');
        for (let i = 0; i < 6; i++)
            add('preview-type', -22 + (i % 3) * 17, -20 + Math.floor(i / 3) * 22, 23, 12, 15, 4, 'preview');
        for (const [name, x] of [
            ['pinned', -119],
            ['live', 71],
        ] as const) {
            add(`${name}-mount`, x, -20, 10, 49, 39, 5);
            add(`${name}-stand`, x + 19, -7, 15, 10, 10, 18);
            add(`${name}-frame`, x, -14, 33, 49, 8, 47);
            add(`${name}-window`, x + 4, -5, 37, 41, 2, 39, name);
            for (let i = 0; i < 4; i++)
                add(`${name}-scanline`, x + 9, -2.9, 42 + i * 8, i % 2 ? 23 : 30, 1, 2, name);
        }
        for (let i = 0; i < 5; i++) {
            add('archive-slot', -65 + i * 24, 39, 10, 20, 14, 2);
            add('archive-cartridge', -62 + i * 24, 41, 12, 14, 9, 12);
        }
    } else if (id === 'spatial') {
        // A strip-chart recorder, with supported paper deck and a sliding sample stylus.
        add('paper-deck', -125, -38, 10, 250, 75, 9);
        add('paper', -112, -32, 19, 224, 62, 1);
        for (const x of [-126, 113]) {
            add('roller-block', x, -38, 19, 13, 75, 10);
            for (let i = 0; i < 8; i++) add('feed-tooth', x + 2, -34 + i * 9, 29, 8, 3, 2);
        }
        for (const y of [-49, 42]) add('carriage-rail', -124, y, 15, 248, 5, 6);
        add('stylus-bridge', -98, -49, 21, 9, 96, 7, 'stylus');
        add('stylus-head', -105, -4, 28, 23, 15, 16, 'stylus');
        add('stylus-tip', -96, 1, 20, 4, 4, 1, 'stylus');
        // Pigment on paper: one world unit per synthetic millisecond, never screen-space distortion.
        for (let i = 0; i < 8; i++) {
            add('sample-mark', -89 + i * 25, 8, 20, 9, 16, 0.01, `sample-${i}-normal`);
            add('sample-mark', -89 + i * 25, -24, 20, 9, 48, 0.01, `sample-${i}-long`);
        }
        add('threshold-rule', -112, 24 - (1000 / 60) * 2, 20, 224, 0.5, 0.01);
        add('control-block', -45, 49, 10, 90, 10, 9);
        for (let i = 0; i < 10; i++) add('control-notch', -40 + i * 8, 49, 19, 3, 10, 1);
    } else if (id === 'sidecar') {
        // Two independent feeders aimed at one mounted image gate, never a serial four-stage pipe.
        for (const y of [-48, 22]) {
            add('feeder-floor', -134, y, 10, 278, 32, 5);
            for (const dy of [-3, 31]) add('feeder-guide', -134, y + dy, 15, 278, 3, 7);
            for (let i = 0; i < 14; i++) add('feed-roller', -128 + i * 20, y + 2, 15, 4, 26, 4);
        }
        add('preview-sheet', -116, -43, 19, 39, 23, 2, 'preview-feed');
        add('full-sheet', -116, 27, 19, 39, 23, 2, 'full-feed');
        add('screen-base', 47, -29, 10, 88, 58, 6);
        for (const x of [56, 116]) add('screen-support', x, -5, 16, 8, 10, 24);
        add('image-frame', 45, -13, 40, 91, 9, 64);
        add('image-back', 50, -3, 45, 81, 1, 54);
        for (let row = 0; row < 3; row++)
            for (let col = 0; col < 4; col++)
                add('image-tile', 53 + col * 19, -1, 48 + row * 16, 17, 1, 14, 'image');
    } else {
        // Capture monitor, local controller, distinct lamp and LED strip on two terminal tracks.
        add('monitor-foot', -132, -37, 10, 55, 30, 5);
        add('monitor-stand', -111, -28, 15, 12, 10, 20);
        add('monitor', -138, -32, 35, 70, 8, 58);
        add('capture-window', -133, -23, 40, 60, 1, 48, 'capture');
        for (let i = 0; i < 6; i++) add('monitor-rib', -131 + i * 10, -30, 93, 3, 5, 1);
        add('hub', -35, -24, 10, 60, 47, 24);
        add('hub-lid', -36, -25, 34, 62, 49, 3);
        for (let i = 0; i < 8; i++) add('hub-vent', -30 + i * 7, -16, 37, 2, 26, 1);
        for (const y of [-40, 40]) {
            add('transport-track', 26, y, 10, 92, 5, 3);
            add('terminal-contact', 108, y - 2, 13, 10, 9, 4, y < 0 ? 'tcp' : 'udp');
        }
        add('lamp-foot', 75, -59, 13, 50, 28, 5);
        add('lamp-stem', 97, -49, 18, 6, 6, 48);
        add('lamp-head', 78, -56, 66, 44, 20, 24);
        add('lamp-diffuser', 81, -35, 69, 38, 1, 17, 'lamp');
        add('strip-bed', 62, 22, 13, 75, 14, 5);
        for (let i = 0; i < 9; i++) add('LED', 65 + i * 8, 25, 18, 5, 8, 3, 'strip');
        add('capture-track', -70, -8, 10, 35, 5, 3);
    }
    return parts;
}
