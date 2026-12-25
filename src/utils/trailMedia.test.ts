import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS } from '../data/catalog.ts';
import { buildProductPlaceholderSvg, resolveProductImageSrc } from './productFallback.ts';
import { DOORWAY_BANNER_IMAGES, TRAIL_IMAGES } from './trailMedia.ts';

test('Doorway banner images and 8+ TRAIL_IMAGES exist in public/images/', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const required = [...DOORWAY_BANNER_IMAGES, ...TRAIL_IMAGES];
  assert.ok(TRAIL_IMAGES.length >= 8, `expected at least 8 trail images, got ${TRAIL_IMAGES.length}`);
  for (const rel of required) {
    assert.ok(rel.startsWith('/images/'), `expected /images/ path: ${rel}`);
    const full = path.join(publicDir, rel.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(full), `missing image file on disk: ${full}`);
  }
});

test('All catalog products have verified local packshot files in public/images/products/', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  assert.equal(PRODUCTS.length, 13);
  for (const product of PRODUCTS) {
    assert.ok(
      typeof product.imageUrl === 'string' && product.imageUrl.startsWith('/images/products/'),
      `missing /images/products/ imageUrl for ${product.id}`,
    );
    const full = path.join(publicDir, product.imageUrl.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(full), `missing product packshot on disk for ${product.id}: ${full}`);
    assert.equal(resolveProductImageSrc(product, false), product.imageUrl);
  }
});

test('buildProductPlaceholderSvg returns a valid escaped SVG data URI', () => {
  const uri = buildProductPlaceholderSvg('Oats <28g> & Seeds', '400g', '#a83a5a');
  assert.ok(uri.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(uri.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.ok(decoded.includes('Oats 28g  Seeds'));
  assert.ok(decoded.includes('#a83a5a'));
});
