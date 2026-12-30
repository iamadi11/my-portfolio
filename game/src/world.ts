/** Runs the flight: input in, simulation step, frame out, and the page's own articles as panels. */
import { createScene } from './scene';
import { DRAWERS, EVENT, F, loadSim, MARKS, places, zones, type Input } from './sim';
import { createSound } from './sound';
import type { Tier } from './textures';

/** Published address of every asset, written by blood/build.mjs. */
declare const ASSETS: Record<string, string>;

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
/** Right, ahead, up. */
const KEYS: Record<string, [number, number, number]> = {
    KeyW: [0, 1, 0],
    ArrowUp: [0, 1, 0],
    KeyS: [0, -1, 0],
    ArrowDown: [0, -1, 0],
    KeyA: [-1, 0, 0],
    KeyD: [1, 0, 0],
    KeyR: [0, 0, 1],
    KeyF: [0, 0, -1],
};
/** Metres of this small universe that count as one light-year, for places without a date. */
const LIGHT_YEAR = 320;
const YEAR = 365.25 * 864e5;
/** One line for the way to each place, from what stands there and what the page says. */
const TALES: Record<string, string> = {
    'job-amby-tech': 'The newest light. This yard is still being built.',
    'job-cashfree-payments': 'Payments pass a gate here. Rules decide which go through.',
    'job-moresand-technologies': 'An older station, rebuilt while it kept flying.',
    'job-tata-1mg': 'The longest stay, and the most to show for it.',
    'job-o9-solutions': 'The first station after college.',
    'job-iiit-lucknow': 'The oldest light. It all starts here.',
    'project-eidos': 'My own projects begin here. Cut the line, and no write is lost.',
    'project-mcp-ui': 'Every version stays. One light shows which is live.',
    'project-spatial': 'A reader walks the frames and finds the slow one.',
    'project-sidecar': 'A picture arrives in pieces: rough first, then sharp.',
    'project-video-light-sync': 'The lamps take their colour from the screen.',
    'skills-languages': 'Close to the hole: the tools behind everything you saw.',
    contact: 'The last dish points outwards. The next signal is yours to send.',
};
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What the object in front of you is doing, in words. */
function reading(id: string, f: Float32Array): string {
    switch (id) {
        case 'project-eidos':
            return `${f[F.cut] ? 'Line cut' : 'Line joined'}. ${count(f[F.waiting], 'write')} waiting, ${f[F.applied]} applied, ${count(f[F.ignored], 'repeat')} ignored.`;
        case 'project-mcp-ui':
            return `${count(f[F.versions], 'version')} published. The live marker points at version ${f[F.versions]}; version 1 stays as it was.`;
        case 'project-spatial':
            return f[F.overloaded]
                ? 'One frame is over budget. The lamp warns when the reader passes it.'
                : 'Every frame is within budget.';
        case 'project-sidecar':
            return [
                'Nothing has arrived yet.',
                'The preview is showing.',
                'The full picture is showing. A late preview cannot replace it.',
            ][f[F.picture]];
        case 'project-video-light-sync':
            // Not the running numbers: a screen reader would read every one.
            return Math.abs(((f[F.screenHue] - f[F.lampHue] + 540) % 360) - 180) > 4
                ? 'The picture changed. The lamp is catching up.'
                : 'The lamp matches the picture.';
        case 'job-cashfree-payments':
            return `Rule set ${f[F.rule] + 1} of 3 holds the gate.`;
        default:
            return '';
    }
}

export async function start(
    tier: Tier,
    prefs: { calm: boolean; touch: boolean },
    progress: (done: number) => void
) {
    const canvas = $<HTMLCanvasElement>('#world');
    const [hud, prompt, hint, fade, menu, main] = ['#hud', '#prompt', '#hint', '#fade', '#menu', '#main'].map(
        (s) => $(s)
    );
    const root = document.documentElement;
    const sound = createSound();
    const url = (name: string) => {
        if (!ASSETS[name]) throw new Error(`No published asset "${name}"`);
        return ASSETS[name];
    };
    const sim = await loadSim(await (await fetch(url('game.wasm'))).arrayBuffer());
    progress(0.05);
    /** The figures each job's panel lists. Its board plays the same ones, so the page stays the only source. */
    const figures = places.map((p) => [
        ...document.querySelectorAll<HTMLElement>(`#${p.id} .figures [data-before]`),
    ]);
    const results = Object.fromEntries(
        places.map((p, i) => [
            p.id,
            figures[i].map((li) => ({
                figure: li.firstElementChild!.textContent!,
                label: li.lastElementChild!.textContent!,
                before: +li.dataset.before!,
                after: +li.dataset.after!,
            })),
        ])
    );
    // Light from N light-years away left N years ago. A place with a date stands as far out as its light is old, seen
    // from the station, so flying outwards is flying back through the career. The dates come from the page.
    const begun = places.map((p) => {
        const all = document.querySelectorAll(`#${p.id} .job-roles .role-title span`);
        const [from] = all[all.length - 1]?.textContent!.split(' –') ?? [];
        return from ? new Date(`1 ${from}`) : null;
    });
    const scale = places.map(({ at }, i) => {
        const home = places[0].at;
        const out = Math.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]);
        return begun[i] ? (out * YEAR) / Math.max(Date.now() - +begun[i], YEAR / 10) : LIGHT_YEAR;
    });
    const lightYears = (i: number, metres: number) =>
        `${Math.max(0.1, metres / scale[i]).toFixed(1)} light-years`;

    const scene = await createScene(canvas, sim, tier, url, (d) => progress(0.05 + d * 0.9), results);
    scene.refine()?.catch((e: unknown) => console.warn('Staying with light detail:', e));

    const input: Input = {
        right: 0,
        ahead: 0,
        rise: 0,
        run: false,
        lookX: 0,
        lookY: 0,
        use: false,
        close: false,
        go: -1,
        point: null,
        playing: false,
        aspect: 1,
        calm: prefs.calm,
        frameMs: 16,
        fov: 0.9,
        skip: false,
        known: +(localStorage.getItem('found') ?? 0),
        still: false,
    };
    const held = new Set<string>();
    const stick = { x: 0, y: 0 };
    let playing = false;
    let heroSeen = true;
    let active = -1;
    let near = -1;
    let quality = 1;
    let moved = false;
    let opening = false;
    let found = -1;

    // ── Signals ─────────────────────────────────────────────────────────────
    const marks = places.map((p) => {
        const el = document.createElement('div');
        el.className = 'mark';
        const far = document.createElement('small');
        const name = document.createElement('span');
        name.append(p.label, far);
        el.append(document.createElement('i'), name);
        $('#marks').append(el);
        return { el, far };
    });
    // Under each destination, one tick for every signal there; it fills when the signal is found.
    const stops = [...hud.querySelectorAll<HTMLElement>('[data-zone]')];
    const zoneOf = places.map((p) => zones.findIndex((z) => z.id === p.zone));
    const ticks = stops.map((stop) => {
        const row = document.createElement('span');
        row.className = 'ticks';
        row.ariaHidden = 'true';
        stop.append(row);
        return row;
    });
    const lamps = zoneOf.map((z) => ticks[z].appendChild(document.createElement('i')));
    let here = -1;
    /** Marks the destination you are at, or on the way to. */
    function headFor(zone: number) {
        if (zone === here) return;
        stops[here]?.removeAttribute('aria-current');
        stops[(here = zone)].setAttribute('aria-current', 'location');
    }
    headFor(0);

    // A fine line from the open panel to the thing it describes.
    const tie = document.createElement('div');
    tie.className = 'tie';
    $('#marks').append(tie);
    const panel = { left: 0, top: 0, bottom: 0 };
    const measure = () => {
        [panel.left, panel.top] = [main.offsetLeft, main.offsetTop];
        panel.bottom = panel.top + main.offsetHeight;
    };
    addEventListener('resize', measure);
    /** Draws the line, unless the panel covers its end or lies above or below it. */
    function tieTo(x: number, y: number) {
        // A sheet across the bottom is met from above, a panel at the side from its left.
        const sheet = panel.left === 0;
        const far = sheet ? panel.top - y : panel.left - x;
        const scale = sheet ? `1, ${far.toFixed(1)}` : `${far.toFixed(1)}, 1`;
        tie.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${scale})`;
        return far > 24 && (sheet || (y > panel.top && y < panel.bottom));
    }
    function signals(f: Float32Array) {
        const [w, h] = [innerWidth / 2, innerHeight / 2];
        // Names stay readable: only the few nearest the middle, or the one pointed at.
        const named = places
            .map((_, i) => [Math.hypot(f[MARKS + i * 4] * (w / h), f[MARKS + i * 4 + 1]), i])
            .filter(([d, i]) => f[MARKS + i * 4 + 3] > 0 && d < 0.55)
            .sort(([a], [b]) => a - b)
            .slice(0, 1)
            .map(([, i]) => i);
        marks.forEach(({ el, far }, i) => {
            const [x, y, d, state] = f.subarray(MARKS + i * 4, MARKS + i * 4 + 4);
            // Right beside a site its own shape says enough.
            // The open one keeps its point, to end the panel's line, except aboard the station itself.
            const seen = state > 0 && (i === active ? d > 20 && tieTo(w + x * w, h - y * h) : d > 60);
            el.hidden = !seen;
            if (i === active) tie.hidden = !seen;
            if (!seen) return;
            el.classList.toggle('is-here', i === active);
            el.style.transform = `translate(${(w + x * w).toFixed(1)}px, ${(h - y * h).toFixed(1)}px) translateY(-50%)`;
            const target = state >= 4;
            const hover = f[F.hover] === i;
            el.classList.toggle('is-found', (state & 3) === 2);
            el.classList.toggle('is-target', target || hover);
            el.classList.toggle('is-named', target || hover || named.includes(i));
            const text = lightYears(i, d);
            if (far.textContent !== text) far.textContent = text;
        });
    }
    function discovered(f: Float32Array) {
        if (f[F.found] === found) return;
        found = f[F.found];
        localStorage.setItem('found', String(found));
        const n = f[F.foundN];
        lamps.forEach((t, i) => t.classList.toggle('is-found', (found & (1 << i)) !== 0));
        $('#found').textContent =
            n === places.length ? `All ${n} signals found` : `${n} of ${places.length} signals found`;
    }

    // ── Panels ──────────────────────────────────────────────────────────────
    const open = () => $('.place.is-open') as HTMLElement | null;
    function show(i: number) {
        active = i;
        open()?.classList.remove('is-open');
        root.classList.toggle('has-panel', i >= 0);
        if (i < 0) {
            (document.activeElement as HTMLElement | null)?.blur();
            if (!prompt.hidden) prompt.focus({ preventScroll: true });
            return;
        }
        const article = document.getElementById(places[i].id)!;
        article.classList.add('is-open');
        const more = article.querySelector<HTMLDetailsElement>('.more');
        if (more) more.open = false;
        main.scrollTop = 0;
        measure();
        const title = article.querySelector<HTMLElement>('h2, h3')!;
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
    }
    const next = $<HTMLButtonElement>('#next');
    /** The story goes place by place; after the last one, back to whatever is still unseen. */
    let ahead = -1;
    function follow(f: Float32Array) {
        const missed = places.findIndex((_, i) => !(f[F.found] & (1 << i)));
        ahead = active < 0 ? -1 : active + 1 < places.length ? active + 1 : missed;
        next.hidden = ahead < 0;
        if (ahead < 0) return;
        const far = document.createElement('small');
        far.textContent = lightYears(ahead, f[MARKS + ahead * 4 + 2]);
        next.replaceChildren(`Next: ${places[ahead].label}`, far);
    }
    const tale = $('#tale');
    /** Milliseconds a line stays up. It is held while flying, and long enough after to finish reading. */
    let reading_ = 0;
    let bound = -1;
    function tell(small: string, line = '') {
        reading_ = 4000;
        const b = document.createElement('b');
        b.textContent = small;
        tale.replaceChildren(b, line);
        tale.classList.add('is-told');
    }
    function hush(ms: number, flying: boolean) {
        if (reading_ > 0 && !flying && (reading_ -= ms) <= 0) tale.classList.remove('is-told');
    }
    /** What a flight says: how old the light is where it goes. */
    function depart(i: number, metres: number) {
        const from = begun[i];
        const month = from?.toLocaleDateString('en', { month: 'long', year: 'numeric' });
        const age = from && (Math.max(Date.now() - +from, YEAR / 10) / YEAR).toFixed(1);
        tell(
            from ? `${age} light-years out. This light left in ${month}.` : `${lightYears(i, metres)} away.`,
            TALES[places[i].id]
        );
    }
    let said = '';
    function describe(f: Float32Array) {
        const text = active >= 0 ? reading(places[active].id, f) : '';
        const list = figures[active] ?? [];
        list.forEach((li, i) => li.classList.toggle('is-now', i === f[F.result] % list.length));
        const status = open()?.querySelector<HTMLElement>('.machine [role=status]');
        if (status && (text !== said || status.textContent !== text)) status.textContent = said = text;
    }
    function hintAt(text: string) {
        if (hint.textContent !== text) hint.textContent = text;
    }

    // ── Loop ────────────────────────────────────────────────────────────────
    let last = 0;
    let raf = 0;
    function tick(now: number) {
        raf = requestAnimationFrame(tick);
        const ms = Math.min(250, now - last);
        last = now;
        // Behind the page the picture only runs while the opening screen is in view.
        if (!playing && !heroSeen) return;
        input.right = stick.x;
        input.ahead = stick.y;
        input.rise = 0;
        let spin = 0;
        for (const k of held) {
            if (KEYS[k]) {
                input.right += KEYS[k][0];
                input.ahead += KEYS[k][1];
                input.rise += KEYS[k][2];
            } else if (k === 'ArrowLeft') spin -= 1;
            else if (k === 'ArrowRight') spin += 1;
        }
        input.lookX += (spin * 1.5 * ms) / 1000;
        input.run = held.has('ShiftLeft') || held.has('ShiftRight');
        input.playing = playing;
        input.aspect = innerWidth / innerHeight;
        input.frameMs = ms;
        input.fov = scene.fov(input.aspect);
        input.still = (menu as HTMLDialogElement).open;
        if (input.go >= 100) headFor(input.go - 100);
        const f = sim.step(ms / 1000, input);
        input.lookX = input.lookY = 0;
        input.use = input.close = false;
        input.go = input.known = -1;
        input.skip = false;
        if (input.point) input.point.click = false;

        quality = f[F.quality];
        scene.resize(innerWidth, innerHeight, quality);
        scene.draw(f, ms / 1000);
        if (!playing) return;

        const events = f[F.events];
        if (events & EVENT.use) sound.click();
        if (events & EVENT.found) sound.found();
        if (events & EVENT.trip) sound.rush();
        if (f[F.target] !== bound && (bound = f[F.target]) >= 0) depart(bound, f[MARKS + bound * 4 + 2]);
        if (events & EVENT.found && f[F.foundN] === places.length)
            tell(`All ${places.length} signals found.`, 'The next one is yours to send.');
        root.classList.toggle('is-jumping', f[F.rush] > 0.05);
        hush(ms, f[F.target] >= 0);
        sound.engine(f[F.speed], f[F.rush], f[F.heat]);
        const now_ = f[F.intro] < 1;
        if (now_ !== opening) root.classList.toggle('is-opening', (opening = now_));
        signals(f);
        discovered(f);
        canvas.style.cursor = f[F.hover] >= 0 ? 'pointer' : '';
        fade.style.opacity = String(f[F.fade]);
        if (events & EVENT.fell) headFor(0);
        const place = Math.max(f[F.target], f[F.active], f[F.near]);
        if (place >= 0) headFor(zoneOf[place]);
        if (f[F.active] !== active) {
            show(f[F.active]);
            follow(f);
        }
        const close = active < 0 ? f[F.near] : -1;
        if (close !== near) {
            near = close;
            prompt.hidden = near < 0;
            if (near >= 0) {
                const p = places[near];
                prompt.textContent = `Open ${p.label}`;
            }
        }
        if (!opening && Math.abs(input.right) + Math.abs(input.ahead) > 0) moved = true;
        hintAt(
            f[F.heat] > 0.35
                ? 'The hole is pulling you in. Turn away and hold Shift to leave.'
                : opening || active >= 0 || moved || near >= 0 || bound >= 0
                  ? ''
                  : prefs.touch
                    ? 'Far light is old light: fly out, and you fly back through my career. Tap a ring to go there, or drag to look.'
                    : 'Far light is old light: fly out, and you fly back through my career. Click a ring to go there, or use W A S D and drag to look.'
        );
        describe(f);
    }
    new IntersectionObserver(([e]) => (heroSeen = e.isIntersecting)).observe($('#top'));
    document.addEventListener('visibilitychange', () => {
        held.clear();
        sound.sleep(document.hidden);
    });
    let lost = false;
    canvas.addEventListener('webglcontextlost', () => {
        lost = true;
        cancelAnimationFrame(raf);
        root.classList.remove('is-live', 'to-world');
        if (playing) leave();
    });

    // ── Input ───────────────────────────────────────────────────────────────
    const typing = (e: Event) => (e.target as Element).closest?.('dialog, input, select, textarea');
    addEventListener('keydown', (e) => {
        if (!playing || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
        if (opening) input.skip = true;
        if (e.code === 'Escape') {
            if (opening) return;
            if (active >= 0) input.close = true;
            else (menu as HTMLDialogElement).showModal();
            e.preventDefault();
            return;
        }
        const onControl = (e.target as Element).closest('a, button');
        if (!e.repeat && (e.code === 'KeyE' || (e.code === 'Enter' && !onControl))) input.use = true;
        if (!e.repeat && e.code === 'KeyN' && ahead >= 0) input.go = ahead;
        // An open panel scrolls with the arrow keys instead.
        if (active < 0 && (KEYS[e.code] || e.code.startsWith('Arrow') || e.code.startsWith('Shift'))) {
            held.add(e.code);
            if (e.code.startsWith('Arrow')) e.preventDefault();
        }
    });
    addEventListener('keyup', (e) => held.delete(e.code));
    addEventListener('blur', () => held.clear());

    let drag: { id: number; x: number; y: number; far: number } | null = null;
    const at = (e: PointerEvent, click: boolean) => ({
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
        click,
    });
    canvas.addEventListener('pointerdown', (e) => {
        if (drag) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (drag?.id === e.pointerId) {
            const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
            drag.far += Math.abs(dx) + Math.abs(dy);
            [drag.x, drag.y] = [e.clientX, e.clientY];
            const rate = 1.7 / innerHeight;
            input.lookX -= dx * rate;
            input.lookY += dy * rate;
        } else if (e.pointerType === 'mouse') input.point = at(e, false);
    });
    const drop = (e: PointerEvent) => {
        if (drag?.id !== e.pointerId) return;
        const tap = e.type === 'pointerup' && drag.far < 8;
        drag = null;
        if (!tap || !playing) return;
        if (active >= 0) {
            input.close = true;
            return;
        }
        if (opening) input.skip = true;
        else input.point = at(e, true);
        moved = true;
    };
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);

    const pad = $('#stick');
    const knob = pad.firstElementChild as HTMLElement;
    let thumb = -1;
    const lean = (e: PointerEvent) => {
        if (e.pointerId !== thumb) return;
        const b = pad.getBoundingClientRect();
        const r = b.width / 2;
        let [x, y] = [(e.clientX - b.left - r) / r, (e.clientY - b.top - r) / r];
        const d = Math.hypot(x, y);
        if (d > 1) [x, y] = [x / d, y / d];
        [stick.x, stick.y] = [x, -y];
        knob.style.translate = `${x * r * 0.6}px ${y * r * 0.6}px`;
    };
    pad.addEventListener('pointerdown', (e) => {
        thumb = e.pointerId;
        pad.setPointerCapture(thumb);
        lean(e);
    });
    pad.addEventListener('pointermove', lean);
    for (const type of ['pointerup', 'pointercancel'] as const)
        pad.addEventListener(type, () => {
            thumb = -1;
            stick.x = stick.y = 0;
            knob.style.translate = '';
        });

    // ── Menu ────────────────────────────────────────────────────────────────
    const list = $('#places');
    places.forEach((p, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = p.label;
        button.dataset.place = String(i);
        const item = document.createElement('li');
        item.append(button);
        list.append(item);
    });
    const field = <T extends HTMLInputElement | HTMLSelectElement>(name: string) =>
        menu.querySelector<T>(`[name=${name}]`)!;
    const [soundBox, volume, calmBox] = ['sound', 'volume', 'calm'].map((n) => field<HTMLInputElement>(n));
    const tierBox = field<HTMLSelectElement>('tier');
    volume.value = localStorage.getItem('volume') ?? '60';
    calmBox.checked = prefs.calm;
    tierBox.value = localStorage.getItem('tier') ?? 'auto';
    menu.addEventListener('change', (e) => {
        if (e.target === tierBox) {
            localStorage.setItem('tier', tierBox.value);
            location.reload();
        }
        input.calm = calmBox.checked;
    });
    const hear = () => {
        sound.set(soundBox.checked, +volume.value / 100);
        localStorage.setItem('volume', volume.value);
    };
    soundBox.addEventListener('input', hear);
    volume.addEventListener('input', hear);

    document.addEventListener('click', (e) => {
        if (!playing) return;
        const b = (e.target as Element).closest<HTMLElement>('button');
        if (b?.dataset.zone) {
            input.close = active >= 0;
            input.go = 100 + +b.dataset.zone;
            moved = true;
        }
        if (b?.dataset.place) {
            (menu as HTMLDialogElement).close();
            input.go = +b.dataset.place;
        }
        switch (b?.dataset.do) {
            case 'use':
                input.use = true;
                break;
            case 'next':
                input.go = ahead;
                break;
            case 'close':
                input.close = true;
                break;
            case 'menu':
                held.clear();
                (menu as HTMLDialogElement).showModal();
                break;
            case 'resume':
                (menu as HTMLDialogElement).close();
                break;
            case 'leave':
                // Entered with the button: going back undoes that. Opened by itself: go on to the page.
                if (history.state?.flying) history.back();
                else location.hash = open()?.id ?? 'profile';
        }
    });
    addEventListener('popstate', () => playing && leave());

    /** `asked`: by the button, so the browser's Back should undo it. */
    function enter(asked: boolean) {
        if (playing) return;
        // The opening button then says so, and the page stays.
        if (lost) throw new Error('The graphics device was lost');
        playing = true;
        moved = false;
        if (asked) history.pushState({ flying: true }, '');
        opening = !input.calm;
        root.classList.toggle('is-opening', opening);
        root.classList.add('in-world');
        root.classList.remove('to-world');
        hud.hidden = false;
        scrollTo(0, 0);
        (document.activeElement as HTMLElement | null)?.blur();
    }
    function leave() {
        playing = opening = false;
        document.querySelectorAll<HTMLDetailsElement>('.more').forEach((d) => (d.open = true));
        const from = open();
        input.close = true;
        active = near = ahead = -1;
        reading_ = 0;
        tale.classList.remove('is-told');
        from?.classList.remove('is-open');
        root.classList.remove('in-world', 'has-panel', 'is-jumping');
        hud.hidden = prompt.hidden = true;
        root.classList.remove('is-opening');
        fade.style.opacity = '0';
        sound.set(false);
        soundBox.checked = false;
        // Reading on: land on the article that was open.
        if (from) from.scrollIntoView();
        else $('#enter').focus({ preventScroll: true });
    }

    await new Promise<void>((ready) =>
        requestAnimationFrame((now) => {
            last = now;
            tick(now);
            root.classList.add('is-live');
            ready();
        })
    );
    progress(1);
    // Read by the browser tests and the profiling script.
    Object.assign(window, {
        universe: {
            info: () => ({ calls: scene.info.render.calls, triangles: scene.info.render.triangles }),
            tier,
            F,
            DRAWERS,
            quality: () => quality,
            /** Travel, as the menu does: a place's index, or 100 + a zone's. */
            go: (n: number) => (input.go = n),
        },
    });
    return { enter, leave };
}
