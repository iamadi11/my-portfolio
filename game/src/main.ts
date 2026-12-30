/** Page script. Small on purpose: the 3D world is a separate download that starts once the first picture is up. */
import type { Tier } from './textures';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const enter = $<HTMLButtonElement>('#enter');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;

/** What this device can draw, from what it reports. `null`: no usable graphics, so the page stays a page. */
function detect(): Tier | null {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return null;
    const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 4;
    if (touch) return memory >= 6 && cores >= 6 ? 'balanced' : 'low';
    if (memory < 8 || cores < 8 || /intel|uhd|iris|mali|adreno/i.test(gpu))
        return cores < 4 ? 'low' : 'balanced';
    return 'high';
}

/** Asked for late: opening a graphics context can block a phone for a second. */
let known: Tier | null | undefined;
function tier(): Tier | null {
    if (known === undefined) {
        const saved = localStorage.getItem('tier') as Tier | 'auto' | null;
        known = detect();
        if (known && saved && saved !== 'auto') known = saved;
    }
    return known;
}

type World = Awaited<ReturnType<(typeof import('./world'))['start']>>;
let loading: Promise<World> | null = null;
function load(): Promise<World> {
    loading ??= import('./world').then(({ start }) =>
        start(tier()!, { calm, touch }, (done) => {
            if (enter.dataset.waiting) enter.textContent = `Charting the sky, ${Math.round(done * 100)}%`;
        })
    );
    // A dropped connection may be back by the next press.
    loading.catch(() => (loading = null));
    return loading;
}

const root = document.documentElement;
/** Gives the whole page back, wherever the opening had got to. */
const toPage = () => root.classList.remove('to-world');

/** `asked`: the visitor pressed the button. Otherwise the visit opens in the world by itself, and fails quietly. */
async function open(asked: boolean) {
    if (!tier()) {
        toPage();
        if (!asked) return;
        enter.textContent = 'This device cannot draw the 3D world. The page below has everything.';
        enter.disabled = true;
        return;
    }
    enter.dataset.waiting = '1';
    enter.textContent = 'Charting the sky';
    try {
        const world = await load();
        // The live picture holds for a breath before the flight starts.
        if (!asked) await new Promise((go) => setTimeout(go, 1200));
        if (asked || root.classList.contains('to-world')) world.enter(asked);
        enter.textContent = 'Start exploring';
    } catch (error) {
        console.error(error);
        toPage();
        enter.textContent = 'The 3D world could not open. The page below has everything.';
        enter.disabled = true;
    }
    delete enter.dataset.waiting;
}

if ('WebGL2RenderingContext' in window) {
    enter.hidden = false;
    enter.addEventListener('click', () => open(true));
    // After the first picture is up, so nothing here delays it.
    if (root.classList.contains('to-world'))
        addEventListener('load', () => requestAnimationFrame(() => setTimeout(() => open(false), 100)));
}
// Every link to a part of the page, "Read as a page" among them, means the page.
addEventListener('hashchange', async () => {
    if (!location.hash) return;
    toPage();
    if (root.classList.contains('in-world')) (await load()).leave();
    document.querySelector(location.hash)?.scrollIntoView();
});

document.addEventListener('click', async (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-do]');
    if (button?.dataset.do === 'copy') {
        const mail = $('.contact-mail').textContent!;
        const said = await navigator.clipboard.writeText(mail).then(
            () => 'Copied',
            () => mail
        );
        button.textContent = said;
        setTimeout(() => (button.textContent = 'Copy email'), 2000);
    }
    if (button?.dataset.do === 'theme') {
        const dark =
            getComputedStyle(root).colorScheme.trim() === 'dark' ||
            (root.dataset.portfolioTheme ?? '') === 'dark';
        const next =
            dark || (!root.dataset.portfolioTheme && matchMedia('(prefers-color-scheme: dark)').matches)
                ? 'light'
                : 'dark';
        root.dataset.portfolioTheme = next;
        localStorage.setItem('portfolio-theme', next);
    }
});

if ('serviceWorker' in navigator && location.hostname !== 'localhost')
    addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
