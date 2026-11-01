'use client';

import React, { useRef, useState } from 'react';

import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';

import { INSTRUMENTS } from '@/content/project-instruments';
import { instrumentTracks, projectMotionVector, visibleMechanism } from '@/lib/project-instrument-motion';
import {
    imageScenario,
    instrumentEvent,
    instrumentReadout,
    newInstrument,
    type InstrumentAction,
    type InstrumentId,
} from '@/lib/project-instruments';

gsap.registerPlugin(useGSAP);

export default function ProjectInstrument({
    id,
    art,
}: {
    id: InstrumentId;
    art: React.ReactNode;
}): React.JSX.Element {
    const scope = useRef<HTMLDivElement>(null);
    const stateRef = useRef(newInstrument());
    const [state, setState] = useState(stateRef.current);
    const [arrival, setArrival] = useState('');
    const active = useRef<gsap.core.Timeline | null>(null);
    const reduced = useRef(false);
    const cfg = INSTRUMENTS[id];
    const { contextSafe } = useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(
                {
                    reduce: '(prefers-reduced-motion: reduce)',
                    motion: '(prefers-reduced-motion: no-preference)',
                },
                (ctx) => {
                    reduced.current = !!ctx.conditions?.reduce;
                    active.current?.progress(1).pause();
                }
            );
            return () => {
                active.current?.kill();
                mm.revert();
            };
        },
        { scope }
    );
    const act = contextSafe((action: InstrumentAction): void => {
        // Settle the previous narrative before changing state: a half-open gate must
        // not close through a transferring card, and old arrival callbacks run first.
        active.current?.progress(1).kill();
        const previous = stateRef.current;
        const s = instrumentEvent(previous, action);
        stateRef.current = s;
        setState(s);
        setArrival('');
        const tl = gsap.timeline({
            defaults: { duration: reduced.current ? 0 : 0.55, ease: 'power2.inOut' },
        });
        active.current = tl;
        const target = (name: string): SVGElement[] =>
            Array.from(scope.current?.querySelectorAll<SVGElement>(`[data-mechanism="${name}"]`) ?? []);
        tl.addLabel('input', 0)
            .addLabel('mechanism', reduced.current ? 0 : 0.3)
            .addLabel('result', reduced.current ? 0 : 0.75);
        const tracks = instrumentTracks(id, previous, s, action);
        tracks.forEach((track) => {
            if (id === 'mcp-ui' && reduced.current) return;
            const from = projectMotionVector(track.from),
                to = projectMotionVector(track.to);
            tl.fromTo(
                target(track.mechanism),
                { x: from[0], y: from[1] },
                {
                    x: to[0],
                    y: to[1],
                    immediateRender: false,
                    duration: reduced.current ? 0 : track.duration,
                },
                reduced.current ? 0 : track.start
            );
        });
        if (id === 'eidos') {
            for (let n = 1; n <= 6; n++)
                tl.to(
                    target(`write-${n}`),
                    {
                        opacity: visibleMechanism(`write-${n}`, s) ? 1 : 0,
                        duration: reduced.current || action === 'reset' ? 0 : 0.2,
                    },
                    0
                );
        } else if (id === 'mcp-ui') {
            tl.to(target('preview'), { opacity: s.draft ? 1 : 0.25 }, 0);
            if (!tracks.length || reduced.current) tl.set(target('press'), { x: 0, y: 0 }, 0);
            tl.to(target('live'), { opacity: s.version % 2 ? 0.45 : 1 }, 'result');
        } else if (id === 'spatial') {
            for (let n = 0; n < 8; n++)
                for (const kind of ['normal', 'long'])
                    tl.to(
                        target(`sample-${n}-${kind}`),
                        {
                            opacity: visibleMechanism(`sample-${n}-${kind}`, s) ? 1 : 0,
                            duration: reduced.current || action === 'reset' ? 0 : 0.55,
                        },
                        reduced.current ? 0 : 0.35
                    );
        } else if (id === 'sidecar') {
            // Choosing an order starts a fresh synthetic load, not a downgrade of
            // the previous full image. Both feeders launch at time zero.
            tl.set(target('image'), { opacity: 0.15 }, 0);
            if (s.race !== 'idle') {
                setArrival(`Load ${s.load} · both requests started`);
                imageScenario(s.race).forEach((phase) => {
                    tl.to(
                        target('image'),
                        {
                            opacity: phase.display === 'full' ? 1 : 0.35,
                            duration: reduced.current ? 0 : 0.15,
                        },
                        reduced.current ? 0 : phase.at
                    );
                    tl.call(
                        () => {
                            if (stateRef.current.load === s.load)
                                setArrival(
                                    phase.display === 'full' ? 'Full image retained' : 'Intermediate preview'
                                );
                        },
                        [],
                        reduced.current ? 0 : phase.at
                    );
                });
            }
        } else {
            tl.to(target('capture'), { opacity: s.dispatches ? 0.3 + s.luminance * 0.7 : 0.2 }, 0);
            tl.to([target('tcp'), target('udp')].flat(), { opacity: s.dispatches ? 1 : 0.2 }, 'mechanism');
            tl.to(
                [target('lamp'), target('strip')].flat(),
                { opacity: s.dispatches ? 0.25 + s.luminance * 0.75 : 0.15 },
                'result'
            );
        }
        if (reduced.current) tl.progress(1);
    });
    return (
        <div ref={scope} className={`project-instrument instrument-${id}`}>
            <div className="instrument-topline">
                <span>Working model / {cfg.title}</span>
                <span>Interact to inspect</span>
            </div>
            <div className="instrument-art">{art}</div>
            <ul className="instrument-legend">
                {cfg.legend.map((item) => (
                    <li key={item}>{item}</li>
                ))}
            </ul>
            <div className="instrument-controls" role="group" aria-label={`${cfg.title} controls`}>
                {cfg.actions.map(([action, label]) => (
                    <button
                        type="button"
                        key={action}
                        onClick={() => act(action)}
                        disabled={
                            (action === 'write' && state.next > 6) ||
                            (action === 'publish' && !state.draft) ||
                            (action === 'edit' && state.draft)
                        }
                    >
                        {action === 'network' && state.online ? 'Disconnect' : label}
                    </button>
                ))}
                <button type="button" onClick={() => act('reset')}>
                    Reset
                </button>
            </div>
            <p className="instrument-status" role="status">
                {instrumentReadout(id, state)}
            </p>
            {id === 'sidecar' && (
                <p className="instrument-arrival">Display: {arrival || 'Waiting for an arrival order'}</p>
            )}
            <p className="instrument-disclaimer">
                Interactive illustration · local memory ·{' '}
                {id === 'spatial'
                    ? 'synthetic intervals, not a device benchmark'
                    : id === 'video-light-sync'
                      ? 'synthetic sample, no hardware connected'
                      : 'no network requests or remote writes'}
            </p>
            <details className="instrument-boundary">
                <summary>What this model represents</summary>
                <p>{cfg.boundary}</p>
            </details>
        </div>
    );
}
