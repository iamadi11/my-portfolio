/** Local teaching models, never remote APIs or measurements of this browser. */
export type InstrumentId = 'eidos' | 'mcp-ui' | 'spatial' | 'sidecar' | 'video-light-sync';
export type InstrumentAction =
    | 'write'
    | 'network'
    | 'edit'
    | 'publish'
    | 'normal'
    | 'long'
    | 'preview'
    | 'full'
    | 'dispatch'
    | 'reset';
export type InstrumentState = {
    online: boolean;
    next: number;
    pending: number[];
    accepted: number[];
    version: number;
    draft: boolean;
    samples: number[];
    race: 'idle' | 'preview' | 'full';
    load: number;
    luminance: number;
    dispatches: number;
};
export const FRAME_THRESHOLD = 2 * (1000 / 60);
export const newInstrument = (): InstrumentState => ({
    online: false,
    next: 1,
    pending: [],
    accepted: [],
    version: 1,
    draft: false,
    samples: [],
    race: 'idle',
    load: 0,
    luminance: 0,
    dispatches: 0,
});
export function instrumentEvent(s: InstrumentState, action: InstrumentAction): InstrumentState {
    switch (action) {
        case 'reset':
            return newInstrument();
        case 'write':
            return s.next > 6
                ? s
                : {
                      ...s,
                      next: s.next + 1,
                      pending: s.online ? s.pending : [...s.pending, s.next],
                      accepted: s.online ? [...s.accepted, s.next] : s.accepted,
                  };
        case 'network':
            return s.online
                ? { ...s, online: false }
                : { ...s, online: true, accepted: [...s.accepted, ...s.pending], pending: [] };
        case 'edit':
            return { ...s, draft: true };
        case 'publish':
            return s.draft ? { ...s, version: s.version + 1, draft: false } : s;
        case 'normal':
            return { ...s, samples: [...s.samples.slice(-7), 16] };
        case 'long':
            return { ...s, samples: [...s.samples.slice(-7), 48] };
        case 'preview':
            return { ...s, race: 'preview', load: s.load + 1 };
        case 'full':
            return { ...s, race: 'full', load: s.load + 1 };
        case 'dispatch':
            return { ...s, luminance: [0.25, 0.7, 0.45][s.dispatches % 3], dispatches: s.dispatches + 1 };
    }
    return s;
}
/** Full quality is terminal: an arriving preview must never downgrade it. */
export function imageArrival(
    current: 'empty' | 'preview' | 'full',
    arrival: 'preview' | 'full'
): 'preview' | 'full' {
    return current === 'full' || arrival === 'full' ? 'full' : 'preview';
}
/** Each action is a new synthetic load with an empty display; arrivals within it are monotone. */
export function imageScenario(first: 'preview' | 'full'): { at: number; display: 'preview' | 'full' }[] {
    let displayed: 'empty' | 'preview' | 'full' = 'empty';
    return [first, first === 'preview' ? 'full' : 'preview'].map((arrival, i) => {
        displayed = imageArrival(displayed, arrival as 'preview' | 'full');
        return { at: i === 0 ? 0.55 : 1.05, display: displayed };
    });
}
export const frameDrops = (samples: number[]): number => samples.filter((ms) => ms > FRAME_THRESHOLD).length;
export const transportCommands = (s: InstrumentState): { tcp: number; udp: number } => ({
    tcp: s.luminance,
    udp: s.luminance,
});
export function instrumentReadout(id: InstrumentId, s: InstrumentState): string {
    switch (id) {
        case 'eidos':
            return `${s.online ? 'Connected' : 'Offline'} · ${s.pending.length} pending · ${s.accepted.length} accepted${s.next > 1 ? ` · W01–W${String(s.next - 1).padStart(2, '0')}${s.next > 6 ? ' · Six-card capacity' : ''}` : ''}`;
        case 'mcp-ui':
            return `Pinned v1 · Live v${s.version}${s.draft ? ` · Preview v${s.version + 1}` : ''}`;
        case 'spatial':
            return `${s.samples.length} recent synthetic samples (up to 8) · ${frameDrops(s.samples)} long-gap warnings${s.samples.length ? ` · Last ${s.samples.at(-1)} ms` : ''}`;
        case 'sidecar':
            return s.race === 'idle'
                ? 'Both fetch lanes ready'
                : s.race === 'preview'
                  ? `Load ${s.load} · Preview first → full image · Full quality retained`
                  : `Load ${s.load} · Full image first · Late preview ignored`;
        case 'video-light-sync':
            return s.dispatches
                ? `Sample ${Math.round(s.luminance * 100)}% · TCP command dispatched · UDP command dispatched`
                : 'Synthetic sample ready · No commands dispatched';
    }
    return 'Ready';
}
