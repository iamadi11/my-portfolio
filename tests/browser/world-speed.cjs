// Frame times of the 3D world per quality tier and place, in installed Chrome. A measurement, not a pass/fail
// test: numbers describe this machine and this load. Usage: node tests/browser/world-speed.cjs [tier ...]
const { chromium } = require('playwright');

const { BASE } = require('./config.cjs');

const tiers = process.argv.slice(2);
(async () => {
    const browser = await chromium.launch({
        executablePath:
            process.env.PORTFOLIO_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        args: ['--use-angle=metal', '--enable-gpu'],
    });
    for (const tier of tiers.length ? tiers : ['high', 'balanced', 'low']) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
        await page.addInitScript((t) => localStorage.setItem('tier', t), tier);
        let bytes = 0;
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Network.enable');
        cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
        await page.goto(BASE, { waitUntil: 'networkidle' });
        const first = bytes;
        const t = Date.now();
        await page.click('#enter');
        await page.waitForFunction(() => document.documentElement.classList.contains('in-world'), null, {
            timeout: 60000,
        });
        console.log(
            `${tier}: page ${(first / 1e3).toFixed(0)} kB, world +${((bytes - first) / 1e6).toFixed(1)} MB, opened in ${Date.now() - t} ms`
        );
        for (const [zone, name] of ['arrival', 'career', 'projects', 'toolkit', 'contact'].entries()) {
            await page.click(`[data-zone="${zone}"]`);
            await page.waitForTimeout(3500);
            const r = await page.evaluate(
                () =>
                    new Promise((done) => {
                        const at = [];
                        const tick = (now) => {
                            at.push(now);
                            if (now - at[0] < 2000) return void requestAnimationFrame(tick);
                            const gaps = at
                                .slice(1)
                                .map((v, i) => v - at[i])
                                .sort((a, b) => a - b);
                            const q = (n) => gaps[Math.floor(gaps.length * n)].toFixed(1);
                            const { calls, triangles } = window.universe.info();
                            done(
                                `${((1000 * gaps.length) / (at.at(-1) - at[0])).toFixed(0)} fps, median ${q(0.5)} ms, p95 ${q(0.95)} ms, ${calls} calls, ${(triangles / 1e6).toFixed(2)}M triangles, scale ${window.universe.quality().toFixed(2)}`
                            );
                        };
                        requestAnimationFrame(tick);
                    })
            );
            console.log(`  ${name}: ${r}`);
        }
        await page.close();
    }
    await browser.close();
})();
