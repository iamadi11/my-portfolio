/** Content hashes of everything the Blood pages are built from, and of the pages themselves. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

const INPUTS = [
    'blood/build.mjs',
    'blood/workspace.blood',
    'blood/package.lock',
    'blood/layout.mjs',
    'blood/game',
    'blood/site',
    'game/assets',
    'game/src',
    'game/world.json',
    'src/content/project-stories.ts',
    'src/content/site.ts',
    'src/lib/appearance.ts',
    'src/lib/seo.ts',
];

function files(path) {
    try {
        return readdirSync(join(root, path), { recursive: true, withFileTypes: true })
            .filter((f) => f.isFile() && !f.name.startsWith('.'))
            .map((f) => join(f.parentPath, f.name).slice(root.length + 1));
    } catch (error) {
        if (error.code === 'ENOTDIR') return [path];
        throw error;
    }
}

function hash(paths) {
    const sum = createHash('sha256');
    for (const file of paths.flatMap(files).sort())
        sum.update(`${file}\0`).update(readFileSync(join(root, file)));
    return sum.digest('hex');
}

export const stamp = () => ({ inputs: hash(INPUTS), output: hash(['public/b']) });
