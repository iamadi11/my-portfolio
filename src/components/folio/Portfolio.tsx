import React from 'react';

import Link from 'next/link';

import ContactForm from '@/components/blueprint/contact/ContactForm';
import { PROJECT_FILMS } from '@/content/project-films';
import { SITE } from '@/content/site';
import { redisConfigured } from '@/lib/redis';

import Edition from './Edition';
import Journal from './Journal';
import { PROJECT_STORIES } from './project-stories';
import './folio.css';

const pad = (n: number): string => String(n).padStart(2, '0');
export default function Portfolio(): React.JSX.Element {
    const { profile, projects, practice } = SITE;
    const eidos = projects[0];
    return (
        <div className="folio">
            <header className="folio-nav">
                <a href="#title" className="folio-name">
                    Aditya Raj<span>Independent engineering notes</span>
                </a>
                <nav aria-label="Main navigation">
                    <a href="#assemblies">Work</a>
                    <a href="#revisions">Experience</a>
                    <a href="#contact">Contact ↗</a>
                </nav>
                <Edition />
            </header>
            <main id="main-content" tabIndex={-1}>
                <section id="title" className="folio-hero" aria-labelledby="folio-heading">
                    <p className="folio-kicker">
                        <span>Software, from interface to infrastructure</span>
                        <span>Bengaluru, India / 2026</span>
                    </p>
                    <h1 id="folio-heading">
                        Interfaces are only
                        <br />
                        <em>half the system.</em>
                    </h1>
                    <div className="folio-hero-bottom">
                        <div className="folio-hero-index">
                            <span className="folio-asterisk" aria-hidden="true">
                                ↳
                            </span>
                            <p>
                                Good interfaces need
                                <br />
                                good systems underneath.
                            </p>
                            <a href="#assemblies">
                                Explore selected work <span>↓</span>
                            </a>
                        </div>
                        <div className="folio-intro">
                            <h2>
                                {profile.name} <span>— {profile.role}</span>
                            </h2>
                            <p>{profile.statement}</p>
                            <div className="folio-inline">
                                <span>{profile.status}</span>
                                <a href={`mailto:${profile.email}`}>Say hello ↗</a>
                            </div>
                        </div>
                    </div>
                    <div className="folio-hero-foot">
                        <span>Frontend / Backend / Developer tooling</span>
                        <div>
                            {profile.links.map((link) => (
                                <a key={link.href} href={link.href}>
                                    {link.label} ↗
                                </a>
                            ))}
                        </div>
                    </div>
                </section>
                <section id="assemblies" className="folio-work" aria-labelledby="work-heading">
                    <div className="folio-section-heading">
                        <p className="folio-kicker">01 / Selected engineering</p>
                        <h2 id="work-heading">
                            Built to <em>hold up.</em>
                        </h2>
                        <p>
                            Open-source experiments in reliability, performance and the tools we build with.
                            Follow the code, or try the idea.
                        </p>
                    </div>
                    <article className="folio-feature">
                        <div className="folio-feature-copy">
                            <p className="folio-kicker">01 — Durable client writes</p>
                            <h3>
                                {eidos.title}
                                <span>
                                    Intent survives
                                    <br />
                                    interruption.
                                </span>
                            </h3>
                            <p>{eidos.summary}</p>
                            <dl>
                                <div>
                                    <dt>The constraint</dt>
                                    <dd>Unreliable networks.</dd>
                                </div>
                                <div>
                                    <dt>The decision</dt>
                                    <dd>Persist intent. Replay with the same key.</dd>
                                </div>
                                <div>
                                    <dt>The contract</dt>
                                    <dd>The API must deduplicate retries.</dd>
                                </div>
                            </dl>
                            <div className="folio-project-links">
                                {eidos.links.map((link) => (
                                    <a key={link.href} href={link.href}>
                                        {link.label} ↗
                                    </a>
                                ))}
                            </div>
                            <p className="folio-stack">{eidos.stack.join(' / ')}</p>
                        </div>
                        <Journal />
                    </article>
                    <div className="folio-project-list">
                        {projects.slice(1).map((project, i) => {
                            const story = PROJECT_STORIES[project.id];
                            return (
                                <article className="folio-project" key={project.id}>
                                    <span className="folio-project-number">{pad(i + 2)}</span>
                                    <div className="folio-project-title">
                                        <h3>{project.title}</h3>
                                        <p className="folio-stack">{project.stack.join(' / ')}</p>
                                    </div>
                                    <div className="folio-project-body">
                                        <p>{project.summary}</p>
                                        {story && (
                                            <details>
                                                <summary>
                                                    {story.trigger} <span aria-hidden="true">+</span>
                                                </summary>
                                                <div>
                                                    <dl className="folio-story">
                                                        <div>
                                                            <dt>Problem</dt>
                                                            <dd>{story.problem}</dd>
                                                        </div>
                                                        <div>
                                                            <dt>Decision</dt>
                                                            <dd>{story.decision}</dd>
                                                        </div>
                                                        <div>
                                                            <dt>Inspect</dt>
                                                            <dd>{story.inspect}</dd>
                                                        </div>
                                                    </dl>
                                                    <a
                                                        className="folio-source"
                                                        href={PROJECT_FILMS[project.id].sourceHref}
                                                    >
                                                        Implementation reference ↗
                                                    </a>
                                                    <p className="folio-note">{story.boundary}</p>
                                                </div>
                                            </details>
                                        )}
                                    </div>
                                    <div className="folio-project-links">
                                        {project.links.map((link) => (
                                            <a key={link.href} href={link.href}>
                                                {link.label} ↗
                                            </a>
                                        ))}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
                <section id="results" className="folio-results" aria-labelledby="results-heading">
                    <p className="folio-kicker">02 / Production evidence</p>
                    <h2 id="results-heading">
                        Work that reached
                        <br />
                        <em>production.</em>
                    </h2>
                    <div className="folio-metrics">
                        {practice.impact?.map((impact) => (
                            <div key={impact.value}>
                                <strong>{impact.value}</strong>
                                <p>{impact.label}</p>
                            </div>
                        ))}
                    </div>
                    <p className="folio-note">
                        Career outcomes from Cashfree Payments and Tata 1mg. Project experiments above are
                        presented separately.
                    </p>
                </section>
                <section id="revisions" className="folio-career" aria-labelledby="career-heading">
                    <div className="folio-section-heading">
                        <p className="folio-kicker">03 / A working history</p>
                        <h2 id="career-heading">
                            A practice,
                            <br />
                            <em>built over time.</em>
                        </h2>
                    </div>
                    <div className="folio-career-list">
                        {practice.experience.map((role, i) => (
                            <article key={`${role.org}-${role.period}`} className="folio-role">
                                <p className="folio-period">
                                    {role.period}
                                    {i === 0 && <span>Current</span>}
                                </p>
                                <div>
                                    <h3>{role.org}</h3>
                                    <p className="folio-role-name">{role.role}</p>
                                    {role.highlights && (
                                        <details>
                                            <summary>
                                                Responsibilities & outcomes <span aria-hidden="true">+</span>
                                            </summary>
                                            <ul>
                                                {role.highlights.map((item) => (
                                                    <li key={item}>{item}</li>
                                                ))}
                                            </ul>
                                            {role.stack && <p className="folio-stack">{role.stack}</p>}
                                        </details>
                                    )}
                                </div>
                            </article>
                        ))}
                        {practice.education?.map((item) => (
                            <article key={item.org} className="folio-role folio-education">
                                <p className="folio-period">{item.period}</p>
                                <div>
                                    <h3>{item.org}</h3>
                                    <p>{item.role}</p>
                                    {item.highlights?.map((h) => (
                                        <p className="folio-note" key={h}>
                                            {h}
                                        </p>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
                <section id="variables" className="folio-expertise" aria-labelledby="expertise-heading">
                    <p className="folio-kicker">04 / The connective tissue</p>
                    <h2 id="expertise-heading">
                        Across the <em>boundary.</em>
                    </h2>
                    <div className="folio-domains">
                        <article>
                            <span>01 / Interface</span>
                            <h3>What people use.</h3>
                            <p>
                                Schema-driven merchant workflows at Cashfree. React interfaces, design systems
                                and offline-first experiences.
                            </p>
                            <a href="#revisions">Career evidence ↗</a>
                        </article>
                        <article>
                            <span>02 / Runtime</span>
                            <h3>What keeps it working.</h3>
                            <p>
                                Durable writes with Eidos. Node.js services, real-time notifications and
                                resilient reconnection.
                            </p>
                            <a href="#assemblies">Inspect the projects ↗</a>
                        </article>
                        <article>
                            <span>03 / Practice</span>
                            <h3>What makes it better.</h3>
                            <p>
                                Monorepos and build optimization at Tata 1mg. Performance signals with
                                Spatial. Tools for the next developer.
                            </p>
                            <Link href="/learn" prefetch={false}>
                                Explore the system design course ↗
                            </Link>
                        </article>
                    </div>
                    <details className="folio-toolkit">
                        <summary>
                            Full working toolkit <span aria-hidden="true">+</span>
                        </summary>
                        <div>
                            {practice.skills?.map((group) => (
                                <div key={group.group}>
                                    <h3>{group.group}</h3>
                                    <p>{group.items}</p>
                                </div>
                            ))}
                        </div>
                    </details>
                </section>
                <section id="contact" className="folio-contact" aria-labelledby="contact-heading">
                    <p className="folio-kicker">05 / Start a conversation</p>
                    <h2 id="contact-heading">
                        Let&apos;s build something
                        <br />
                        that <em>holds up.</em>
                    </h2>
                    <div className="folio-contact-grid">
                        <div>
                            <a className="folio-mail" href={`mailto:${profile.email}`}>
                                {profile.email} ↗
                            </a>
                            <p>Have a product or engineering problem to discuss?</p>
                            <div className="folio-inline">
                                {profile.links.map((link) => (
                                    <a key={link.href} href={link.href}>
                                        {link.label} ↗
                                    </a>
                                ))}
                                {profile.phone && <a href={profile.phone.href}>{profile.phone.label}</a>}
                            </div>
                        </div>
                        {redisConfigured() ? (
                            <ContactForm />
                        ) : (
                            <div className="folio-contact-note">
                                <span aria-hidden="true">↗</span>
                                <p>
                                    From the first interaction
                                    <br />
                                    to the systems behind it.
                                </p>
                                <a href={`mailto:${profile.email}`}>Get in touch by email</a>
                            </div>
                        )}
                    </div>
                </section>
            </main>
            <footer className="folio-footer">
                <span>Aditya Raj / {profile.location}</span>
                <Link href="/learn" prefetch={false}>
                    System design notes ↗
                </Link>
                <a href="#title">Back to top ↑</a>
            </footer>
        </div>
    );
}
