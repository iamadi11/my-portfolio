/** Typed door to the Blood simulation (`blood/game/game.blood`). */
import chart from '../chart.json';

type Exports = {
    memory: WebAssembly.Memory;
    blood_alloc(size: number, align: number): number;
    __wasm_call_ctors?(): void;
    game_init(): bigint;
    game_step(h: bigint, dt: number, input: number, inputLen: number, out: number, outLen: number): number;
    game_lens(r: number, out: number, len: number): number;
    game_rocks(out: number, len: number): number;
    game_rock_shape(kind: number, dirs: number, dirsLen: number, out: number, outLen: number): number;
};

export const { places, zones, worlds, rs, disc } = chart;
export type Place = (typeof places)[number];

export const EVENT = {
    thrust: 1,
    use: 2,
    open: 4,
    close: 8,
    trip: 16,
    warn: 32,
    found: 64,
    fell: 128,
    all: 256,
    arrived: 512,
    bump: 1024,
} as const;

// prettier-ignore
/** Offsets into the frame, in the order `frame()` writes them. */
const NAMES = [
    'eyeX', 'eyeY', 'eyeZ', 'fwdX', 'fwdY', 'fwdZ', 'upX', 'upY', 'upZ', 'fov',
    'speed', 'rush', 'near', 'active', 'target', 'fade', 'title', 'intro',
    'events', 'quality', 'found', 'foundN', 'heat', 'hover', 'light',
    'cut', 'waiting', 'applied', 'ignored',
    'rule', 'versions', 'live', 'press', 'overloaded', 'scan', 'warning',
    'picture', 'previewFirst', 'screenHue', 'lampHue', 'signal', 'clock', 'result', 'shown',
] as const;
type Name = (typeof NAMES)[number];
export const F = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Name, number>;

export const DRAWERS = NAMES.length;
export const FRAME_BARS = DRAWERS + 5;
export const PARCELS = FRAME_BARS + 9;
export const PARCEL_N = 6;
/** Four floats for every place: screen x, screen y, distance, state. */
export const MARKS = PARCELS + PARCEL_N * 3;
const LENGTH = MARKS + places.length * 4;
const INPUTS = 20;
const ROCKS = 900 * 8;

export type Input = {
    /** Thrust, -1 to 1 each. */
    right: number;
    ahead: number;
    rise: number;
    run: boolean;
    /** Radians turned since the last frame. */
    lookX: number;
    lookY: number;
    use: boolean;
    close: boolean;
    /** Place index, 100 + zone index, or -1. */
    go: number;
    /** Pointer on screen, -1 to 1, y up. */
    point: { x: number; y: number; click: boolean } | null;
    playing: boolean;
    aspect: number;
    calm: boolean;
    frameMs: number;
    /** Vertical field of view, radians. */
    fov: number;
    /** Ends the opening. */
    skip: boolean;
    /** Places found on an earlier visit, as bits, or -1. */
    known: number;
    /** The visitor is reading: nothing drifts. */
    still: boolean;
};

export type Sim = Awaited<ReturnType<typeof loadSim>>;

export async function loadSim(bytes: BufferSource) {
    const { instance } = await WebAssembly.instantiate(bytes, {});
    const wasm = instance.exports as unknown as Exports;
    wasm.__wasm_call_ctors?.();
    const alloc = (n: number) => wasm.blood_alloc(n * 4, 16) >>> 0;
    // One reusable buffer, kept for the largest request so far.
    let scratch = 0;
    let room = 0;
    const borrow = (n: number) => {
        if (n > room) [scratch, room] = [alloc(n), n];
        return scratch;
    };
    // Growing wasm memory detaches old views, so make them after the call that may grow it.
    const view = (ptr: number, n: number) => new Float32Array(wasm.memory.buffer, ptr, n);

    const inPtr = alloc(INPUTS);
    const outPtr = alloc(LENGTH);
    const handle = wasm.game_init();
    let input = view(inPtr, INPUTS);
    let frame = view(outPtr, LENGTH);

    return {
        /** Advances by `dt` seconds. The returned frame is overwritten by the next step. */
        step(dt: number, i: Input): Float32Array {
            if (input.buffer !== wasm.memory.buffer) input = view(inPtr, INPUTS);
            input.set([
                i.right,
                i.ahead,
                i.rise,
                +i.run,
                i.lookX,
                i.lookY,
                +i.use,
                +i.close,
                i.go,
                i.point ? 1 + +i.point.click : 0,
                i.point?.x ?? 0,
                i.point?.y ?? 0,
                +i.playing,
                i.aspect,
                +i.calm,
                i.frameMs,
                i.fov,
                +i.skip,
                i.known,
                +i.still,
            ]);
            if (wasm.game_step(handle, dt, inPtr, INPUTS, outPtr, LENGTH) !== LENGTH)
                throw new Error('The simulation and the renderer disagree on the frame');
            if (frame.buffer !== wasm.memory.buffer) frame = view(outPtr, LENGTH);
            return frame;
        },
        /** Light paths for an eye `r` Schwarzschild radii from the hole, into the lens table. */
        trace(r: number, into: Float32Array) {
            const ptr = borrow(into.length);
            const n = wasm.game_lens(r, ptr, into.length);
            if (!n) throw new Error(`No light paths for ${r} radii and ${into.length} floats`);
            into.set(view(ptr, n));
        },
        /** Eight floats a rock: x, y, z, radius, spin axis yaw and pitch, spin rate, shape. */
        rocks(): Float32Array {
            const ptr = borrow(ROCKS);
            const n = wasm.game_rocks(ptr, ROCKS);
            return view(ptr, n * 8).slice();
        },
        /** Surface radius along each direction (three floats each). Shapes 0-5 are asteroids, 6 is the moon. */
        rockShape(kind: number, dirs: Float32Array): Float32Array {
            const n = dirs.length / 3;
            const ptr = borrow(n * 4);
            const out = ptr + dirs.length * 4;
            view(ptr, dirs.length).set(dirs);
            if (wasm.game_rock_shape(kind, ptr, dirs.length, out, n) !== n)
                throw new Error(`No rock shape ${kind}`);
            return view(out, n).slice();
        },
    };
}
