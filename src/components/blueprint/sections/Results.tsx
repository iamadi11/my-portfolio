import React from 'react';

import { SheetFrame } from '@/components/blueprint/scene';
import { SHEET_COUNT, sheet } from '@/components/blueprint/sheets';
import { noteId, resultId, revOf, sourceOf } from '@/components/blueprint/xref';
import { SITE } from '@/content/site';

import './results.css';

/** Owner-reported outcomes, shown as final values rather than simulated measurements. */
export default function Results(): React.JSX.Element | null {
    const impact = SITE.practice.impact ?? [];
    if (!impact.length) return null;
    const meta = sheet('results');
    return (
        <section id={meta.id} aria-labelledby="results-h" className="rs results-direct">
            <SheetFrame
                n={meta.n}
                of={SHEET_COUNT}
                title={meta.title}
                sub="Production work · owner-reported outcomes"
                headingId="results-h"
                className="rs-sheet"
            >
                <p className="results-context">
                    Changes to the systems people use every day. Each result links to the role and
                    intervention behind it.
                </p>
                <ol className="results-grid">
                    {impact.map((item, i) => {
                        const source = sourceOf(item);
                        const split = item.label.lastIndexOf(' · ');
                        const label = split > 0 ? item.label.slice(0, split) : item.label;
                        const org = split > 0 ? item.label.slice(split + 3) : '';
                        return (
                            <li key={item.label} id={resultId(i)} className="result-direct">
                                <span className="result-number">0{i + 1}</span>
                                <p className="result-direct-value">{item.value}</p>
                                <p className="result-direct-label">{label}</p>
                                <p className="result-direct-source">
                                    {org}
                                    {source && (
                                        <>
                                            {' '}
                                            ·{' '}
                                            <a href={`#${noteId(revOf(source.row), source.note + 1)}`}>
                                                Read the intervention ↗
                                            </a>
                                        </>
                                    )}
                                </p>
                            </li>
                        );
                    })}
                </ol>
            </SheetFrame>
        </section>
    );
}
