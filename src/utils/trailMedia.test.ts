import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DOORWAY_BANNER_IMAGES, TRAIL_IMAGES } from './trailMedia.ts';

test('Doorway banner images and TRAIL_IMAGES exist in public/images/', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const required = [...DOORWAY_BANNER_IMAGES, ...TRAIL_IMAGES];
  assert.ok(TRAIL_IMAGES.length >= 2);
  for (const rel of required) {
    assert.ok(rel.startsWith('/images/'), `expected /images/ path: ${rel}`);
    const full = path.join(publicDir, rel.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(full), `missing image file on disk: ${full}`);
  }
});
