/** Source-backed descriptions; implementation links come from the pinned project film records. */
export const PROJECT_STORIES: Record<
    string,
    { trigger: string; problem: string; decision: string; inspect: string; boundary: string }
> = {
    'mcp-ui': {
        trigger: 'How publishing preserves a version',
        problem: 'A widget needs to evolve without changing a consumer that pins a version.',
        decision:
            'An author request becomes a preview and then a versioned publication. A live alias can move; a pinned version query identifies a particular publication.',
        inspect: 'Version resolution and configured Redis/MongoDB storage.',
        boundary: 'This description does not generate or publish a remote widget from this page.',
    },
    spatial: {
        trigger: 'What a frame-gap warning means',
        problem: 'Observed interface slowdowns need useful diagnostic signals.',
        decision:
            'Collect development observations, evaluate rules and surface warnings. A gap above twice the assumed 60 Hz baseline is a heuristic.',
        inspect: 'The metrics adapter and handling of optional browser-memory data.',
        boundary:
            'A warning does not prove cause or measure an FPS score. No live browser-memory result is shown here.',
    },
    sidecar: {
        trigger: 'Why a late preview cannot win',
        problem: 'A low-quality preview can race the full image.',
        decision:
            'Begin concurrent work and make the full-quality image terminal. A preview arriving later cannot replace it.',
        inspect: 'Loader ordering and fallback behavior.',
        boundary:
            'No achieved compression or latency is claimed. The inspected checkout lacked the referenced build package.',
    },
    'video-light-sync': {
        trigger: 'Where TCP and UDP diverge',
        problem: 'Captured image data needs to become commands for different smart-light adapters.',
        decision:
            'Vision processing feeds a local Electron hub, which dispatches Yeelight commands over TCP and WLED commands over UDP.',
        inspect: 'Transport adapters and mock/configured IP modes.',
        boundary: 'Dispatch is not physical illumination, acknowledgement or measured latency.',
    },
};
