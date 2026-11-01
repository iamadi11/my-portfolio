'use client';

import React, { useRef, useState } from 'react';

import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';

import { journalEvent, newJournal } from '@/lib/mutation-bench';

gsap.registerPlugin(useGSAP);

/** Deliberately in-memory process illustration. Real Eidos uses IndexedDB. */
export default function Journal(): React.JSX.Element {
    const [state, setState] = useState(newJournal);
    const scope = useRef<HTMLDivElement>(null);
    const previous = useRef<{ boxes: Map<string, DOMRect>; pending: number[]; online: boolean } | null>(null);
    const settle = useRef<() => void>(() => {});
    const [replaying, setReplaying] = useState(false);
    const act = (action: 'write' | 'network' | 'reset'): void => {
        settle.current();
        const boxes = new Map<string, DOMRect>();
        scope.current?.querySelectorAll<HTMLElement>('[data-write-id]').forEach((card) => {
            boxes.set(card.dataset.writeId!, card.getBoundingClientRect());
        });
        previous.current = { boxes, pending: state.pending, online: state.online };
        setState((current) => journalEvent(current, action));
    };
    useGSAP(
        () => {
            const before = previous.current;
            if (!before) return () => {};
            const media = gsap.matchMedia();
            media.add('(prefers-reduced-motion: no-preference)', () => {
                const moved: { card: HTMLElement; x: number; y: number; fresh: boolean }[] = [];
                // Read all geometry before writing any animated transforms.
                scope.current?.querySelectorAll<HTMLElement>('[data-write-id]').forEach((card) => {
                    const id = card.dataset.writeId!;
                    const old = before.boxes.get(id);
                    const transferred =
                        before.pending.includes(Number(id)) && state.accepted.includes(Number(id));
                    if (old && !transferred) return;
                    const box = card.getBoundingClientRect();
                    moved.push({
                        card,
                        x: old ? old.left - box.left : 0,
                        y: old ? old.top - box.top : 10,
                        fresh: !old,
                    });
                });
                const transferring = !before.online && state.online && before.pending.length > 0;
                setReplaying(transferring);
                const timeline = gsap.timeline({ onComplete: () => setReplaying(false) });
                if (before.online !== state.online) {
                    timeline.fromTo(
                        '.fj-gate i',
                        { scaleY: before.online ? 0.2 : 1 },
                        { scaleY: state.online ? 0.2 : 1, duration: 0.18 },
                        0
                    );
                }
                moved.forEach(({ card, x, y, fresh }, index) => {
                    timeline.fromTo(
                        card,
                        { x, y, opacity: fresh ? 0 : 1 },
                        {
                            x: 0,
                            y: 0,
                            opacity: 1,
                            duration: fresh ? 0.28 : 0.5,
                            ease: fresh ? 'power2.out' : 'power2.inOut',
                            clearProps: 'transform,opacity',
                        },
                        (transferring ? 0.18 : 0) + index * 0.08
                    );
                });
                settle.current = () => {
                    timeline.progress(1);
                    setReplaying(false);
                };
                const onResize = (): void => settle.current();
                window.addEventListener('resize', onResize);
                return () => {
                    window.removeEventListener('resize', onResize);
                    timeline.kill();
                    settle.current = () => {};
                    setReplaying(false);
                };
            });
            return () => media.revert();
        },
        { scope, dependencies: [state], revertOnUpdate: true }
    );
    const cards = (ids: number[], empty: string): React.ReactNode =>
        ids.length ? (
            ids.map((id) => (
                <div className="fj-card" key={id} data-write-id={id}>
                    <span>WRITE</span>
                    <strong>W{String(id).padStart(2, '0')}</strong>
                    <small>key retained</small>
                </div>
            ))
        ) : (
            <p className="fj-empty">{empty}</p>
        );
    return (
        <div ref={scope} className="fj" data-online={state.online}>
            <div className="fj-top">
                <span>01 / INTERACTIVE STUDY</span>
                <span className="fj-signal">{state.online ? '● Connected' : '○ Offline'}</span>
            </div>
            <ol className="fj-guide" aria-label="Replay process">
                <li>Save intent</li>
                <li>Wait offline</li>
                <li>Replay the same key</li>
            </ol>
            <div className="fj-journal">
                <div className="fj-lane">
                    <div className="fj-label">
                        Pending <b>{String(state.pending.length).padStart(2, '0')}</b>
                    </div>
                    <div className="fj-slots">
                        {cards(
                            state.pending,
                            state.next === 1 && !state.online
                                ? 'Add W01 to save an intent here.'
                                : 'Offline writes wait here until replay.'
                        )}
                    </div>
                </div>
                <div className="fj-gate" aria-hidden="true">
                    <span>→</span>
                    <i />
                </div>
                <div className="fj-lane">
                    <div className="fj-label">
                        Accepted <b>{String(state.accepted.length).padStart(2, '0')}</b>
                    </div>
                    <div className="fj-slots">
                        {cards(state.accepted, 'Confirmed writes arrive here after replay.')}
                    </div>
                </div>
            </div>
            <div className="fj-controls">
                <button type="button" onClick={() => act('write')} disabled={state.next > 6}>
                    Add write +
                </button>
                <button type="button" onClick={() => act('network')}>
                    {state.online ? 'Disconnect' : 'Reconnect & replay'} →
                </button>
                <button type="button" onClick={() => act('reset')}>
                    Reset ↺
                </button>
            </div>
            <p className="fj-status" role="status">
                {replaying
                    ? 'Replaying the same operation identities in this illustration…'
                    : state.next === 1
                      ? state.online
                          ? 'Connected. Add a write to illustrate direct acceptance.'
                          : 'Start offline. Add a write, then reconnect.'
                      : state.pending.length
                        ? `${state.pending.length} pending. Reconnect to replay the same operation identities.`
                        : `${state.accepted.length} accepted in this illustration. Disconnect to try another interruption.`}
                {state.next > 6 ? ' Six-write capacity reached; reset to begin again.' : ''}
            </p>
            <p className="fj-boundary">
                In-memory illustration, not a persistence test. Eidos uses IndexedDB; server deduplication
                requires a matching API contract. Delivery is not an exactly-once guarantee.
            </p>
        </div>
    );
}
