# Independent follow-up review — 31 October 2026

Agent1 owns this review; Agent2 owns app changes; root owns final build/validation. Scope is portfolio only. Prior accepted visual redesign is not reopened for taste. This pass targets actual motion geometry, repeatable state and keyboard/readability risks left outside the earlier bounded checks.

## Concrete defects and direct handoff

1. **Eidos replay intersects fixed dividers (P1).** Earlier actual card box wasz15..18, travelling fromx−123to71 through perpendicular slot dividersz14..23. The foreground paint layer made cards visible but did not establish physical clearance. Independent source inspection corroborated Agent2's red actual-volume test (reported68 intersections across sampled replay). Direct handoff requires exact SVG box manifest shared with motion, not alternate stand-in test shapes. Remedy: six supported parallel card lanes and receiver lanes, with gate clear before transfer; preserve key identity and memory-only boundary.
2. **MCP platen intersects guide posts (P1).** Agent2's initial actual-manifest sampled test reported post/platen overlap at21poses. Narrow the platen inside the posts, preserve ram/head bearing as a narrowly declared intentional overlap. A bearing exemption must not suppress arbitrary press collisions.
3. **Sidecar feeder endpoint loses support (P2).** The old sheet translated beyond the physical feeder. Extend the actual support/rollers, inspect path and endpoint. Contact checks should accurately state what they prove; a tiny arbitrary overlap is not complete support certification.
4. **Repeat-run state and interruption (P2).** Earlier Sidecar run could start with the previous full image still visible, then dim it into an intermediate preview. Each order selection must explicitly begin a new synthetic load, with a placeholder state, both requests launched and no stale arrival callback surviving reset. Settle the prior timeline before new state/readout initialization. This preserves terminal full-image behavior within each load.
5. **Reset trajectory needs separate proof.** A six-card accepted→reset transition would close the gate before returning cards if treated as ordinary reverse replay. Agent1 requested a sampled reset test and either a collision-free return sequence or immediate removal of cleared cards before repositioning. Do not count invisible removed objects as physical transfers or silently suppress visible-body intersections.
6. **Spatial plot must use world geometry.** The previous screen-space scaleY of projected solids distorted the chart without a literal sample scale. The new actual manifest uses16/48-world-unit sample marks and threshold at2×1000/60; verify mark selection, threshold relation and stylus support rather than promising a measured FPS.
7. **Theme transition makes buttons temporarily unreadable (P1).** Root's actual mobile dark→light axe run reported14source/tour button nodes at about1.99:1 contrast; same-theme settled rerun had zero violations. Independent source search finds the background-color/color120ms interpolation at `assemblies.css:169`. Direct correction sent to Agent2: remove inverted foreground/background crossfade while retaining underline/outline feedback. This is a demonstrated transient defect, distinct from the six incomplete glyph/pseudo-background checks.

The complete correction requirements above were sent directly to Agent2 with source coordinates, not just left in this file. Agent2 proposed shared `parts.ts`, `project-instrument-motion.ts`, actual-volume audit and bounded tests, then began implementing. No new dependency, network asset or course modification is requested.

## Independent checks so far

- Read prior IMPLEMENTATION_BRIEF.md/REVIEW.md and current VALIDATION.md; read actual current geometry, client tracks/state and new tests.
- Independently ran `npx vitest run src/components/blueprint/instruments/pose-audit.test.ts --reporter=dot`:3tests passed at the intermediate implementation. These cover sampled six-card replay intersections, guided press intersections and feeder endpoint support. They do not yet certify reset, every trajectory, all support, occlusion or projection bounds.
- Review of first shared track draft caught the reverse-reset gate timing issue above and sent it directly to Agent2 before acceptance.
- Native instrument buttons/details, visible focus CSS and HTML live status remain present in source. No new browser keyboard result is claimed in this follow-up until actual input is available.
- Independently read root's actual `/tmp/portfolio-axe-1280.json`:zero violations in the configured WCAG-tag scan,31passing rule groups, six color-contrast incomplete nodes. Five are decorative aria-hidden star glyphs; one is the rule-engine summary whose ancestor pseudo-element prevents automatic background determination. These are incomplete checks, not proven contrast failures. Source summary uses32px minimum height and lacks an explicit authored focus rule; requested44px target, explicit focus-visible outline and paper background. Root owns rendered light/dark/mobile audit results; no complete accessibility certification follows from axe.

## Browser blocker and evidence boundary

The previously selected browser no longer existed. CUA inventory returned no browsers. A fresh URL-based browser selection returned `No browser is available`; a fresh IAB tab attempt returned unavailable. Native Chrome app selection then hung and timed out/reset the runtime without a UI state. No page interaction or screenshot resulted. Root was informed and given browser ownership to try its available connection/temporary local axe harness. Agent1 stopped browser retries and continues independent source/model review.

Consequently no new screenshot, physical device, manual screen-reader result, OS reduced-motion result or axe result is attributed to Agent1 in this follow-up. Earlier screenshot evidence remains valid for its documented revision, not the forthcoming lane correction. New visual acceptance remains pending root/Agent1 available browser verification.

## Disposition

Pending corrected shared tracks and tests, independent read-through, and available rendered check. This is a useful bounded follow-up to the prior redesign, not a claim of exhaustive physical correctness or full Anatomy moving-solid/orbit certification.

## Corrective implementation review

Agent2 extracted exact `parts.ts` volumes used by server SVG construction and `project-instrument-motion.ts` world tracks used by the actual GSAP client. Independent source review confirms these are shared implementation inputs, rather than an audit-only duplicate.

- Eidos now has six parallel guided lanes; cards contact the deck across their complete footprint during sampled transfer. The gate opens before cards move. Reset explicitly clears the local illustration instantly rather than implying physical reverse delivery through a closed gate.
- MCP platen sits inside its four posts; the head uses real bearing blocks with a through-hole rather than a solid plate penetrated by the shaft. Engagement/clearance assertions are being added.
- Sidecar extended roller lanes support sheets through the transfer endpoint. Both launch at time zero with different arrival durations. A new load resets display to placeholder; load identity guards callbacks, and prior timeline completion occurs before new state initialization.
- Spatial uses literal16/48world-unit marks, a2×1000/60threshold and supported bridge; nib ends below the bridge instead of being drawn through it.
- Painter constraints now include sampled moving poses. Agent2 removed the previous foreground-card override; independent moving-face rays report zero sampled inversions for Eidos/MCP/Spatial/Sidecar without skipping wrong faces. These are bounded opaque-box samples, not arbitrary bevel/continuous-time proof.
- Independently ran the current pose/model selection again after these new changes:12tests in2files passed. Further bounds/replay checks are still being completed, so final check counts belong to the final validation record.

The background/color interpolation was removed from project buttons in inspected CSS. Rule-summary now has a44px minimum target, explicit paper background and focus-visible outline. Root's browser connection works and owns the actual final theme/keyboard/render and axe checks; Agent1 does not duplicate its output as independent rendered evidence.

### Final independent source/model disposition

After the additional actual-projection, guide, shaft and replay assertions landed, independently executed:

`npx vitest run src/components/blueprint/instruments/pose-audit.test.ts src/lib/project-instruments.test.ts --reporter=dot`

**15tests passed in2files.** Reviewed the new assertions: full projected box corners remain within620×370; shaft remains engaged across its stroke; platen stays at least10world units above type; gate bar remains within guide height and contacts both guides; both image arrival orders and all eight stylus positions pass sampled collision/occlusion checks. The renderer builds from the audited manifest and the client consumes the audited world tracks. Native input and actual animation were not falsely replaced with these numerical checks.

Source/model acceptance is granted for this bounded follow-up. No additional subjective redesign or app correction requested. Root was asked to validate the now-stable corrected output in its working browser, including transient theme contrast, MCP keyboard progression and Sidecar rapid reset; final build/axe/render results belong to its validation record. This document does not claim a new independent Agent1 screenshot or physical-device/screen-reader check. Continuous-time, bevel-level and arbitrary-angle geometric certification remain outside the sampled box audit.
