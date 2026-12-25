import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildParfaitReceipt,
  calculateCartCount,
  calculateShipping,
  calculateSubtotal,
  cosineSimilarity,
  decay,
  filterProductsByCategory,
  formatINR,
  generateOrderNumber,
  getFreeShippingProgress,
  removeCartItem,
  sanitizeSessionId,
  updateCartQuantity,
  upsertCartItem,
  validateCheckoutForm,
  type CartItem,
} from './storeLogic.ts';
import { BUILDER_STEPS, PRODUCTS } from '../data/catalog.ts';

const sampleItem: CartItem = {
  id: 'te-rolled-oats',
  productId: 'te-rolled-oats',
  name: 'Rolled Oats (100% Dust Free)',
  subtitle: '500g',
  unitPrice: 200,
  quantity: 1,
  kind: 'product',
};

test('formatINR formats Indian Rupee values cleanly', () => {
  assert.equal(formatINR(370), '₹370');
  assert.equal(formatINR(1250), '₹1,250');
  assert.equal(formatINR(0), '₹0');
});

test('cart upsert, quantity update, removal, and subtotal math', () => {
  let cart: CartItem[] = [];
  cart = upsertCartItem(cart, sampleItem);
  assert.equal(cart.length, 1);
  assert.equal(calculateCartCount(cart), 1);
  assert.equal(calculateSubtotal(cart), 200);

  cart = upsertCartItem(cart, { ...sampleItem, quantity: 2 });
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 3);
  assert.equal(calculateSubtotal(cart), 600);

  cart = updateCartQuantity(cart, sampleItem.id, -2);
  assert.equal(cart[0].quantity, 1);

  cart = updateCartQuantity(cart, sampleItem.id, -1);
  assert.equal(cart.length, 0);

  cart = upsertCartItem(cart, sampleItem);
  cart = removeCartItem(cart, sampleItem.id);
  assert.equal(cart.length, 0);
});

test('free shipping threshold applies at ₹399', () => {
  assert.equal(calculateShipping(0), 0);
  assert.equal(calculateShipping(200), 49);
  assert.equal(calculateShipping(398), 49);
  assert.equal(calculateShipping(399), 0);
  assert.equal(calculateShipping(581), 0);

  const partial = getFreeShippingProgress(200);
  assert.equal(partial.qualified, false);
  assert.equal(partial.remaining, 199);
  assert.equal(partial.percent, 50);

  const done = getFreeShippingProgress(450);
  assert.equal(done.qualified, true);
  assert.equal(done.remaining, 0);
  assert.equal(done.percent, 100);
});

test('filterProductsByCategory returns expected catalog subsets', () => {
  assert.equal(filterProductsByCategory(PRODUCTS, 'All').length, 13);
  assert.equal(filterProductsByCategory(PRODUCTS, 'High Protein Muesli').length, 3);
  assert.equal(filterProductsByCategory(PRODUCTS, 'Oats').length, 5);
  assert.equal(filterProductsByCategory(PRODUCTS, 'Super Seeds').length, 4);
  assert.equal(filterProductsByCategory(PRODUCTS, 'Granola').length, 1);
});

test('generateOrderNumber zero-pads order sequence', () => {
  assert.equal(generateOrderNumber(427), '#0427');
  assert.equal(generateOrderNumber(428), '#0428');
  assert.equal(generateOrderNumber(1204), '#1204');
});

test('validateCheckoutForm enforces required Indian address and phone fields', () => {
  const invalid = validateCheckoutForm({
    fullName: 'A',
    phone: '123',
    address: 'Short',
    postalCode: '411',
    paymentMethod: 'COD',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.address);
  assert.ok(invalid.errors.postalCode);

  const valid = validateCheckoutForm({
    fullName: 'Riya Deshmukh',
    phone: '9876543210',
    address: '402 Baner Road, Balewadi, Pune',
    postalCode: '411045',
    paymentMethod: 'UPI',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('decay curve starts at 1, ends at 0, and decreases monotonically', () => {
  const curve = decay(5.5, 1.0);
  assert.ok(Math.abs(curve(0) - 1) < 1e-6);
  assert.ok(Math.abs(curve(1.0) - 0) < 1e-6);
  assert.ok(curve(0.2) > curve(0.5));
  assert.ok(curve(0.5) > curve(0.8));
});

test('buildParfaitReceipt computes layers, optional topping toggle, total price and ml', () => {
  const full = buildParfaitReceipt(BUILDER_STEPS, 7, true);
  assert.equal(full.layers.length, 7);
  assert.equal(full.totalMl, 350);
  assert.equal(full.totalPrice, 310);

  const noSeeds = buildParfaitReceipt(BUILDER_STEPS, 7, false);
  assert.equal(noSeeds.layers.length, 6);
  assert.equal(noSeeds.totalMl, 335);
  assert.equal(noSeeds.totalPrice, 280);
});

test('sanitizeSessionId restricts session identifiers to safe characters', () => {
  assert.equal(sanitizeSessionId('../etc/passwd'), 'guest-default');
  assert.equal(sanitizeSessionId('abc'), 'guest-default');
  assert.equal(sanitizeSessionId('session_12345678'), 'session_12345678');
});

test('cosineSimilarity ranks identical vectors at 1 and orthogonal vectors at 0', () => {
  assert.ok(Math.abs(cosineSimilarity([1, 2, 3], [1, 2, 3]) - 1) < 1e-6);
  assert.ok(Math.abs(cosineSimilarity([1, 0], [0, 1])) < 1e-6);
  assert.equal(cosineSimilarity([], []), 0);
});

