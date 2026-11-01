import React from 'react';

import { SheetFrame, win } from '@/components/blueprint/scene';
import { SHEET_COUNT, sheet } from '@/components/blueprint/sheets';
import { PROJECT_FILMS } from '@/content/project-films';
import { INSTRUMENTS } from '@/content/project-instruments';
import { SITE } from '@/content/site';
import type { Project } from '@/content/types';
import { projectStats, type ProjectStats } from '@/lib/live';
import type { InstrumentId } from '@/lib/project-instruments';

import { instrumentGeometry } from '../instruments/geometry';
import ProjectInstrument from '../instruments/ProjectInstrument';
import ProjectTour from '../ProjectTour';

import '../instruments/instruments.css';
import './assemblies.css';

const pad2 = (v: number): string => String(v).padStart(2, '0');

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `DD MON YYYY` in UTC (CSS sets caps); nothing for a date that does not parse. */
function day(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${pad2(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Live references from the project's own repo and package; only the facts that were fetched, else nothing. */
function Ref({ stats, title }: { stats: ProjectStats; title: string }): React.JSX.Element | null {
    const { repo, npm } = stats;
    if (!repo && !npm) return null;
    const push = repo ? day(repo.pushedAt) : '';
    return (
        <dl className="asm-ref" {...win(1.4, 2.3)}>
            <dt className="asm-ref-h">
                Ref<span className="sr-only"> · public source snapshot for {title}</span>
            </dt>
            {repo ? (
                <dd>
                    GitHub · <span aria-hidden="true">★</span> {repo.stars.toLocaleString('en-IN')}
                    <span className="sr-only"> stars</span>
                    {push ? <> · Last push {push}</> : null}
                </dd>
            ) : null}
            {npm ? <dd>npm · {npm.weekly.toLocaleString('en-IN')} downloads / week</dd> : null}
        </dl>
    );
}

function Assembly({
    project,
    stats,
    i,
    total,
}: {
    project: Project;
    stats: ProjectStats;
    i: number;
    total: number;
}): React.JSX.Element {
    const id = project.id as InstrumentId;
    const cfg = INSTRUMENTS[id];
    const geometry = instrumentGeometry(id);
    return (
        <article id={`project-${id}`} className="asm-case" aria-labelledby={`project-${id}-h`}>
            <div className="asm-case-copy">
                <p className="asm-idx">
                    Project {pad2(i + 1)} / {pad2(total)}
                    {project.year ? ` · ${project.year}` : ''}
                </p>
                <h3 id={`project-${id}-h`} className="asm-h3">
                    {project.title}
                </h3>
                <p className="asm-question">{cfg.question}</p>
                <p className="asm-sum">{project.summary}</p>
                <p className="asm-mechanism">{cfg.mechanism}</p>
                <ul className="asm-technologies" aria-label={`${project.title} technologies`}>
                    {project.stack.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
                <ul className="asm-links">
                    {project.links.map((link, k) => (
                        <li key={link.href}>
                            <a
                                className={k === 0 ? 'asm-btn asm-btn-1' : 'asm-btn'}
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {link.label}
                                <span aria-hidden="true"> ↗</span>
                                <span className="sr-only"> for {project.title} (opens in a new tab)</span>
                            </a>
                        </li>
                    ))}
                </ul>
                {PROJECT_FILMS[id] && <ProjectTour title={project.title} film={PROJECT_FILMS[id]} />}
                <Ref stats={stats} title={project.title} />
            </div>
            <ProjectInstrument
                id={id}
                art={
                    <svg key={id} viewBox="0 0 620 370" aria-hidden="true" focusable="false">
                        <g dangerouslySetInnerHTML={{ __html: geometry.svg }} />
                    </svg>
                }
            />
        </article>
    );
}

/** Sheet 3: normal-flow case studies with directly controlled, project-specific engineering instruments. */
export default async function Assemblies(): Promise<React.JSX.Element> {
    const s = sheet('assemblies');
    const projects = SITE.projects;
    const stats = await Promise.all(projects.map(projectStats));
    return (
        <section id={s.id} aria-labelledby="assemblies-h" className="asm">
            <SheetFrame
                n={s.n}
                of={SHEET_COUNT}
                title={s.title}
                sub={`${projects.length} projects · inspect the mechanism, then inspect the source`}
                headingId="assemblies-h"
                className="asm-sheet"
            >
                {projects.map((p, i) => (
                    <Assembly key={p.id} project={p} stats={stats[i]} i={i} total={projects.length} />
                ))}
            </SheetFrame>
        </section>
    );
}
