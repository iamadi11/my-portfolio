import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { stamp } from '../../blood/stamp.mjs';

/** The Blood pages are committed because Vercel has no Blood toolchain; this fails when they are out of date. */
it('the published pages match their sources (run `node blood/build.mjs`)', () => {
    const built = JSON.parse(readFileSync(new URL('../../blood/stamp.json', import.meta.url), 'utf8'));
    expect(stamp()).toEqual(built);
});
