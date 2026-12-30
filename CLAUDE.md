# CLAUDE.md — Portfolio AI Rules

## 0. AUTHORITY

`SOURCE_OF_TRUTH.md` is the decision authority for all content and architecture decisions.
`src/content/site.ts` holds the canonical data (owner-confirmed 2026-10-19: the live site is more current than the resume PDF); `SOURCE_OF_TRUTH.md` mirrors it. New facts come only from the owner, the resume (`Aditya_Raj_SDE.pdf`), LinkedIn or GitHub. **Never invent** experience, skills, or achievements.

---

## 1. MANDATORY WORKFLOW

Every change must follow:

1. **RESEARCH** → read `SOURCE_OF_TRUTH.md`; use `src/content/site.ts` and the cached snapshot — do NOT re-parse the resume PDF unless explicitly outdated; verify any new claim exists in `site.ts`, resume, LinkedIn or GitHub
2. **PLAN** → scope, approach, acceptance criteria (write these out before touching code)
3. **IMPLEMENT** → small atomic changes only; one section/component at a time
4. **VALIDATE** → real browser check; Lighthouse if performance-relevant
5. **COMMIT** → message must reference what resume/LinkedIn data it reflects

---

## 2. BUILD FILTER (all must be true)

1. Improves **credibility** OR **impression speed** OR **contact conversion**
2. **Grounded** in `src/content/site.ts` (or resume/LinkedIn/GitHub for new facts) — traceable to a specific fact
3. **Simplest viable implementation** — no speculative abstractions, no future-proofing

→ If any fail: reject or redesign.

---

## 3. UX RULES

- Above the fold must answer "who is this and why should I care" in **<5 seconds**
- **Mobile-first**; test at 375px and 1280px
- **WCAG 2.2 Level AA** on all pages
- Perceived response <100ms — use static/SSG where possible
- Lighthouse scores: **Performance ≥90, Accessibility ≥90, Best Practices ≥90, SEO ≥90**
- **No lorem ipsum, no placeholder copy, no generic filler** — ever

---

## 4. RELEASE GATES (all must pass before commit)

1. TypeScript typecheck passes (`npx tsc --noEmit`)
2. ESLint + Prettier pass (`npm run lint`)
3. Real browser validation done
4. All copy traceable to `src/content/site.ts` (resume/LinkedIn/GitHub/owner)
5. Lighthouse ≥90 on performance + accessibility (or deviation recorded with justification)

---

## 5. ANTI-PATTERNS (FORBIDDEN)

- Inventing experience, skills, or achievements not in resume/LinkedIn
- Adding sections not grounded in actual data
- Generic buzzword copy ("passionate developer", "team player", etc.) without specifics
- Large untested changes — keep changes small and atomic
- Re-reading the resume PDF on every task — use `src/content/site.ts` and `SOURCE_OF_TRUTH.md`
- Breaking mobile layout
- Committing without a real browser check
- Placeholder projects — every project card must have a real GitHub URL under `iamadi11/*` (one documented exception: Eidos lives at `sweidos/eidos`, an org repo the owner authored — see `SOURCE_OF_TRUTH.md`)

---

## 6. AUTONOMY

Proceed without asking. Only escalate when:

1. Content cannot be found in `site.ts`, resume, LinkedIn or GitHub
2. A design decision has no clear answer from the build filter
3. A breaking change affects core pages

---

## 7. PRIORITY ORDER (when conflicts arise)

1. **Accuracy** (content matches resume/LinkedIn)
2. **Recruiter impression speed**
3. **Accessibility**
4. **Visual polish**
5. **Developer ergonomics**

---

## 8. COMMIT FORMAT

```
feat(portfolio): [what changed] — reflects [resume/LinkedIn source]
```

Examples:

- `feat(portfolio): add resume download CTA to hero — reflects resume header`
- `fix(portfolio): correct Tata 1mg date range — aligns with resume experience`
- `sync: align portfolio with latest resume/LinkedIn data`

---

## 9. SKILLS

- `/ship` — find and implement the single highest-impact portfolio improvement
- `/sync-resume` — diff portfolio against resume + LinkedIn, fix all gaps one by one
- `/portfolio-craft` — heavily animated 3D portfolio pass (multi-agent full pass or focused pass); canonical files in `.cursor/skills/portfolio-craft/`, linked from `.claude/skills/portfolio-craft`

---

## 10. HOME (/) RULES

`/` is one HTML page that can also be opened as a space exploration game around a black hole, **ADITYA.EXE**. Direction: `docs/game-direction.md`. Architecture, build and limits: `docs/world.md`. `/resume` is the printable résumé. `/about`, `/tech-stack` and `/contact` redirect to anchors on `/`.

1. **Content:** every fact comes from `src/content/site.ts` and `src/content/project-stories.ts`. Same truth rules as §0. The page and the 3D panels are the same articles; never write a second copy for the world.
2. **Blood first:** flight, routes, camera, discovery, machines, light paths and both pages are Blood (`blood/`). TypeScript in `game/src` only draws, reads input and plays sound. Do not move rules into TypeScript.
3. **Build:** after changing anything in `blood/`, `game/` or the content, run `node blood/build.mjs` and commit `public/b` with `blood/stamp.json`. Vercel has no Blood toolchain; `src/lib/blood-build.test.ts` fails when the output is stale.
4. **Look:** realistic light and materials, lit by the disc, colour from matter. No purple or blue neon, no bare primitives, little on screen. New assets need a licence entry in `docs/assets.md`.
5. **Without 3D:** the whole portfolio must read, link and print with scripts off, on software graphics and with reduced motion.
6. **Performance:** script loaded with the page ≤ 180 kB (in practice a few kB); the world downloads only on demand. Measure, never estimate.
7. **Devices:** 375×812, 402×874, 768×1024, 1280×800, 1440×900 and 1920×1080, no horizontal scroll, touch controls, safe areas.
8. **Sound:** synthesised, off until switched on.
9. **PWA:** bump `VERSION` in `public/sw.js` when its caching rules change.
10. **Backend:** `api/contact` and `api/presence` answer only when Redis is configured (`src/lib/redis.ts`); no page uses them at present. Never store raw IPs or personal data beyond a message a visitor chooses to send.

---

## 11. SYSTEM DESIGN COURSE

A system design course (zero → advanced) lives at `/learn`. It teaches general engineering, so §0's "facts about the owner come from `site.ts`" does not apply to its content.

1. **Only through the skill:** all course work (initialize, curriculum, next chapter, chapter audit) goes through `.claude/skills/system-design-educator` (`/system-design-educator [init | curriculum | next | chapter <id> | audit <id>]`), coherent batches when requested; follow the skill’s compact production workflow.
2. **State:** `docs/system-design/COURSE_STATE.md` (where it is, what's next) and `docs/system-design/CURRICULUM.md` (learning graph; the only place chapter status lives). Read them first, update them last.
3. **Truth:** every technical claim traces to a recorded source (primary first) with honest `via: read | search`; example numbers are labelled assumptions; simulations are labelled teaching models and every number they show comes from tested model state.
4. **Look and performance:** a drawing-set language (monochrome; states by line/fill + text, never colour), independent course and portfolio light/dark/system themes and readable sentence-case type, WCAG 2.2 AA, reduced motion, and `/` must stay unaffected; budgets are set in mode A and recorded in `COURSE_STATE.md`.

## Owner update — 2026-10-29

Use anatomy with GSAP for this visual/learning refinement and add portfolio dark mode. Ceilings: portfolio first-load 180 kB; course first-load 200 kB; course on-demand 600 kB. Measure actual output; source/model correctness and accessibility still apply. See `docs/system-design/ANATOMY_GSAP_PLAN.md`.
