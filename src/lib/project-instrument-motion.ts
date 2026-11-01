import type { InstrumentAction, InstrumentId, InstrumentState } from './project-instruments';

export type WorldVector = [number, number, number];
export type MotionTrack = {
    mechanism: string;
    from: WorldVector;
    to: WorldVector;
    start: number;
    duration: number;
};
const ZERO: WorldVector = [0, 0, 0];
export function instrumentTracks(
    id: InstrumentId,
    previous: InstrumentState,
    next: InstrumentState,
    action: InstrumentAction
): MotionTrack[] {
    const tracks: MotionTrack[] = [];
    const add = (mechanism: string, from: WorldVector, to: WorldVector, start = 0, duration = 0.55): void => {
        tracks.push({ mechanism, from, to, start, duration });
    };
    if (id === 'eidos') {
        add('gate', previous.online ? [0, 0, 34] : ZERO, next.online ? [0, 0, 34] : ZERO, 0, 0.3);
        for (let n = 1; n <= 6; n++) {
            const endpoint: WorldVector = [202, 0, 0];
            add(
                `write-${n}`,
                previous.accepted.includes(n) ? endpoint : ZERO,
                next.accepted.includes(n) ? endpoint : ZERO,
                0.35 + (n - 1) * 0.025,
                0.65
            );
        }
    } else if (id === 'mcp-ui' && action === 'publish' && previous.draft) {
        add('press', ZERO, [0, 0, -24], 0.3, 0.3);
        add('press', [0, 0, -24], ZERO, 0.6, 0.3);
    } else if (id === 'spatial') {
        add(
            'stylus',
            [Math.max(0, previous.samples.length - 1) * 25, 0, 0],
            [Math.max(0, next.samples.length - 1) * 25, 0, 0]
        );
    } else if (id === 'sidecar') {
        for (const item of ['preview', 'full'] as const)
            add(
                `${item}-feed`,
                ZERO,
                next.race === 'idle' ? ZERO : [140, 0, 0],
                0,
                item === next.race ? 0.55 : 1.05
            );
    }
    // Reset clears the local illustration; it is not a physical reverse-delivery simulation.
    return action === 'reset' ? tracks.map((track) => ({ ...track, start: 0, duration: 0 })) : tracks;
}
/** Matches power2.inOut, including exact endpoints; used by geometric sample checks. */
export function trackVector(track: MotionTrack, time: number): WorldVector {
    if (track.duration === 0) return time >= track.start ? track.to : track.from;
    const p = Math.min(1, Math.max(0, (time - track.start) / track.duration));
    const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    return track.from.map((v, axis) => v + (track.to[axis] - v) * eased) as WorldVector;
}

export const INSTRUMENT_PROJECTION = {
    origin: [310, 230] as [number, number],
    scale: 1.25,
    azimuth: 43,
    elevation: 30,
};
/** Screen translation from the same orthographic camera used by the SVG solids. */
export function projectMotionVector([x, y, z]: WorldVector): [number, number] {
    const a = (INSTRUMENT_PROJECTION.azimuth * Math.PI) / 180,
        e = (INSTRUMENT_PROJECTION.elevation * Math.PI) / 180;
    const k = INSTRUMENT_PROJECTION.scale * Math.sqrt(1.6);
    return [
        (x * Math.sin(a) - y * Math.cos(a)) * k,
        ((x * Math.cos(a) + y * Math.sin(a)) * Math.sin(e) - z * Math.cos(e)) * k,
    ];
}

/** Visibility of literal moving subjects; the client and geometric audit share this mask. */
export function visibleMechanism(mechanism: string | undefined, state: InstrumentState): boolean {
    if (!mechanism) return true;
    const write = /^write-(\d+)$/.exec(mechanism);
    if (write) return Number(write[1]) < state.next;
    const mark = /^sample-(\d+)-(normal|long)$/.exec(mechanism);
    if (mark)
        return (
            Number(mark[1]) < state.samples.length &&
            (state.samples[Number(mark[1])] === 48 ? 'long' : 'normal') === mark[2]
        );
    return true;
}
