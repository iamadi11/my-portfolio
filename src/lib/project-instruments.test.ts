import { describe, expect, it } from 'vitest';

import {
    FRAME_THRESHOLD,
    frameDrops,
    imageArrival,
    imageScenario,
    instrumentEvent,
    newInstrument,
    transportCommands,
} from './project-instruments';

describe('portfolio instrument models', () => {
    it('preserves queued identity through replay without duplication', () => {
        let s = instrumentEvent(instrumentEvent(newInstrument(), 'write'), 'write');
        expect(s.pending).toEqual([1, 2]);
        s = instrumentEvent(s, 'network');
        expect(s.accepted).toEqual([1, 2]);
        s = instrumentEvent(instrumentEvent(s, 'network'), 'network');
        expect(s.accepted).toEqual([1, 2]);
        expect(s.pending).toEqual([]);
    });
    it('bounds the journal and accepts new connected writes without changing previous IDs', () => {
        let s = instrumentEvent(newInstrument(), 'network');
        for (let n = 0; n < 10; n++) s = instrumentEvent(s, 'write');
        expect(s.accepted).toEqual([1, 2, 3, 4, 5, 6]);
        expect(s.pending).toEqual([]);
        expect(s.next).toBe(7);
        expect(instrumentEvent(s, 'reset')).toEqual(newInstrument());
    });
    it('publishes only a prepared preview; pinned version is independent of live', () => {
        let s = newInstrument();
        expect(instrumentEvent(s, 'publish').version).toBe(1);
        for (let i = 0; i < 3; i++) s = instrumentEvent(instrumentEvent(s, 'edit'), 'publish');
        expect(s.version).toBe(4);
        expect(s.draft).toBe(false);
        expect(instrumentEvent(s, 'reset')).toEqual(newInstrument());
    });
    it('uses the inspected strict twice-60Hz-baseline threshold', () => {
        expect(frameDrops([16, FRAME_THRESHOLD - 0.01, FRAME_THRESHOLD, FRAME_THRESHOLD + 0.01, 48])).toBe(2);
    });
    it('never replaces a full image with a late preview in either race', () => {
        expect(imageArrival(imageArrival('empty', 'preview'), 'full')).toBe('full');
        expect(imageArrival(imageArrival('empty', 'full'), 'preview')).toBe('full');
    });
    it('starts each synthetic image load empty and keeps quality monotone within it', () => {
        let state = newInstrument();
        for (const action of ['preview', 'full', 'preview'] as const) {
            state = instrumentEvent(state, action);
            const phases = imageScenario(action);
            expect(phases.at(-1)?.display).toBe('full');
            expect(phases[0].at).toBeLessThan(phases[1].at);
            expect(phases[0].display).toBe(action);
            expect(phases[1].display).toBe('full');
        }
        expect(state.load).toBe(3);
        const reset = instrumentEvent(state, 'reset');
        expect(reset.load).toBe(0);
        expect(reset.race).toBe('idle');
    });
    it('derives both transport requests from the same sample and resets', () => {
        const s = instrumentEvent(newInstrument(), 'dispatch');
        expect(transportCommands(s)).toEqual({ tcp: 0.25, udp: 0.25 });
        expect(instrumentEvent(s, 'reset').dispatches).toBe(0);
    });
});
