/** Bounded box-volume checks; does not certify bevels, arbitrary surfaces or continuous-time clearance. */
import { trackVector, type MotionTrack } from '@/lib/project-instrument-motion';

import type { Part } from './parts';

export function posedParts(parts: Part[], tracks: MotionTrack[], time: number): Part[] {
    return parts.map((part) => {
        const candidates = tracks.filter((track) => track.mechanism === part.moving);
        const track = [...candidates].reverse().find((item) => time >= item.start) ?? candidates[0];
        if (!track) return { ...part };
        const [x, y, z] = trackVector(track, time);
        return { ...part, x: part.x + x, y: part.y + y, z: part.z + z };
    });
}
export function positiveOverlap(a: Part, b: Part): boolean {
    return (
        Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.001 &&
        Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y) > 0.001 &&
        Math.min(a.z + a.h, b.z + b.h) - Math.max(a.z, b.z) > 0.001
    );
}
export function movingCollisions(parts: Part[]): string[] {
    const errors: string[] = [];
    parts.forEach((a, index) =>
        parts.slice(index + 1).forEach((b) => {
            if ((!a.moving && !b.moving) || (a.moving && a.moving === b.moving)) return;
            // The nib deposits the 0.01-unit pigment marks; this is contact with ink, not a structural interlock.
            const names = [a.name, b.name];
            if (names.includes('stylus-tip') && names.includes('sample-mark')) return;
            // Sample pigment and threshold ink intentionally cross on the same paper face.
            if (names.includes('sample-mark') && names.includes('threshold-rule')) return;
            if (positiveOverlap(a, b)) errors.push(`${a.id} / ${b.id}`);
        })
    );
    return errors;
}
export function supportedBelow(part: Part, parts: Part[]): boolean {
    return parts.some(
        (other) =>
            other.id !== part.id &&
            Math.abs(other.z + other.h - part.z) < 0.01 &&
            Math.min(part.x + part.w, other.x + other.w) > Math.max(part.x, other.x) &&
            Math.min(part.y + part.d, other.y + other.d) > Math.max(part.y, other.y)
    );
}

/** Area of actual support contacts, bounded by the footprint (overlaps counted only once). */
export function supportCoverage(part: Part, parts: Part[]): { ratio: number; centreSupported: boolean } {
    const contacts = parts
        .filter((other) => other.id !== part.id && Math.abs(other.z + other.h - part.z) < 0.01)
        .map((other) => ({
            x0: Math.max(part.x, other.x),
            x1: Math.min(part.x + part.w, other.x + other.w),
            y0: Math.max(part.y, other.y),
            y1: Math.min(part.y + part.d, other.y + other.d),
        }))
        .filter((rect) => rect.x1 > rect.x0 && rect.y1 > rect.y0);
    const xs = [...new Set(contacts.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b);
    let area = 0;
    for (let i = 0; i < xs.length - 1; i++) {
        const spans = contacts
            .filter((r) => r.x0 <= xs[i] && r.x1 >= xs[i + 1])
            .map((r) => [r.y0, r.y1])
            .sort((a, b) => a[0] - b[0]);
        let length = 0,
            end = -Infinity;
        for (const [low, high] of spans) {
            length += Math.max(0, high - Math.max(low, end));
            end = Math.max(end, high);
        }
        area += (xs[i + 1] - xs[i]) * length;
    }
    const cx = part.x + part.w / 2,
        cy = part.y + part.d / 2;
    return {
        ratio: area / (part.w * part.d),
        centreSupported:
            contacts.length > 0 &&
            cx >= Math.min(...contacts.map((r) => r.x0)) &&
            cx <= Math.max(...contacts.map((r) => r.x1)) &&
            cy >= Math.min(...contacts.map((r) => r.y0)) &&
            cy <= Math.max(...contacts.map((r) => r.y1)),
    };
}

/** Independent rays cast from moving face points towards the viewer; compares physical
 * frontmost box to the part painted last. This samples opaque box faces, not bevel edges.
 */
export function movingOcclusionSamples(drawOrder: Part[], posed: Part[]): string[] {
    const a = (43 * Math.PI) / 180,
        e = Math.PI / 6,
        direction = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
    const errors = new Set<string>();
    for (const subject of posed.filter((part) => part.moving))
        for (const face of ['x', 'y', 'z'])
            for (const u of [0.25, 0.5, 0.75])
                for (const v of [0.25, 0.5, 0.75]) {
                    const point =
                        face === 'x'
                            ? [subject.x + subject.w, subject.y + subject.d * u, subject.z + subject.h * v]
                            : face === 'y'
                              ? [subject.x + subject.w * u, subject.y + subject.d, subject.z + subject.h * v]
                              : [subject.x + subject.w * u, subject.y + subject.d * v, subject.z + subject.h];
                    const hits: { id: string; depth: number }[] = [];
                    for (const part of posed) {
                        const min = [part.x, part.y, part.z],
                            max = [part.x + part.w, part.y + part.d, part.z + part.h];
                        let enter = -Infinity,
                            exit = Infinity;
                        for (let axis = 0; axis < 3; axis++) {
                            enter = Math.max(enter, (min[axis] - point[axis]) / direction[axis]);
                            exit = Math.min(exit, (max[axis] - point[axis]) / direction[axis]);
                        }
                        if (exit > enter + 0.001) hits.push({ id: part.id, depth: exit });
                    }
                    if (!hits.length) continue;
                    const nearest = hits.reduce((best, hit) => (hit.depth > best.depth ? hit : best));
                    const painted = [...drawOrder]
                        .reverse()
                        .find((part) => hits.some((hit) => hit.id === part.id));
                    const paintedHit = hits.find((hit) => hit.id === painted?.id);
                    if (paintedHit && nearest.depth - paintedHit.depth > 0.1)
                        errors.add(`${subject.id}:${face} expected ${nearest.id}, painted ${paintedHit.id}`);
                }
    return [...errors];
}
