/**
 * Source-backed project notes: what was hard, what was decided, and what is not claimed.
 * `source` pins the public file each note was checked against (docs/portfolio-audit-2026-10-29.md).
 */
export type ProjectStory = { problem: string; decision: string; boundary: string; source: string };

export const PROJECT_STORIES: Record<string, ProjectStory> = {
    eidos: {
        problem: 'A mutation can fail halfway: the server applied it, but the reply never came back.',
        decision:
            'Save each write and its operation key in IndexedDB before sending it. Replay with the same key until a reply is recorded.',
        boundary:
            'Delivery is at least once, not exactly once: the API must recognise a repeated key and ignore it.',
        source: 'https://github.com/sweidos/eidos/blob/6676f6763c4aac25854c6aa827afb275002fbb3f/README.md',
    },
    'mcp-ui': {
        problem: 'A widget needs to evolve without changing a consumer that pins a version.',
        decision:
            'An author request becomes a preview and then a versioned publication. A live alias can move; a pinned version query identifies a particular publication.',
        boundary: 'The figure shows the versioning rule only. It does not generate or publish a widget.',
        source: 'https://github.com/iamadi11/mcp-ui-poc/blob/e45df38ab4af32e557cf8f9622dc4e6e135ca260/README.md',
    },
    spatial: {
        problem: 'Observed interface slowdowns need useful diagnostic signals.',
        decision:
            'Collect development observations, evaluate rules and surface warnings. A gap above twice the assumed 60 Hz baseline is a heuristic.',
        boundary:
            'A warning points at a pattern to investigate. It does not prove a cause or report an FPS score.',
        source: 'https://github.com/iamadi11/spatial/blob/bafde9ff9ef4bce6e44496550b3b2514e9c4ac14/src/adapters/metrics.ts',
    },
    sidecar: {
        problem: 'A low-quality preview can race the full image.',
        decision:
            'Begin concurrent work and make the full-quality image terminal. A preview arriving later cannot replace it.',
        boundary:
            'This is a runtime prototype. The public repo does not include the package that generates sidecars, so no size or speed is claimed.',
        source: 'https://github.com/iamadi11/progressive-image/blob/e78b8deebf748b5fd0e7daaeab5701f09b812fe9/packages/runtime/src/loader.ts',
    },
    'video-light-sync': {
        problem: 'Captured image data needs to become commands for different smart-light adapters.',
        decision:
            'Vision processing feeds a local Electron hub, which dispatches Yeelight commands over TCP and WLED commands over UDP.',
        boundary: 'Sending a command does not prove a lamp changed. Latency has not been measured.',
        source: 'https://github.com/iamadi11/video-light-sync/blob/03fdf6753b7d565041de6342f002bed8d5d02793/README.md',
    },
};
