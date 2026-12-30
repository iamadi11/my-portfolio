// The home page, the résumé and the 3D world, in installed Chrome so the world runs on the real GPU.
// PORTFOLIO_BASE_URL defaults to config.cjs's BASE. Timings describe this machine only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const { AXE, BASE, OUT, SIZES, pageErrors } = require('./config.cjs');

const base = process.env.PORTFOLIO_BASE_URL || BASE;
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.PORTFOLIO_CHROME || (fs.existsSync(mac) ? mac : undefined);
const shot = (name) => path.join(OUT, `home-${name}.png`);

async function audit(page, name) {
    await page.evaluate(AXE);
    const found = await page.evaluate(async () =>
        (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(
            (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`
        )
    );
    assert.deepEqual(found, [], `${name}: axe`);
    assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        `${name}: overflow`
    );
}

/** Every size and theme, without the 3D world. */
async function pages(browser) {
    await Promise.all(
        ['light', 'dark'].map(async (theme) => {
            for (const [width, height] of SIZES) {
                const context = await browser.newContext({
                    viewport: { width, height },
                    reducedMotion: 'reduce',
                });
                await context.addInitScript((t) => localStorage.setItem('portfolio-theme', t), theme);
                const page = await context.newPage();
                const errors = pageErrors(page);
                for (const route of ['/', '/resume']) {
                    await page.goto(base + route, { waitUntil: 'networkidle' });
                    await audit(page, `${route} ${width} ${theme}`);
                    const label = `${route === '/' ? 'page' : 'resume'}-${width}-${theme}`;
                    await page.screenshot({ path: shot(label), fullPage: true });
                }
                assert.deepEqual(errors, [], `${width} ${theme}: console`);
                await context.close();
            }
        })
    );
}

/** Everything is readable and linked with scripts off. */
async function plain(browser) {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(base);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('#enter').isVisible(), false, 'no dead 3D button');
    for (const id of ['profile', 'experience', 'projects', 'toolkit', 'contact'])
        assert.ok(await page.locator(`#${id}`).isVisible(), id);
    assert.ok(await page.locator('#contact a[href^="mailto:"], .contact-mail[href^="mailto:"]').count());
    assert.ok(await page.locator('a[href="/resume"]').count());
    assert.ok(await page.locator('a[href="/learn"]').count());
    await context.close();
}

const active = (page) => page.evaluate(() => document.querySelector('.place.is-open')?.id ?? null);
const until = (page, id) =>
    page.waitForFunction((want) => (document.querySelector('.place.is-open')?.id ?? null) === want, id, {
        timeout: 15000,
    });

async function enter(page) {
    const t = Date.now();
    await page.locator('#enter').click();
    await page.waitForFunction(() => document.documentElement.classList.contains('in-world'), null, {
        timeout: 40000,
    });
    return Date.now() - t;
}

/** Real frame times over two seconds. */
const frames = (page) =>
    page.evaluate(
        () =>
            new Promise((done) => {
                const at = [];
                const tick = (t) => {
                    at.push(t);
                    if (t - at[0] < 2000) return requestAnimationFrame(tick);
                    const gaps = at
                        .slice(1)
                        .map((v, i) => v - at[i])
                        .sort((a, b) => a - b);
                    const pick = (q) => +gaps[Math.floor(gaps.length * q)].toFixed(1);
                    done({
                        fps: +((1000 / (at.at(-1) - at[0])) * gaps.length).toFixed(1),
                        median: pick(0.5),
                        p95: pick(0.95),
                        ...universe.info(),
                        quality: +universe.quality().toFixed(2),
                        tier: universe.tier,
                    });
                };
                requestAnimationFrame(tick);
            })
    );

async function desktop(browser) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = pageErrors(page);
    await page.goto(base, { waitUntil: 'networkidle' });
    console.log(`  opened in ${await enter(page)} ms`);
    await page.waitForTimeout(1500);
    console.log('  arrival', JSON.stringify(await frames(page)));
    await page.screenshot({ path: shot('world-start') });
    assert.equal(await page.locator('[name=sound]').isChecked(), false, 'sound starts off');

    // Flying with the keyboard moves the picture.
    const before = await page.locator('#world').screenshot();
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1200);
    await page.keyboard.up('KeyW');
    assert.ok(!before.equals(await page.locator('#world').screenshot()), 'flying changes the view');

    // Every place opens its own article from the menu and closes with Escape.
    const places = await page.locator('#places button').count();
    assert.ok(places >= 18, `${places} places`);
    for (let i = 0; i < places; i++) {
        await page.locator('[data-do=menu]').click();
        await page.locator(`#places button[data-place="${i}"]`).click();
        await page.waitForFunction(() => document.querySelector('.place.is-open'), null, { timeout: 15000 });
        const id = await active(page);
        assert.equal(await page.locator('.place:visible').count(), 1, `${id}: one article`);
        if ([0, 2, 6, 7, places - 1].includes(i)) {
            await page.waitForTimeout(1300);
            await page.screenshot({ path: shot(`world-${id}`) });
        }
        if (i === 4) await audit(page, 'open panel');
        await page.keyboard.press('Escape');
        await until(page, null);
    }

    assert.match(
        await page.locator('#found').textContent(),
        new RegExp(`^All ${places} signals`),
        'every signal counted'
    );

    // An instrument answers E, and says so in words.
    await page.locator('[data-zone="1"], [data-zone="2"]').first().waitFor();
    await page.locator('[data-do=menu]').click();
    await page.locator('#places button', { hasText: 'Eidos' }).click();
    await until(page, 'project-eidos');
    const status = page.locator('#project-eidos .machine [role=status]');
    await page.waitForFunction(
        () => document.querySelector('#project-eidos .machine [role=status]').textContent,
        null
    );
    const said = await status.textContent();
    await page.locator('#project-eidos [data-do=use]').click();
    await page.waitForFunction(
        (old) => document.querySelector('#project-eidos .machine [role=status]').textContent !== old,
        said
    );
    await page.keyboard.press('Escape');
    await until(page, null);
    console.log('  lab', JSON.stringify(await frames(page)));

    // Back leaves the world and gives the whole page back.
    await page.goBack();
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('in-world')), false);
    assert.ok(await page.locator('#experience').isVisible());
    assert.deepEqual(errors, [], 'console');
    await context.close();
}

async function phone(browser) {
    const context = await browser.newContext({
        viewport: { width: 402, height: 874 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
    });
    const page = await context.newPage();
    const errors = pageErrors(page);
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.screenshot({ path: shot('phone-hero') });
    await enter(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: shot('phone-start') });
    console.log('  phone size', JSON.stringify(await frames(page)));
    assert.ok(await page.locator('#stick').isVisible(), 'touch stick');
    await page.locator('[data-zone="1"]').tap();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: shot('phone-zone') });
    await page.locator('[data-do=menu]').tap();
    await page.screenshot({ path: shot('phone-menu') });
    await page.locator('#places button', { hasText: 'Eidos' }).tap();
    await until(page, 'project-eidos');
    await page.waitForTimeout(1300);
    await page.screenshot({ path: shot('phone-panel') });
    await audit(page, 'phone panel');
    await page.locator('#project-eidos [data-do=close], [data-do=close]:visible').first().tap();
    await until(page, null);
    assert.deepEqual(errors, [], 'console');
    await context.close();
}

/** Software graphics: the world says it cannot open and the page is untouched. */
async function software() {
    const browser = await chromium.launch({
        executablePath,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.locator('#enter').click();
    await page.waitForFunction(() => document.querySelector('#enter').disabled);
    assert.match(await page.locator('#enter').textContent(), /cannot draw/);
    assert.ok(await page.locator('#experience').isVisible());
    await browser.close();
}

(async () => {
    const browser = await chromium.launch({ executablePath, args: ['--use-angle=metal', '--enable-gpu'] });
    let failed = 0;
    const only = process.argv.slice(2);
    for (const check of [pages, plain, software, desktop, phone]) {
        if (only.length && !only.includes(check.name)) continue;
        const t = Date.now();
        try {
            await check(browser);
            console.log(`PASS  ${check.name} (${Date.now() - t} ms)`);
        } catch (error) {
            failed++;
            console.log(`FAIL  ${check.name}\n${error.stack}`);
        }
    }
    await browser.close();
    process.exit(failed ? 1 : 0);
})();
