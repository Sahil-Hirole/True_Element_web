import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  buildApiUrl,
  buildWsUrl,
  normalizeApiBaseUrl,
  normalizeApiError,
} from './api.ts';

test('normalizeApiBaseUrl strips trailing slashes and rejects non-http protocols', () => {
  assert.equal(normalizeApiBaseUrl('http://localhost:3001/'), 'http://localhost:3001');
  assert.equal(normalizeApiBaseUrl('  https://api.example.com/// '), 'https://api.example.com');
  assert.equal(normalizeApiBaseUrl(''), '');
  assert.equal(normalizeApiBaseUrl(undefined), '');
  assert.equal(normalizeApiBaseUrl('javascript:alert(1)'), '');
});

test('buildApiUrl and buildWsUrl normalize base URL and path joining', () => {
  assert.equal(buildApiUrl('/api/products', 'http://localhost:3001'), 'http://localhost:3001/api/products');
  assert.equal(buildApiUrl('health', 'https://api.example.com'), 'https://api.example.com/health');
  assert.equal(buildApiUrl('/api/cart', ''), '/api/cart');

  assert.equal(buildWsUrl('/ws/translate', 'http://localhost:3001'), 'ws://localhost:3001/ws/translate');
  assert.equal(buildWsUrl('/ws/transcribe', 'https://api.example.com'), 'wss://api.example.com/ws/transcribe');
});

test('normalizeApiError surfaces ApiError status, message, and fieldErrors cleanly', () => {
  const apiErr = new ApiError('Invalid input', {
    status: 400,
    fieldErrors: { email: 'Enter a valid email address.' },
  });
  const normalized = normalizeApiError(apiErr);
  assert.equal(normalized.status, 400);
  assert.equal(normalized.message, 'Invalid input');
  assert.equal(normalized.fieldErrors?.email, 'Enter a valid email address.');

  const generic = normalizeApiError(null, 'Fallback error');
  assert.equal(generic.status, 500);
  assert.equal(generic.message, 'Fallback error');
});
