/**
 * Builds the site into `public/b`: the Blood simulation (WebAssembly), the 3D page script, the models and textures,
 * and the pages, which Blood renders to HTML. Records what they were built from.
 *
 *   node blood/build.mjs           check, lint, test, compile, render
 *   node blood/build.mjs --quick   compile and render only
 *
 * The output is committed, so Vercel needs no Blood toolchain. `blood/stamp.json` lets
 * `src/lib/blood-build.test.ts` fail when a source changed and the pages were not rebuilt.
 */
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { layout } from './layout.mjs';
import { stamp } from './stamp.mjs';
import { PROJECT_STORIES } from '../src/content/project-stories.ts';
import { SITE } from '../src/content/site.ts';
import { PORTFOLIO_APPEARANCE_BOOTSTRAP } from '../src/lib/appearance.ts';
import {
    describe,
    GOOGLE_SITE_VERIFICATION,
    keywords,
    PRODUCTION_ORIGIN,
    structuredData,
} from '../src/lib/seo.ts';

const here = import.meta.dirname;

/** Apple's clang has no wasm32 target, so prefer Homebrew's LLVM when it is installed. */
const env = { ...process.env, PATH: `${join(homedir(), '.blood/bin')}:${process.env.PATH}` };
for (const [name, path] of [
    ['BLOOD_CC', '/opt/homebrew/opt/llvm/bin/clang'],
    ['BLOOD_WASM_LD', '/opt/homebrew/opt/lld/bin/wasm-ld'],
])
    if (!env[name] && existsSync(path)) env[name] = path;

function run(command, ...args) {
    console.log(`> ${command} ${args.join(' ')}`);
    const { status, error } = spawnSync(command, args, { cwd: here, env, stdio: 'inherit' });
    if (error) throw error;
    if (status !== 0) process.exit(status ?? 1);
}

const { profile, projects, practice } = SITE;
const role = ({ org, role, period, location = '', stack = '', highlights = [] }) => ({
    org,
    role,
    period,
    location,
    stack,
    highlights,
});

const content = {
    origin: PRODUCTION_ORIGIN,
    name: profile.name,
    role: profile.role,
    statement: profile.statement,
    location: profile.location,
    status: profile.status,
    email: profile.email,
    phone: profile.phone,
    links: profile.links,
    projects: projects.map(({ id, title, summary, stack, links }) => {
        if (!PROJECT_STORIES[id]) throw new Error(`No project story for "${id}"`);
        return { id, title, summary, stack, links, ...PROJECT_STORIES[id] };
    }),
    skills: practice.skills,
    experience: practice.experience.map(role),
    education: practice.education.map(role),
    description: describe(SITE),
    keywords: keywords(SITE).join(', '),
    // `<` escaped so no value can close the script element.
    structured_data: JSON.stringify(structuredData(SITE, PRODUCTION_ORIGIN)).replaceAll('<', '\\u003c'),
    appearance: PORTFOLIO_APPEARANCE_BOOTSTRAP,
    google_verification: GOOGLE_SITE_VERIFICATION,
};

const root = join(here, '..');
const out = join(root, 'public/b');
const target = join(here, 'target');
mkdirSync(target, { recursive: true });
layout();

if (!process.argv.includes('--quick')) {
    run('blood', 'check', '--all-errors');
    run('blood', 'lint');
    for (const pkg of ['game', 'site']) run('blood', 'test', pkg, '--engine', 'native', '--release');
}
run(
    'blood',
    'build',
    'game.game_init',
    '-o',
    'target/game.wasm',
    '--emit',
    'cdylib',
    '--target',
    'wasm32-unknown-unknown',
    '--opt',
    '3',
    '--lto',
    'full'
);

// Every asset gets its content hash in its name, so it can be cached forever.
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
const assets = {};
const models = join(root, 'game/assets');
for (const file of [
    join(target, 'game.wasm'),
    ...readdirSync(models)
        .sort()
        .map((f) => join(models, f)),
]) {
    const name = basename(file);
    const model = extname(name) === '.glb'; // Hosts do not compress models, so they are gzipped here.
    const bytes = model ? gzipSync(readFileSync(file), { level: 9 }) : readFileSync(file);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
    const published = `/b/assets/${basename(name, extname(name))}-${hash}${model ? '.bin' : extname(name)}`;
    writeFileSync(join(root, 'public', published), bytes);
    assets[name] = published;
}

const { metafile } = await build({
    entryPoints: [join(root, 'game/src/main.ts')],
    outdir: join(out, 'assets'),
    entryNames: 'home-[hash]',
    chunkNames: 'world-[hash]',
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target: 'es2022',
    define: { ASSETS: JSON.stringify(assets) },
    metafile: true,
    logLevel: 'warning',
});
const script = Object.keys(metafile.outputs).find((f) => basename(f).startsWith('home-'));

Object.assign(content, {
    script: `/b/assets/${basename(script)}`,
    poster_wide: assets['poster_wide.webp'],
    poster_tall: assets['poster_tall.webp'],
});
writeFileSync(join(target, 'content.json'), JSON.stringify(content));
run('blood', 'build', 'site.main', '-o', 'target/site');
run('./target/site');

// A place in the world with no article on the page would open an empty panel.
const { places } = JSON.parse(readFileSync(join(root, 'game/world.json'), 'utf8'));
const html = readFileSync(join(out, 'index.html'), 'utf8');
const missing = places.filter((p) => !html.includes(`id="${p.id}"`)).map((p) => p.id);
if (missing.length) throw new Error(`The page has no article for: ${missing.join(', ')}`);

writeFileSync(join(here, 'stamp.json'), `${JSON.stringify(stamp(), null, 4)}\n`);
