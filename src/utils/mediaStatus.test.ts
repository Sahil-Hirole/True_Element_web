import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMediaManifestFiles } from './mediaStatus.ts';

test('parseMediaManifestFiles separates front photos, back nutrition photos, and videos', () => {
  const manifest = parseMediaManifestFiles({
    products: [
      'te-hp-muesli-fruits.jpg',
      'te-hp-muesli-fruits-back.jpg',
      'te-hp-muesli-dark-choco.jpg',
      'notes.txt',
    ],
    videos: [
      'te-hp-muesli-fruits.mp4',
      'te-hp-muesli-dark-choco.mp4',
      'readme.md',
    ],
  });

  assert.equal(manifest.loaded, true);
  assert.equal(manifest.photos.has('te-hp-muesli-fruits'), true);
  assert.equal(manifest.photos.has('te-hp-muesli-dark-choco'), true);
  assert.equal(manifest.photos.has('te-hp-muesli-fruits-back'), false);
  assert.equal(manifest.backPhotos.has('te-hp-muesli-fruits'), true);
  assert.equal(manifest.backPhotos.has('te-hp-muesli-dark-choco'), false);
  assert.equal(manifest.videos.has('te-hp-muesli-fruits'), true);
  assert.equal(manifest.videos.has('te-hp-muesli-dark-choco'), true);
  assert.equal(manifest.videos.has('te-hp-oats'), false);
});
