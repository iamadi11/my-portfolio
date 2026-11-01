import React from 'react';

import { SheetFrame } from '@/components/blueprint/scene';
import { SHEET_COUNT, sheet } from '@/components/blueprint/sheets';
import { SITE } from '@/content/site';

import './variables.css';

export default function Variables(): React.JSX.Element {
    const s = sheet('variables');
    return (
        <section id={s.id} aria-labelledby="variables-h" className="var expertise-direct">
            <SheetFrame
                n={s.n}
                of={SHEET_COUNT}
                title={s.title}
                sub="Capabilities, with the work behind them"
                headingId="variables-h"
                className="var-sheet"
            >
                <div className="capability-grid">
                    <article>
                        <span>01 / Resilience</span>
                        <h3>Keep browser workflows intact.</h3>
                        <p>
                            Durable mutation queues, offline interfaces and reconnection state machines. Make
                            an interruption a state the product understands.
                        </p>
                        <a href="#project-eidos">Inspect Eidos ↗</a>
                    </article>
                    <article>
                        <span>02 / Product systems</span>
                        <h3>Configure the interface around the task.</h3>
                        <p>
                            Schema-driven fraud rules at Cashfree, runtime configuration and shared design
                            systems. Give changing product behavior a clear structure.
                        </p>
                        <a href="#revisions">Read the Cashfree work ↗</a>
                    </article>
                    <article>
                        <span>03 / Delivery & performance</span>
                        <h3>Find the work that slows a system down.</h3>
                        <p>
                            Build tooling and monorepo work at Tata 1mg; browser diagnostics in Spatial.
                            Connect an observation to an intervention.
                        </p>
                        <a href="#project-spatial">Inspect Spatial ↗</a>
                    </article>
                </div>
                <div className="expertise-groups">
                    {SITE.practice.skills?.map((group) => (
                        <div key={group.group}>
                            <h3>{group.group}</h3>
                            <p>{group.items}</p>
                        </div>
                    ))}
                </div>
            </SheetFrame>
        </section>
    );
}
