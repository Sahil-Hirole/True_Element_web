import test from 'node:test';
import assert from 'node:assert/strict';
import {
  forgotPasswordSchema,
  formatZodError,
  loginSchema,
  orderSubmissionSchema,
  registerSchema,
  resetPasswordSchema,
} from './validation.ts';

test('registerSchema trims and lowercases email and enforces strong password', () => {
  const valid = registerSchema.safeParse({
    fullName: '  Aarav Sharma ',
    email: '  AARAV@Example.COM ',
    password: 'Password123',
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.email, 'aarav@example.com');
    assert.equal(valid.data.fullName, 'Aarav Sharma');
  }

  const weak = registerSchema.safeParse({
    fullName: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'onlyletters',
  });
  assert.equal(weak.success, false);
  if (!weak.success) {
    const formatted = formatZodError(weak.error);
    assert.ok(formatted.fieldErrors.password);
  }
});

test('registerSchema and orderSubmissionSchema reject unexpected mass-assignment fields', () => {
  const extraRegister = registerSchema.safeParse({
    fullName: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'Password123',
    role: 'admin',
  });
  assert.equal(extraRegister.success, false);
  if (!extraRegister.success) {
    const formatted = formatZodError(extraRegister.error);
    assert.equal(formatted.fieldErrors.role, 'Field is not allowed.');
  }

  const extraOrder = orderSubmissionSchema.safeParse({
    source: 'cart',
    items: [{ id: 'te-hp-muesli-fruits', quantity: 1 }],
    customer: {
      fullName: 'Riya Deshmukh',
      phone: '9876543210',
      address: 'Flat 402, Baner Road, Pune',
      postalCode: '411045',
      paymentMethod: 'COD',
    },
    status: 'Paid',
  });
  assert.equal(extraOrder.success, false);
  if (!extraOrder.success) {
    const formatted = formatZodError(extraOrder.error);
    assert.equal(formatted.fieldErrors.status, 'Field is not allowed.');
  }
});

test('loginSchema and forgotPasswordSchema reject malformed emails', () => {
  assert.equal(
    loginSchema.safeParse({ email: 'not-an-email', password: 'abc' }).success,
    false,
  );
  assert.equal(
    forgotPasswordSchema.safeParse({ email: '' }).success,
    false,
  );
  assert.equal(
    resetPasswordSchema.safeParse({ token: 'short', password: 'Password123' }).success,
    false,
  );
});
