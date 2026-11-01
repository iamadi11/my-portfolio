/* Production browser coverage. PORTFOLIO_BASE_URL defaults to http://127.0.0.1:3101.
 * Uses installed Chrome when Playwright's bundled browser is unavailable.
 * Lab timings are observations of this machine, never field Core Web Vitals. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:3101';
const output = path.resolve('test-results/portfolio');
fs.mkdirSync(output, { recursive: true });
(async () => {
    const executablePath =
        process.env.PORTFOLIO_CHROME ||
        (process.platform === 'darwin'
            ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
            : undefined);
    const browser = await chromium.launch({ executablePath });
    const report = { variants: [], errors: [], interaction: [], lab: [] };
    try {
        for (const width of [360, 390, 768, 1024, 1440, 1920]) {
            for (const theme of ['light', 'dark']) {
                const context = await browser.newContext({
                    viewport: { width, height: 900 },
                    reducedMotion: 'reduce',
                });
                await context.addInitScript((value) => localStorage.setItem('portfolio-theme', value), theme);
                const page = await context.newPage();
                page.on('pageerror', (error) => report.errors.push(error.message));
                await page.goto(base, { waitUntil: 'networkidle' });
                await page.getByLabel('Portfolio appearance').selectOption(theme);
                for (const details of await page.locator('details').all())
                    await details.evaluate((node) => {
                        node.open = true;
                    });
                const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
                assert.equal(overflow, false, `${width}/${theme} overflow`);
                await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
                const violations = await page.evaluate(async () =>
                    (
                        await axe.run(document, {
                            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
                        })
                    ).violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) }))
                );
                report.variants.push({ width, theme, overflow, violations });
                await page.screenshot({ path: path.join(output, `${width}-${theme}.png`), fullPage: true });
                await context.close();
            }
        }
        const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await context.newPage();
        await page.goto(base, { waitUntil: 'networkidle' });
        const add = page.getByRole('button', { name: 'Add write' });
        const reconnect = page.getByRole('button', { name: 'Reconnect & replay' });
        const reset = page.getByRole('button', { name: 'Reset' });
        await add.focus();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Space');
        assert.equal(await page.locator('.fj-lane').first().locator('.fj-card').count(), 2);
        await reconnect.focus();
        await page.keyboard.press('Enter');
        await page.waitForTimeout(800);
        const accepted = await page.locator('.fj-lane').nth(1).innerText();
        assert.match(accepted, /W01/);
        assert.match(accepted, /W02/);
        report.interaction.push('Keyboard writes and replay preserve W01/W02');
        const existing = page.locator('[data-write-id="1"]');
        const existingBox = await existing.boundingBox();
        await add.click();
        const existingAfter = await existing.boundingBox();
        assert.ok(
            Math.abs(existingBox.x - existingAfter.x) < 1 && Math.abs(existingBox.y - existingAfter.y) < 1,
            'accepted cards stay still when adding a write'
        );
        report.interaction.push('Accepted writes remain stationary during a new online write');

        await page.getByRole('button', { name: 'Disconnect' }).click();
        await add.click();
        await reconnect.click();
        await reset.click();
        await page.waitForTimeout(900);
        assert.equal(await page.locator('.fj-card').count(), 0);
        report.interaction.push('Reset interrupts replay without stale cards');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await add.click();
        await reconnect.click();
        await page.waitForTimeout(50);
        assert.match(await page.locator('.fj-lane').nth(1).innerText(), /W01/);
        report.interaction.push('Reduced motion preserves state');
        await reset.click();
        for (let i = 0; i < 6; i++) await add.click();
        assert.equal(await add.isDisabled(), true);
        report.interaction.push('Six-write capacity enforced');
        await context.close();
        const noJS = await browser.newContext({ javaScriptEnabled: false });
        const plain = await noJS.newPage();
        await plain.goto(base);
        assert.equal(await plain.locator('h1').count(), 1);
        assert.ok(await plain.locator('#contact a[href^="mailto:"]').count());
        assert.equal((await plain.locator('#assemblies article').count()) >= 4, true);
        report.interaction.push('Content/contact rendered without JavaScript');
        await noJS.close();
        for (let run = 0; run < 3; run++) {
            const lab = await browser.newContext({ viewport: { width: 390, height: 844 } });
            const p = await lab.newPage();
            await p.addInitScript(() => {
                window.__lab = { lcp: 0, cls: 0, longTasks: [] };
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries()) window.__lab.lcp = e.startTime;
                }).observe({ type: 'largest-contentful-paint', buffered: true });
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__lab.cls += e.value;
                }).observe({ type: 'layout-shift', buffered: true });
                new PerformanceObserver((list) => {
                    window.__lab.longTasks.push(...list.getEntries().map((e) => e.duration));
                }).observe({ type: 'longtask', buffered: true });
            });
            const cdp = await lab.newCDPSession(p);
            await cdp.send('Network.enable');
            await cdp.send('Network.emulateNetworkConditions', {
                offline: false,
                latency: 150,
                downloadThroughput: 200000,
                uploadThroughput: 93750,
            });
            await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
            await p.goto(base, { waitUntil: 'networkidle' });
            await p.waitForTimeout(1500);
            report.lab.push(
                await p.evaluate(() => ({
                    ...window.__lab,
                    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
                    resources: performance
                        .getEntriesByType('resource')
                        .filter((e) => e.initiatorType === 'script')
                        .map((e) => ({
                            name: new URL(e.name).pathname,
                            transferBytes: e.transferSize,
                            encodedBytes: e.encodedBodySize,
                        })),
                }))
            );
            await lab.close();
        }
        assert.equal(report.errors.length, 0);
        assert.equal(report.variants.flatMap((v) => v.violations).length, 0, 'axe violations');
    } finally {
        fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
        await browser.close();
    }
    console.log(JSON.stringify(report, null, 2));
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
