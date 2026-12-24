import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/catalog.ts';
import {
  base64PcmToFloat32,
  decisionChoiceToCategory,
  downsampleFloat32,
  keywordSearchProducts,
  pcmFloat32ToBase64,
  STARTER_PACKAGING_SVG,
} from './mediaHelpers.ts';

test('PCM Float32 <-> base64 Int16 round-trip preserves waveform within quantization tolerance', () => {
  const input = new Float32Array([0, 0.25, -0.5, 0.9, -1, 1]);
  const encoded = pcmFloat32ToBase64(input);
  assert.ok(encoded.length > 0);
  const decoded = base64PcmToFloat32(encoded);
  assert.equal(decoded.length, input.length);
  for (let i = 0; i < input.length; i++) {
    assert.ok(Math.abs(decoded[i] - input[i]) < 0.001);
  }
});

test('downsampleFloat32 reduces 48kHz buffers cleanly to 16kHz', () => {
  const input = new Float32Array(4800);
  for (let i = 0; i < input.length; i++) {
    input[i] = Math.sin((2 * Math.PI * 440 * i) / 48000);
  }
  const out = downsampleFloat32(input, 48000, 16000);
  assert.equal(out.length, 1600);
  const passthrough = downsampleFloat32(input, 16000, 16000);
  assert.equal(passthrough.length, 4800);
});

test('keywordSearchProducts ranks matching True Elements protein products first', () => {
  const matches = keywordSearchProducts(PRODUCTS, 'watermelon');
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].product.id, 'te-raw-watermelon-seeds');

  const chocoMatches = keywordSearchProducts(PRODUCTS, 'dark chocolate');
  assert.ok(chocoMatches.length >= 2);
});

test('decisionChoiceToCategory maps Decision API keys to catalog categories', () => {
  assert.equal(decisionChoiceToCategory('high_protein_muesli'), 'High Protein Muesli');
  assert.equal(decisionChoiceToCategory('oats'), 'Oats');
  assert.equal(decisionChoiceToCategory('super_seeds'), 'Super Seeds');
  assert.equal(decisionChoiceToCategory('granola'), 'Granola');
  assert.equal(decisionChoiceToCategory('other'), 'All');
});

test('STARTER_PACKAGING_SVG includes multi-group editable layers and text nodes', () => {
  assert.ok(STARTER_PACKAGING_SVG.includes('<g id="backdrop"'));
  assert.ok(STARTER_PACKAGING_SVG.includes('<g id="pouch-body"'));
  assert.ok(STARTER_PACKAGING_SVG.includes('<g id="bowl-graphic"'));
  assert.ok(STARTER_PACKAGING_SVG.includes('<g id="brand-copy"'));
});
