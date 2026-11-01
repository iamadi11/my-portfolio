# Motion production boards

## A · Journal replay (primary Figure)
1. Outcome: a client retains writes offline and reuses their identity on replay.
2. Basis: Eidos description, existing reducer and explicit server-deduplication boundary. In-memory simulation, not IndexedDB persistence proof.
3. Composition: bounded journal, clear pending and accepted lanes; paper cards labeled W01 etc, single connection gate; counts in HTML.
4. Initial: offline, zero pending and accepted.
5. Trigger: Add write button.
6. Sequence: append named card to pending. Reconnect opens gate; cards move to accepted preserving names. Disconnect returns gate to offline. Reset clears model and pose.
7. Timing: arrival 280ms power2.out; gate 180ms; replay 500ms with 80ms offset; count updates agree with final state. No repeat.
8. Camera fixed.
9. Active card olive/oxide; no flashing/emissive material.
10. Native controls Add write, reconnect/disconnect, reset; capacity visible; controls disable only when necessary.
11. aria-live concise state readout; accessible plain-language explanation of API deduplication contract.
12. Final: accepted cards keep identifiers; no false exactly-once guarantee.
13. Replay possible after reset; interrupted actions cancel prior timeline and render authoritative state.
14. Mobile: stacked lanes and wraps; no horizontally hidden controls.
15. Reduced motion: zero-duration pose, identical results/readout.
16. Tests: offline writes retained; reconnect moves all pending; identifiers unchanged; six-card cap if existing model used; disconnect/reset work mid-animation.
17. Budget: no RAF while idle; no React setState per animation frame; scoped useGSAP and lifecycle cleanup.

## B · Project inspection
1–3. Outcome: technical depth optional; semantic details/summary exposes decisions, constraints and limits. Basis SITE and existing verified project configs. Composition stays in document flow.
4–7. Collapsed initially. Native click/Enter opens readable content; 150ms chevron rotation only. Text appears immediately.
8–9. Fixed camera, no lighting changes.
10–13. Native disclosure, visible focus, close reverses chevron, no lost scroll focus.
14–15. Mobile same content, reduced motion instant.
16–17. Verify keyboard and no clipped content; no animation ticker required.

## C · Reading/edition feedback
1–3. Theme switch changes paper, ink and accent; navigation points to real anchors. No invented progress animation.
4–7. Persisted/system initial theme, click chooses edition, 180ms color transition; hash jump respects reduced motion.
8–9. No camera or lights.
10–13. Native labeled buttons and links, current state visible; rerender never resets journal.
14–15. Compact navigation wraps at 360; instantaneous reduced-motion edition change.
16–17. Check both themes, keyboard reachability and learning isolation; CSS transition only, no GSAP loop.

## A revision · retained identity rather than repeated entrances
Continuation review found all-card entrance motion violated the intended continuity. Use pre/post measured position of the same `data-write-id` to animate only cards whose lane changes. 180ms gate →500ms lane travel,80ms stagger; old accepted cards remain stationary. Static three-stage guide explains empty initial scene. Reset cancels transition; resize settles; reduced motion instantly renders same truth. Exact implementation and checks in production brief continuation addendum. Capture an intermediate replay pose as well as final counts; never equate a final-state screenshot with verified causal motion.
