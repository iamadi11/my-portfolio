/** Renders game/sky/galaxy.html in Chrome and saves the sky. Run by hand when the sky changes:
 *  node game/sky/bake.mjs [out.webp] [4096x2048] [x,y,z,zoom: look one way instead] */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

const [out = join(import.meta.dirname, '../assets/heavens.webp'), size = '4096x2048', look = '0,0,0,0'] =
    process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
const page = await browser.newPage();
await page.goto(`file://${join(import.meta.dirname, 'galaxy.html')}?size=${size}&look=${look}`);
await page.waitForFunction('window.done', null, { timeout: 300_000 });
const done = await page.evaluate('window.done');
if (done !== true) throw new Error(done);
const png = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
await browser.close();
writeFileSync(
    out,
    await sharp(Buffer.from(png.split(',')[1], 'base64'))
        .webp({ quality: 90, smartSubsample: true })
        .toBuffer()
);
