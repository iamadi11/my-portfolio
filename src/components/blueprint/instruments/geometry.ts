/** Original portfolio instruments. Anatomy MIT kit, wheresryan22/anatomy @1482e84.
 * These supported workshop mechanisms are metaphors, not measured product hardware.
 * Parts inventory: feet/base/fasteners (14), structural rail & mounts (8–16),
 * project subject (16–30), moving carriage/gate/output (4–14). No external assets.
 */
import { INSTRUMENT_PROJECTION, instrumentTracks } from '@/lib/project-instrument-motion';
import {
    instrumentEvent,
    newInstrument,
    type InstrumentAction,
    type InstrumentId,
} from '@/lib/project-instruments';

import { instrumentParts, type Part } from './parts';
import { posedParts } from './pose-audit';
import { iso, slabOf, solidSvg, type Projection } from '../../../../.claude/skills/anatomy/kit/iso-kit';

const P: Projection = INSTRUMENT_PROJECTION;

/** Orthographic ray ordering for the actual overlapping box volumes, not their centres.
 * Each screen sample records the visible depth interval of each supporting solid.
 * This is a portfolio box-only painter check, not the Anatomy tube/orbit audit.
 */
function orderParts(parts: Part[], samples: Part[][]): Part[] {
    const a = (P.azimuth! * Math.PI) / 180,
        e = (P.elevation! * Math.PI) / 180,
        k = P.scale * Math.sqrt(1.6);
    const direction = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
    const edges = parts.map(() => new Set<number>()),
        incoming = parts.map(() => 0);
    for (const pose of samples) {
        const pixels = new Map<string, { index: number; depth: number }[]>();
        pose.forEach((p, index) => {
            const corners = [p.x, p.x + p.w].flatMap((x) =>
                [p.y, p.y + p.d].flatMap((y) => [p.z, p.z + p.h].map((z) => iso([x, y, z], P)))
            );
            const minX = Math.floor(Math.min(...corners.map((q) => q[0])) / 2),
                maxX = Math.ceil(Math.max(...corners.map((q) => q[0])) / 2);
            const minY = Math.floor(Math.min(...corners.map((q) => q[1])) / 2),
                maxY = Math.ceil(Math.max(...corners.map((q) => q[1])) / 2);
            for (let x = minX; x <= maxX; x++)
                for (let y = minY; y <= maxY; y++) {
                    const u = (x * 2 + 0.5 - P.origin[0]) / k,
                        v = (y * 2 + 0.5 - P.origin[1]) / k;
                    const origin = [
                        u * Math.sin(a) + v * Math.cos(a) * Math.sin(e),
                        -u * Math.cos(a) + v * Math.sin(a) * Math.sin(e),
                        -v * Math.cos(e),
                    ];
                    const low = [p.x, p.y, p.z],
                        high = [p.x + p.w, p.y + p.d, p.z + p.h];
                    let enter = -Infinity,
                        exit = Infinity;
                    for (let axis = 0; axis < 3; axis++) {
                        enter = Math.max(enter, (low[axis] - origin[axis]) / direction[axis]);
                        exit = Math.min(exit, (high[axis] - origin[axis]) / direction[axis]);
                    }
                    if (exit <= enter + 0.001) continue;
                    const key = `${x},${y}`,
                        list = pixels.get(key) ?? [];
                    list.push({ index, depth: exit });
                    pixels.set(key, list);
                }
        });
        for (const list of pixels.values()) {
            list.sort((first, second) => first.depth - second.depth || first.index - second.index);
            for (let i = 0; i < list.length - 1; i++) {
                const from = list[i].index,
                    to = list[i + 1].index;
                if (!edges[from].has(to)) {
                    edges[from].add(to);
                    incoming[to]++;
                }
            }
        }
    }
    const ordered: Part[] = [],
        done = new Set<number>();
    while (ordered.length < parts.length) {
        let next = incoming.findIndex((n, i) => n === 0 && !done.has(i));
        // Interpenetrating fixtures can be cyclic at their common mount. Preserve their construction order.
        if (next < 0) next = parts.findIndex((_, i) => !done.has(i));
        done.add(next);
        ordered.push(parts[next]);
        for (const target of edges[next]) incoming[target]--;
    }
    return ordered;
}

export function instrumentDrawingParts(id: InstrumentId): Part[] {
    const parts = instrumentParts(id);
    let previous = newInstrument();
    const scenarios: InstrumentAction[] =
        id === 'eidos'
            ? ['network']
            : id === 'mcp-ui'
              ? ['publish']
              : id === 'spatial'
                ? ['long']
                : id === 'sidecar'
                  ? ['preview', 'full']
                  : [];
    if (id === 'eidos') for (let n = 0; n < 6; n++) previous = instrumentEvent(previous, 'write');
    if (id === 'mcp-ui') previous = instrumentEvent(previous, 'edit');
    if (id === 'spatial') for (let n = 0; n < 7; n++) previous = instrumentEvent(previous, 'long');
    const samples = [parts];
    for (const action of scenarios) {
        const next = instrumentEvent(previous, action),
            tracks = instrumentTracks(id, previous, next, action);
        for (let n = 0; n <= 24; n++) samples.push(posedParts(parts, tracks, n / 20));
    }
    const sorted = orderParts(parts, samples);
    return sorted;
}

export function instrumentGeometry(id: InstrumentId): { svg: string; count: number } {
    const sorted = instrumentDrawingParts(id);
    return {
        count: sorted.length,
        svg: sorted
            .map(
                (p) =>
                    `<g data-solid="${p.id}"${p.moving ? ` data-mechanism="${p.moving}"` : ''}>${solidSvg(slabOf({ x: p.x, y: p.y, w: p.w, d: p.d, r: Math.min(1.6, p.w / 4, p.d / 4) }, p.z, p.h, P, 3, 0.4), { tone: 'mid', crease: 'faint' })}</g>`
            )
            .join(''),
    };
}
