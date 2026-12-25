import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BCRYPT_COST,
  extractBearerToken,
  hashPassword,
  hashResetToken,
  sanitizeUser,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './auth.ts';

test('hashPassword produces a bcrypt cost-12 hash and verifyPassword validates timing-safely', async () => {
  const hash = await hashPassword('ProteinPower2026');
  assert.ok(hash.startsWith(`$2b$${BCRYPT_COST}$`) || hash.startsWith(`$2a$${BCRYPT_COST}$`));
  assert.notEqual(hash, 'ProteinPower2026');

  assert.equal(await verifyPassword('ProteinPower2026', hash), true);
  assert.equal(await verifyPassword('WrongPassword2026', hash), false);
  assert.equal(await verifyPassword('ProteinPower2026', undefined), false);
});

test('signAuthToken and verifyAuthToken validate signature and reject tampering', () => {
  const user = {
    id: 'usr_123',
    email: 'riya@example.com',
    fullName: 'Riya Deshmukh',
  };
  const token = signAuthToken(user, 600);
  const payload = verifyAuthToken(token);
  assert.ok(payload);
  assert.equal(payload.sub, user.id);
  assert.equal(payload.email, user.email);
  assert.equal(payload.name, user.fullName);

  const parts = token.split('.');
  const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}${parts[2].endsWith('a') ? 'b' : 'a'}`;
  assert.equal(verifyAuthToken(tampered), null);
  assert.equal(verifyAuthToken('not.a.jwt'), null);

  assert.equal(extractBearerToken(`Bearer ${token}`), token);
  assert.equal(extractBearerToken('Basic abc'), null);
});

test('sanitizeUser strips passwordHash and hashResetToken never echoes raw token', () => {
  const safe = sanitizeUser({
    id: 'usr_123',
    email: 'riya@example.com',
    fullName: 'Riya Deshmukh',
    passwordHash: '$2b$12$secret',
    createdAt: '2026-12-25T00:00:00.000Z',
    updatedAt: '2026-12-25T00:00:00.000Z',
  });
  assert.deepEqual(Object.keys(safe).sort(), ['createdAt', 'email', 'fullName', 'id']);
  assert.equal('passwordHash' in safe, false);

  const hashedReset = hashResetToken('raw-reset-token-1234567890');
  assert.equal(hashedReset.length, 64);
  assert.notEqual(hashedReset, 'raw-reset-token-1234567890');
});
