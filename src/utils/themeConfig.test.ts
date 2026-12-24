import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORE_THEMES,
  STORE_THEME_LIST,
  sanitizeStoreThemeId,
} from './themeConfig.ts';

test('STORE_THEME_LIST defines 4 distinct storefront themes including Dark Choco', () => {
  assert.equal(STORE_THEME_LIST.length, 4);
  assert.equal(STORE_THEMES['dark-choco'].isDark, true);
  assert.equal(STORE_THEMES['ruby-berry'].isDark, false);
});

test('sanitizeStoreThemeId falls back to ruby-berry for unknown values', () => {
  assert.equal(sanitizeStoreThemeId('dark-choco'), 'dark-choco');
  assert.equal(sanitizeStoreThemeId('super-seeds'), 'super-seeds');
  assert.equal(sanitizeStoreThemeId('invalid-theme'), 'ruby-berry');
  assert.equal(sanitizeStoreThemeId(null), 'ruby-berry');
});
