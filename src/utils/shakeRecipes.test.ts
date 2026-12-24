import assert from 'node:assert/strict';
import test from 'node:test';
import { PRODUCTS } from '../data/catalog.ts';
import {
  LIQUID_BASE_OPTIONS,
  PROTEIN_BOOSTER_OPTIONS,
  SHAKE_AND_JUICE_RECIPES,
  SWEETENER_OPTIONS,
  buildCustomShakePlan,
} from './shakeRecipes.ts';

test('SHAKE_AND_JUICE_RECIPES provides multiple shakes and juices using real catalog products', () => {
  assert.ok(SHAKE_AND_JUICE_RECIPES.length >= 5);
  const categories = new Set(SHAKE_AND_JUICE_RECIPES.map((r) => r.category));
  assert.ok(categories.has('shake'));
  assert.ok(categories.has('juice'));

  const productIds = new Set(PRODUCTS.map((p) => p.id));
  for (const recipe of SHAKE_AND_JUICE_RECIPES) {
    assert.ok(recipe.bundleProductIds.length >= 2);
    for (const id of recipe.bundleProductIds) {
      assert.ok(productIds.has(id), `Expected catalog product ${id}`);
    }
  }
});

test('buildCustomShakePlan updates protein, calories, bundle products, and INR total when options change', () => {
  const juice = SHAKE_AND_JUICE_RECIPES.find((r) => r.category === 'juice')!;
  const basePlan = buildCustomShakePlan(juice, PRODUCTS, {
    liquidId: 'coconut-water',
    boosterId: 'none',
    sweetenerId: 'unsweetened',
    textureId: 'light-juice',
  });

  const boostedPlan = buildCustomShakePlan(juice, PRODUCTS, {
    liquidId: 'soy-milk',
    boosterId: 'pumpkin-seeds',
    sweetenerId: 'medjool-dates',
    textureId: 'thick-shake',
  });

  assert.equal(basePlan.totalProteinGrams, juice.baseProteinGrams);
  assert.equal(boostedPlan.totalProteinGrams, juice.baseProteinGrams + 8 + 6);
  assert.ok(boostedPlan.totalCalories > basePlan.totalCalories);
  assert.ok(boostedPlan.bundleProducts.some((p) => p.id === 'te-raw-pumpkin-seeds'));
  assert.ok(boostedPlan.bundleTotalINR >= basePlan.bundleTotalINR);
  assert.ok(LIQUID_BASE_OPTIONS.length >= 5);
  assert.ok(PROTEIN_BOOSTER_OPTIONS.length >= 4);
  assert.ok(SWEETENER_OPTIONS.length >= 3);
});
