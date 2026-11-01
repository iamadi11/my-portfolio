# Portfolio engineering workbench — Agent 1 implementation brief

Audit and direction: 30 October 2026. Agent 1 owns this directory and independent browser review. Agent 2 owns application implementation. Root owns checks/build orchestration. No commits, pushes, deployment, external messages, or `/learn` changes. Read this entire brief before editing application files.

## Intent and existing strengths

Turn the portfolio into a legible collection of working engineering instruments. Its claim should be demonstrated by a cause and its consequence, with the code one click away. Preserve the six public anchors, monochrome paper/ink identity, theme persistence, server-rendered HTML, real project links, verified content and source-backed project dialogs. Preserve and improve the hero `MutationBench`; it already has a pure memory-only model and an understandable action. Do not replace it with a WebGL intro.

Current source: Next 15 / React 19; GSAP and @gsap/react installed, Three/R3F absent. `src/app/page.tsx` composes Title, Results, Assemblies, Revisions, Variables and Contact, followed by Driver. `src/content/site.ts` is canonical; `SOURCE_OF_TRUTH.md` is its mirror. Current private employment outcomes are owner-confirmed, not independently public-source verified. Current project claims were audited in `docs/portfolio-audit-2026-10-29.md` and `docs/portfolio-animation-audit-2026-10-30.md`; use their pinned source records.

## Actual audit findings (evidence vs judgment)

| Priority | Exact location | Evidence/root cause | Required result |
|---|---|---|---|
| P1 | `sections/Assemblies.tsx`, `assemblies/configs.ts`, `assemblies/drawing.tsx` | Source reuses rows of boxes as physical layers for all projects; each article is a 12–14 second pinned Scene. Browser desktop Eidos shows huge rounded labels and W/H dimension arrows. The anatomy skill explicitly rejects floating slabs/labelled boxes. Semantics and physical topology are unrelated. | Five distinct, recognisable supported instruments; show a real decision/transition. Replace primary generic plates, rather than decorating them. |
| P1 | Same + `sections/assemblies.css` | Source makes source links/copy dependent on time windows; repeated plan/explode/detail sequence demands a long journey before experience. Browser anchor initially only exposes first project. | Normal-flow project articles with immediately visible essential copy/links; direct controls, no mandatory project pinning. |
| P1 | `Variables.tsx` | 33 technologies receive invented L1/F1/etc identity codes; notes and a diagram teach those codes rather than capability. Browser expertise anchor first showed a large empty sheet while animation caught up. | Explain 3 capabilities with traceable work links, retain canonical technologies as readable supporting lists. No prose inventing capability evidence. All essential content present without scroll reveal. |
| P2 | `Results.tsx` | Quantities already have source cross-links; shared dimensional-study treatment is distinctive but interpretation can be faster. | Clearly state these are owner-reported production outcomes, pair each number with intervention and context, preserve exact values and note anchors. No animated count-up that implies measurement. |
| P2 | `Revisions.tsx` and CSS | Good newest-first truthful history, but browser screenshot gives anonymous REV A–F chain more visual priority than employers; current Amby row is sparse because no supplied accomplishments. | Improve employer/role hierarchy, add a short career introduction grounded in chronology, use employer names next to chain codes or accessible legend. Do not fill Amby with invented impact. Keep xrefs and rule-engine details. |
| P2 | `Contact.tsx` and CSS | Browser/source puts email in mechanical W(REF n CH) dimension and asks reader to approve/sign a drawing. That asks for a fiction rather than a conversation. | Human close: a grounded invitation, email action, existing channels; remove approval fiction and email-length dimension. Preserve optional Redis form and printable artifact. |
| P2 judgment | Whole page, hero | Monochrome is coherent; repeated caps/code tables and large empty frames feel like a uniform template. Hero has clear typography and good direct project link, but enclosure has unused drawing space. | Keep editorial heading, existing Arimo, sentence-case body, deliberate display scale and shared borders. Use one shared instrument-card vocabulary but different silhouette/mechanism per project. Do not introduce trendy bento/glass/gradients. |

Audit limitations: desktop screenshots and AX interaction on dev localhost:3204 were inspected; no claim of measured FPS, hardware behavior, private outcomes or Lighthouse. Root measures production resources later. Before shots captured in browser output; persistent files will be added when screenshot export is available.

## Skill findings and use

Read `.claude/skills/anatomy/SKILL.md`, its `examples/dial-indicator/build.mjs` and closest craft references; `.claude/skills/ui-ux-pro-max/SKILL.md`; `.cursor/skills/portfolio-craft/SKILL.md` (linked from .claude); `.agents/skills/gsap-core`, `gsap-react`, `gsap-performance`, `gsap-timeline`, `gsap-scrolltrigger`.

`portfolio-craft` exists via symlink. Its character-world defaults conflict with later home rules and this task: retain technical workbench, no avatar, voice, extra agents or wholesale rewrite. Keep truth/recruiter path/mobile/real browser requirements. ui-ux CLI was run with `engineering portfolio editorial instrument technical minimal --design-system`: useful neutral palette/readability/focus advice; reject recommended accent blue, imported fonts and parallax because current monochrome/performance/purpose rules supersede generic suggestions.

Anatomy tier: Figure per project, use 40–80 intentional solid parts where applicable, structured into base/feet/supports/subject/control; write concept and grouped parts inventory first. Do not claim these are measured physical products. Fix camera about azimuth 42–45°, elevation ~30°; fit all motion extremes. Every moving assembly stays mounted/supported. Four-tone gray materials, seams and mounted screws, no glow/particles. Use existing geometry kit through project-local modules; do not alter course hardware. If taking kit code, preserve MIT attribution. With tubes/round solids follow actual recorder/depth audit where supported; report honestly if custom imported renderer is outside that audit rather than asserting audit passed. Inspect 1× plus close-ups of the moving mechanism. Main scene labels and live values belong in HTML, with small engraved text only inside the object. A drawing must read as its machine before labels.

## Implementation ownership and priority order

1. Replace `Assemblies.tsx` primary illustrations and repeated pinning. Add portfolio-local `ProjectInstrument.tsx`, a server geometry module, pure model module/tests and stylesheet (names flexible). Leave legacy drawAssembly unused or remove only clearly dead imports; no course edits. Existing ProjectTour remains optional deeper source-backed walkthrough.
2. Add project-specific challenge/mechanism/boundary captions to canonical content (`site.ts`, types and source mirror if necessary), or use traceable technical captions in a portfolio content module backed by existing pinned records. New owner biography/achievement claims prohibited.
3. Improve Results, Revisions, Variables and Contact composition in their current files; preserve anchors and rule/result note IDs.
4. Review hero footprint, mobile card/nav, both themes, reduced motion, print and bundle. Root runs full lint/tests/build; Agent 2 supplies focused model checks; Agent 1 independently renders and sends correction brief.

## Required project instruments / storyboards

All figures: initial coherent still visible on first render, native buttons named by action, stable layout, caption explicitly distinguishing literal behavior and physical metaphor. Do not auto-loop or autoplay. User trigger produces a short 0.8–1.6 second narrative with named GSAP labels; each meaningful resulting state persists until another action. Reset/replay must be deterministic. Rapid input cancels/settles previous tween and never diverges from model; reduced-motion updates directly to resulting state. Camera stays fixed to compare states; no pan/zoom required for comprehension. Optional detail toggle is immediate and reversible without moving scroll. Pure state selects both readout and object state; animation interpolates display only, never decides domain truth.

### Eidos — keyed journal / replay feeder

Concept: queued intent persists through a network interruption; replay uses the same operation key. Literal: pending identities, stable replay keys and assumption of server dedup. Metaphor: paper cards, keyed storage rack and transport rail. Preserve hero memory-only disclaimer. Primary project figure can reuse and deepen journal machinery while hero remains lightweight, but should not render an identical duplicate card.

Start: empty mounted rack, gate closed/offline. Add write stores W01 card in a rack slot, pending increases; repeated add has bounded visible slots and honest overflow/readout. Reconnect opens a gate, guide carriage carries each same identified card across a rail to accepted tray, identity unchanged. Timeline: saved 0–0.25s, gate 0.25–0.45, move 0.45–0.95, accepted settles 0.95–1.2. Final pending0, accepted n; reconnect again creates no duplicate. Reset clears model. Do not draw acknowledgement as proof of exactly-once or real network transmission. Model test stable identity and offline accumulation.

### MCP UI Studio — version printing / pinned and live windows

Concept: publishing a new widget version changes a live embed while pinned embed remains bound to its selected version. Literal: author→preview→publish, v1/v2 pinned versus live distinction; Redis/Mongo configured availability. Metaphor: typesetting/printing press with two display windows and versioned cartridge archive.

Start: published v1 in both windows. Edit prepares v2 on supported preview carriage; publish stamps/releases v2, updates live window while pinned remains v1. Provide either Edit/Publish separate steps or one labelled Publish next version that explicitly shows both transitions; do not pretend generation quality. 0–0.3 preview plate change, 0.3–0.65 press stroke, 0.65–1.1 live output change, 1.1–1.3 settle. Final HTML readout `Pinned v1 · Live v2`; reset v1. Storing/version numbers are local teaching model, not actual remote API writes. Tests pinned invariance, live increment on publish, reset.

### Spatial — frame interval recorder

Concept: observer identifies long frame gaps, not direct FPS measurement. Literal inspected source compares frame duration to twice a 60Hz target (~33.3ms) and optional memory API. Metaphor: strip-chart recorder with sample trace, threshold rule and event marks.

Start: explicitly synthetic sample intervals, no claim to benchmark current device. Trigger `Inject long frame` or `Record sample`: carriage advances trace, a 48ms example crosses threshold and increments drop heuristic count while ordinary16ms sample does not. 0–0.35 sample carriage moves, 0.35–0.8 trace/threshold highlight, 0.8–1.1 count settles. Final samples and heuristic count shown in HTML. Memory labelled optional/unavailable unless measured, no fake runtime memory. Reset deterministic. Test threshold at/around 33.3ms from documented exact expression; do not label all long frames true lost frames.

### Sidecar — competing image feeders

Concept: preview and full image fetch concurrently; either may arrive first; tile path is fallback when full fetch fails. Literal source `loader.ts` race and fallback; physical sheet/image assembly is metaphor.

Start: two parallel mounted feeders aimed at a supported image frame; clearly show preview and full lanes. Controls `Preview arrives first` / `Full arrives first` (and optional `Full fetch fails` if fully modelled). Preview-first: show coarse image then full; full-first: final image appears directly and later preview never replaces it. Do not force four sequential stages. 0–0.25 lanes launch together; 0.25–0.6 first arrival; 0.6–1.2 final arrives or ignored preview. End settled image and HTML path readout; reset clears. If fallback included, show tiles only in failure branch. State tests late preview cannot overwrite full. No achieved <1KB claim; missing public build package remains honest documented limitation.

### Video Light Sync — capture / hub / two transport terminals

Concept: one captured frame's selected sample travels through local hub to two different device transports. Literal capture→vision→Electron hub, Yeelight TCP and WLED UDP dispatch, mock without IP; no physical-light acknowledgement or latency proof. Metaphor: monochrome inspection monitor, local controller, cable tracks and two distinctly shaped mounted fixtures (lamp stem vs segmented strip).

Start: monitor sample gray and fixtures neutral. `Dispatch sample` selects a new synthetic luminance sample, shows hub processing then TCP and UDP dispatch indicators; fixture shading illustrates requested value only. 0–0.25 capture panel, 0.25–0.55 hub, 0.55–1 terminal indicators, 1–1.25 settle. HTML says `TCP command dispatched · UDP command dispatched` / `Illustrated output, not hardware verification`. Reset returns neutral. Both routes explicit with labels in legend; no invented command arrival/real time metric. Tests both adapter commands derive from same sample and reset.

## Coherent section revisions

- Hero: retain `Software, taken apart.`, identity and proven biography. Keep name/role/project/email visible in opening composition. Improve enclosure scale only if new project visual makes its miniature appearance jarring. Do not make the left text wait for motion.
- Milestones: give an immediate static four-result summary or retain existing dimensional study only with all quantities accessible immediately and no mandatory scroll lock. Add explanatory introduction grounded in existing notes. Use `Owner-reported production outcomes` or equivalent truthful framing. Preserve 200+,70%→15%,15→3min,−30% and xrefs.
- Experience: readable organization names and exact periods beside roles; chronology and metric links remain. Chain remains to-scale if retained. No fabricated Amby responsibilities. Strong hierarchy beats additional animation.
- Expertise: 3 small capability narratives derived from actual work: resilient browser workflows→Eidos, configurable product interfaces→Cashfree rule engine, delivery/performance tooling→Tata build and Spatial. Link relevant real anchor/project. Retain all33 technologies grouped in readable lists/table, remove code-key pseudo-engineering diagram. No ratings or invented proficiency levels.
- Contact: use a sentence such as `Have a product or engineering problem to discuss?` plus exact email; remove Approved by/signature and dimensioned email width. Keep phone/GitHub/LinkedIn/location, optional form and credits/print. No availability claim.

## Technical and accessibility requirements

Server art + client state/control islands, no Three/R3F merely to satisfy '3D': precise projected solids are appropriate here and must be described as SVG/isometric, not a WebGL renderer. No new dependency/network asset needed. Geometry precomputed once, no per-frame React rerender or rebuilding paths. Reuse GSAP already loaded. `useGSAP` scoped refs with contextSafe callbacks, or equivalent disposable context; kill/revert on unmount and state changes, no global kill of unrelated animation. Use matchMedia or subscribed media query so preference changes at runtime settle state. Offscreen figures have no continuing idle ticker. Prefer transforms/opacity; scope stroke updates carefully.

At375/402/768/1280/1440/1920: no horizontal overflow, no clipped live controls/captions, figure reserves aspect ratio, mobile composition has legible machine and no microscopic mandatory labels; 44px native buttons, visible focus, keyboard actions same as pointer. SVG aria-hidden when HTML describes equivalent state. Live status polite and concise, no repeated announce every tween tick. Native dialog Escape/focus return stays intact. Print meaningful finished stills without controls or blank frames. All copy works without animation/JS to extent existing architecture supports.

Performance: modern-browser initial compressed portfolio scripts must remain ≤180000bytes (report exact method). Prior production reports161kB and root measured163354gzip bytes excluding39473byte nomodule polyfill (202827 including it); do not conflate build summary with actual resource measurement. No network images/models/shaders, no duplicate framework. Lazy films remain on demand. Record build output and actual script comparison; do not call that CWV/Lighthouse. If Lighthouse unavailable, explicitly record limitation and do not invent scores.

## Acceptance and verification

1. All five primary project illustrations have visibly distinct recognizable mechanisms and causal interactions; none uses labelled floating slabs as the main explanation.
2. Clicking project nav immediately reveals readable work; five projects reachable by normal scroll, no repeated mandatory pin marathon. Career/contact anchors remain valid.
3. Each model passes focused tests for the invariants above. Facts and limitations map to pinned audit sources. Owner metrics preserved, no made-up accomplishments.
4. Every important action has keyboard path, visible state readout, reset, deterministic rapid interactions and immediate reduced-motion equivalent.
5. Independent Agent1 browser pass checks actual desktop/mobile light/dark, initial/mid/result states for representative mechanisms, all five final readouts, primary nav/source links and Escape focus return. Agent2 self-review alone is insufficient.
6. No overflow at six target widths; root typecheck/lint/full tests/build; no `/learn` files changed; initial script budget respected or explicitly blocked with evidence.
7. Cohesion: expertise explains work rather than code labels; experience foregrounds employer/role; contact invites actual discussion; all quantities shown honestly. These are creative judgments, documented separately from test results.

## Research / licenses / adoption boundaries

- [Bartosz Ciechanowski, Mechanical Watch](https://ciechanow.ski/mechanical-watch/): primary author demonstrates user-controlled cutaway plus color-coded mechanism explanations and global pause. Adopt the principle of controllable inspection and causal parts, no code/art copied; license not verified for reuse.
- [Bruno Simon official portfolio](https://bruno-simon.com/): primary site has consistent interactive world, input instructions, quality/reset/respawn affordances. Adopt coherent interaction language and recoverability; no driving world/assets copied. [2019 source](https://github.com/brunosimon/folio-2019) inspected as potential technique reference; license fetch failed, so no asset/code reuse authorized from it.
- [Dimensional drawing source](https://github.com/enesozturk/dimensional-drawing) and [MIT license](https://raw.githubusercontent.com/enesozturk/dimensional-drawing/main/LICENSE): preserve existing credit/notice for current derived geometry.
- [GSAP matchMedia documentation](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/): use lifecycle-aware responsive/reduced-motion cleanup. Existing package only.
- Local Anatomy is MIT according to its manifest; reuse vendored kit with notice. No downloaded model, font, texture or shader is required/recommended for this scoped pass. New geometry is original procedural project work.

## Collaboration loop

Send Agent1 implementation summary/file list, model test results and preview readiness. Agent1 independently reviews rendered UI and source, writes `REVIEW.md` and sends targeted corrections directly. Agent2 fixes material issues, reports actual change; Agent1 rechecks once more. Stop after explicit criteria met or document concrete blockers; do not iterate taste endlessly. Root final report links this complete brief and review, includes measured checks and limitations, and makes no unsupported 'world-class' claim.
