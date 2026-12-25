import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  REVIEW_MEDIA_ITEMS,
  buildPosterSvgFallback,
  getReviewMediaCounts,
  shouldOpenVideoModal,
} from './reviewMedia.ts';

test('REVIEW_MEDIA_ITEMS includes all 5 videos and 4 photos with valid public/media paths', () => {
  const counts = getReviewMediaCounts(REVIEW_MEDIA_ITEMS);
  assert.equal(counts.total, 9);
  assert.equal(counts.videos, 5);
  assert.equal(counts.photos, 4);

  const publicRoot = path.resolve(process.cwd(), 'public');
  for (const item of REVIEW_MEDIA_ITEMS) {
    assert.ok(item.src.startsWith('/media/'), `expected /media/ src for ${item.id}`);
    const posterOnDisk = path.join(publicRoot, item.src.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(posterOnDisk), `missing image/poster file on disk: ${posterOnDisk}`);
    if (item.mediaType === 'video') {
      const videoSrc = item.videoSrc ?? '';
      assert.ok(videoSrc.startsWith('/media/video_'), `expected /media/video_* path for ${item.id}`);
      const videoOnDisk = path.join(publicRoot, videoSrc.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(videoOnDisk), `missing video file on disk: ${videoOnDisk}`);
      assert.equal(shouldOpenVideoModal(item), true);
    } else {
      assert.equal(shouldOpenVideoModal(item), false);
    }
  }
});

test('buildPosterSvgFallback escapes special XML characters and returns a data URI', () => {
  const uri = buildPosterSvgFallback('A & B <test>', 'Reel "One"');
  assert.ok(uri.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(uri.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.ok(decoded.includes('A  B test'));
  assert.ok(decoded.includes('Reel One'));
});
