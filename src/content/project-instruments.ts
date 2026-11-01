import type { InstrumentAction, InstrumentId } from '@/lib/project-instruments';

/** Technical captions restate the pinned public-source records in portfolio-animation-audit-2026-10-30.md. */
export const INSTRUMENTS: Record<
    InstrumentId,
    {
        title: string;
        question: string;
        mechanism: string;
        boundary: string;
        legend: string[];
        actions: [InstrumentAction, string][];
    }
> = {
    eidos: {
        title: 'The keyed journal',
        question: 'Keep the intent. Retry the same identity.',
        mechanism:
            'Writes wait in a durable client queue when connectivity is unreliable. Replay retains the operation key so a cooperating API can deduplicate it.',
        boundary:
            'Paper cards, independent guide lanes and the gate are a physical metaphor; lane positions do not specify Eidos replay ordering. This local model is memory only; Eidos uses IndexedDB. Server deduplication requires an API contract, not an exactly-once transport guarantee.',
        legend: [
            'Left: six independent journal lanes',
            'Gate: network connection',
            'Right: matching receiver lanes',
        ],
        actions: [
            ['write', 'Add write'],
            ['network', 'Reconnect & replay'],
        ],
    },
    'mcp-ui': {
        title: 'The publication press',
        question: 'A live embed can move. A pinned version stays.',
        mechanism:
            'A chat request becomes a preview, then a published widget version. The live embed resolves the latest publication; a version query preserves a specific artifact.',
        boundary:
            'The press is a publishing metaphor. Versions here are a local teaching model, not generated UI or remote writes. Redis and MongoDB storage depend on configuration.',
        legend: ['Left window: pinned v1', 'Centre: preview and press', 'Right window: live version'],
        actions: [
            ['edit', 'Prepare next preview'],
            ['publish', 'Publish preview'],
        ],
    },
    spatial: {
        title: 'The frame recorder',
        question: 'Observe the gap before guessing the cause.',
        mechanism:
            'The development adapter flags intervals greater than twice its assumed 60 Hz frame baseline. That signal helps locate patterns to investigate; it does not establish a measured FPS score.',
        boundary:
            'The recorder and samples are illustrative. 16 ms and 48 ms are synthetic intervals; the rule is strictly greater than 33⅓ ms. Browser memory is optional and is not measured here.',
        legend: [
            'Paper: recent synthetic intervals',
            'Rule: twice the 60 Hz baseline',
            'Stylus: newest observation',
        ],
        actions: [
            ['normal', 'Record 16 ms sample'],
            ['long', 'Inject 48 ms gap'],
        ],
    },
    sidecar: {
        title: 'The competing feeders',
        question: 'The full image does not wait for a preview.',
        mechanism:
            'Sidecar and full-image work start concurrently. A preview can improve the intermediate display, but a late preview must never replace the full image.',
        boundary:
            'Each action starts a new synthetic load from an empty display. Feeders illustrate two possible arrival orders, not real fetch timing. Tiles are a failure fallback, not a mandatory stage. The inspected public checkout lacks the referenced build package; no achieved size is claimed.',
        legend: ['Rear lane: sidecar preview', 'Front lane: full image', 'Right: displayed image'],
        actions: [
            ['preview', 'Preview arrives first'],
            ['full', 'Full arrives first'],
        ],
    },
    'video-light-sync': {
        title: 'The dispatch console',
        question: 'One frame. Two transport contracts.',
        mechanism:
            'Captured image data passes through vision processing and a local Electron hub. The Yeelight adapter writes TCP commands; WLED dispatches UDP data.',
        boundary:
            'Monitor, lamp and strip illustrate a synthetic luminance request. Dispatch is not physical illumination, acknowledgment or measured latency. Adapters use mock mode without a configured IP.',
        legend: ['Left: capture sample', 'Centre: local hub', 'Lamp: TCP · Strip: UDP'],
        actions: [['dispatch', 'Dispatch sample']],
    },
};
