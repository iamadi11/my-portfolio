import { describe, expect, it } from 'vitest';

import {
    INSTRUMENT_PROJECTION,
    instrumentTracks,
    projectMotionVector,
    visibleMechanism,
} from '@/lib/project-instrument-motion';
import { instrumentEvent, newInstrument } from '@/lib/project-instruments';

import { instrumentDrawingParts } from './geometry';
import { instrumentParts } from './parts';
import {
    movingCollisions,
    movingOcclusionSamples,
    posedParts,
    supportedBelow,
    supportCoverage,
} from './pose-audit';

describe('actual portfolio moving box volumes', () => {
    it('keeps six journal cards clear of obstacles and each other throughout replay', () => {
        let previous = newInstrument();
        for (let n = 0; n < 6; n++) previous = instrumentEvent(previous, 'write');
        const next = instrumentEvent(previous, 'network');
        const tracks = instrumentTracks('eidos', previous, next, 'network');
        const parts = instrumentParts('eidos');
        const errors = [];
        for (let n = 0; n <= 24; n++)
            errors.push(
                ...movingCollisions(posedParts(parts, tracks, n / 20)).map((error) => `${n / 20}: ${error}`)
            );
        expect(errors).toEqual([]);
    });
    it('keeps the guided press clear of its posts and type through downstroke and return', () => {
        const previous = instrumentEvent(newInstrument(), 'edit'),
            next = instrumentEvent(previous, 'publish');
        const parts = instrumentParts('mcp-ui'),
            tracks = instrumentTracks('mcp-ui', previous, next, 'publish');
        const errors = [];
        for (let n = 0; n <= 20; n++) errors.push(...movingCollisions(posedParts(parts, tracks, n / 20)));
        expect(errors).toEqual([]);
    });
    it('supports the feeder sheets at their arrival endpoint', () => {
        const previous = newInstrument(),
            next = instrumentEvent(previous, 'full');
        const parts = posedParts(
            instrumentParts('sidecar'),
            instrumentTracks('sidecar', previous, next, 'full'),
            2
        );
        expect(
            parts.filter((part) => part.name.endsWith('-sheet')).every((part) => supportedBelow(part, parts))
        ).toBe(true);
    });
});

it('keeps replay cards fully supported, and reset clears bodies before any return path', () => {
    let previous = newInstrument();
    for (let n = 0; n < 6; n++) previous = instrumentEvent(previous, 'write');
    const next = instrumentEvent(previous, 'network');
    const parts = instrumentParts('eidos'),
        tracks = instrumentTracks('eidos', previous, next, 'network');
    for (let n = 0; n <= 24; n++) {
        const pose = posedParts(parts, tracks, n / 20);
        for (const card of pose.filter((part) => part.name === 'card'))
            expect(supportCoverage(card, pose).ratio).toBe(1);
    }
    const reset = instrumentEvent(next, 'reset');
    const resetTracks = instrumentTracks('eidos', next, reset, 'reset');
    expect(resetTracks.every((track) => track.start === 0 && track.duration === 0)).toBe(true);
    expect(
        parts.filter((part) => visibleMechanism(part.moving, reset)).some((part) => part.name === 'card')
    ).toBe(false);
});

it('keeps both feeder sheets on multiple roller contacts and the stylus bridge on both guides', () => {
    const previous = newInstrument(),
        feederNext = instrumentEvent(previous, 'preview');
    const parts = instrumentParts('sidecar'),
        feederTracks = instrumentTracks('sidecar', previous, feederNext, 'preview');
    for (let n = 0; n <= 24; n++) {
        const pose = posedParts(parts, feederTracks, n / 20);
        for (const sheet of pose.filter((part) => part.name.endsWith('-sheet'))) {
            const support = supportCoverage(sheet, pose);
            expect(support.ratio).toBeGreaterThanOrEqual(0.15);
            expect(support.centreSupported).toBe(true);
        }
    }
    let state = newInstrument();
    for (let n = 0; n < 8; n++) {
        const next = instrumentEvent(state, 'long'),
            tracks = instrumentTracks('spatial', state, next, 'long');
        for (let sample = 0; sample <= 10; sample++) {
            const pose = posedParts(instrumentParts('spatial'), tracks, sample / 10);
            const bridge = pose.find((part) => part.name === 'stylus-bridge')!;
            expect(supportCoverage(bridge, pose).centreSupported).toBe(true);
            expect(supportCoverage(bridge, pose).ratio).toBeGreaterThan(0.09);
        }
        state = next;
    }
});

it('samples actual draw order at moving poses', () => {
    const reports: Record<string, number> = {};
    for (const id of ['eidos', 'mcp-ui', 'spatial', 'sidecar'] as const) {
        let previous = newInstrument();
        if (id === 'eidos') for (let n = 0; n < 6; n++) previous = instrumentEvent(previous, 'write');
        if (id === 'mcp-ui') previous = instrumentEvent(previous, 'edit');
        const action =
            id === 'eidos' ? 'network' : id === 'mcp-ui' ? 'publish' : id === 'spatial' ? 'long' : 'preview';
        const next = instrumentEvent(previous, action),
            tracks = instrumentTracks(id, previous, next, action),
            order = instrumentDrawingParts(id).filter((part) => visibleMechanism(part.moving, next));
        const errors = new Set<string>();
        for (let n = 0; n <= 12; n++)
            for (const error of movingOcclusionSamples(order, posedParts(order, tracks, n / 10)))
                errors.add(error);
        reports[id] = errors.size;
    }
    expect(reports).toEqual({ eidos: 0, 'mcp-ui': 0, spatial: 0, sidecar: 0 });
});

it('preserves shaft engagement, type clearance, gate guides and actual projected bounds', () => {
    for (const id of ['eidos', 'mcp-ui', 'spatial', 'sidecar', 'video-light-sync'] as const) {
        let previous = newInstrument();
        if (id === 'eidos') for (let n = 0; n < 6; n++) previous = instrumentEvent(previous, 'write');
        if (id === 'mcp-ui') previous = instrumentEvent(previous, 'edit');
        const action =
            id === 'eidos'
                ? 'network'
                : id === 'mcp-ui'
                  ? 'publish'
                  : id === 'spatial'
                    ? 'long'
                    : id === 'sidecar'
                      ? 'full'
                      : 'dispatch';
        const next = instrumentEvent(previous, action),
            tracks = instrumentTracks(id, previous, next, action);
        for (let n = 0; n <= 24; n++) {
            const pose = posedParts(instrumentParts(id), tracks, n / 20);
            for (const part of pose)
                for (const x of [part.x, part.x + part.w])
                    for (const y of [part.y, part.y + part.d])
                        for (const z of [part.z, part.z + part.h]) {
                            const [px, py] = projectMotionVector([x, y, z]);
                            expect(px + INSTRUMENT_PROJECTION.origin[0]).toBeGreaterThanOrEqual(0);
                            expect(px + INSTRUMENT_PROJECTION.origin[0]).toBeLessThanOrEqual(620);
                            expect(py + INSTRUMENT_PROJECTION.origin[1]).toBeGreaterThanOrEqual(0);
                            expect(py + INSTRUMENT_PROJECTION.origin[1]).toBeLessThanOrEqual(370);
                        }
            if (id === 'mcp-ui') {
                const shaft = pose.find((part) => part.name === 'ram')!,
                    platen = pose.find((part) => part.name === 'platen')!;
                expect(shaft.z).toBeLessThanOrEqual(104);
                expect(shaft.z + shaft.h).toBeGreaterThanOrEqual(116);
                expect(
                    platen.z -
                        Math.max(
                            ...pose
                                .filter((part) => part.name === 'preview-type')
                                .map((part) => part.z + part.h)
                        )
                ).toBeGreaterThanOrEqual(10);
            }
            if (id === 'eidos') {
                const guides = pose.filter((part) => part.name === 'gate-guide'),
                    bar = pose.find((part) => part.name === 'gate-bar')!;
                expect(bar.z).toBeGreaterThanOrEqual(Math.max(...guides.map((part) => part.z)));
                expect(bar.z + bar.h).toBeLessThanOrEqual(Math.min(...guides.map((part) => part.z + part.h)));
                expect(guides.some((part) => Math.abs(part.y + part.d - bar.y) < 0.001)).toBe(true);
                expect(guides.some((part) => Math.abs(part.y - (bar.y + bar.d)) < 0.001)).toBe(true);
            }
        }
    }
});

it('keeps both arrival orders and all eight stylus intervals clear at sampled intermediate poses', () => {
    for (const action of ['preview', 'full'] as const) {
        const previous = newInstrument(),
            next = instrumentEvent(previous, action),
            tracks = instrumentTracks('sidecar', previous, next, action);
        const order = instrumentDrawingParts('sidecar');
        for (let n = 0; n <= 24; n++) {
            const pose = posedParts(order, tracks, n / 20);
            expect(movingCollisions(pose)).toEqual([]);
            expect(movingOcclusionSamples(order, pose)).toEqual([]);
        }
    }
    let previous = newInstrument();
    const baseOrder = instrumentDrawingParts('spatial');
    for (let n = 0; n < 8; n++) {
        const next = instrumentEvent(previous, n % 2 ? 'normal' : 'long'),
            tracks = instrumentTracks('spatial', previous, next, n % 2 ? 'normal' : 'long');
        const order = baseOrder.filter((part) => visibleMechanism(part.moving, next));
        for (let sample = 0; sample <= 10; sample++) {
            const pose = posedParts(order, tracks, sample / 10);
            expect(movingCollisions(pose)).toEqual([]);
            expect(movingOcclusionSamples(order, pose)).toEqual([]);
        }
        previous = next;
    }
});
