/** Page script. Small on purpose: the 3D world is a separate download that starts only when it is wanted. */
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

if ('WebGL2RenderingContext' in window) {
    enter.hidden = false;
    enter.addEventListener('click', async () => {
        if (!tier()) {
            enter.textContent = 'This device cannot draw the 3D world. The page below has everything.';
            enter.disabled = true;
            return;
        }
        enter.dataset.waiting = '1';
        enter.textContent = 'Charting the sky';
        try {
            (await load()).enter();
            enter.textContent = 'Start exploring';
        } catch (error) {
            console.error(error);
            enter.textContent = 'The 3D world could not open. The page below has everything.';
            enter.disabled = true;
        }
        delete enter.dataset.waiting;
    });
    // On capable computers the still picture comes alive, but only once someone is really here.
    const data = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!touch && !calm && !data) {
        const wake = () => {
            for (const e of ['pointermove', 'keydown', 'wheel']) removeEventListener(e, wake);
            if (tier() && tier() !== 'low') load().catch((error) => console.error(error));
        };
        for (const e of ['pointermove', 'keydown', 'wheel']) addEventListener(e, wake, { passive: true });
    }
}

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
        const root = document.documentElement;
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
