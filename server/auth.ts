import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

export const BCRYPT_COST = 12;

export const INVALID_CREDENTIALS_MSG = 'Invalid email or password.';
export const GENERIC_ACCOUNT_NOTICE =
  "If an account matches that email, we've sent instructions.";
export const GENERIC_SERVER_ERROR_MSG =
  'Something went wrong. Please try again.';

export interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface PasswordResetRecord {
  userId: string;
  tokenHash: string;
  expiresAt: number;
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
  name: string;
  jti: string;
  iat: number;
  exp: number;
}

let dummyBcryptHashPromise: Promise<string> | null = null;

function getDummyBcryptHash(): Promise<string> {
  if (!dummyBcryptHashPromise) {
    dummyBcryptHashPromise = bcrypt.hash('TrueElementsDummyCompare#2026', BCRYPT_COST);
  }
  return dummyBcryptHashPromise;
}

let cachedFallbackSecret: string | null = null;

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!cachedFallbackSecret) {
    cachedFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedFallbackSecret;
}

export function isJwtSecretConfigured(): boolean {
  const configured = process.env.JWT_SECRET?.trim();
  return Boolean(configured && configured.length >= 16);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(
  password: string,
  passwordHash: string | undefined,
): Promise<boolean> {
  const targetHash =
    typeof passwordHash === 'string' && passwordHash.startsWith('$2')
      ? passwordHash
      : await getDummyBcryptHash();
  const matched = await bcrypt.compare(password, targetHash);
  return Boolean(passwordHash && matched);
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf-8') : input;
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

export function signAuthToken(
  user: Pick<StoredUser, 'id' | 'email' | 'fullName'>,
  ttlSeconds = 7 * 24 * 60 * 60,
): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadObj: AuthTokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.fullName,
    jti: crypto.randomUUID(),
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };
  const payload = base64UrlEncode(JSON.stringify(payloadObj));
  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', getJwtSecret()).update(signingInput).digest(),
  );
  return `${signingInput}.${signature}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = JSON.parse(base64UrlDecode(headerB64).toString('utf-8')) as {
      alg?: unknown;
      typ?: unknown;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;

    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', getJwtSecret()).update(signingInput).digest(),
    );
    const providedBuf = Buffer.from(sigB64, 'utf-8');
    const expectedBuf = Buffer.from(expectedSig, 'utf-8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const payload = JSON.parse(
      base64UrlDecode(payloadB64).toString('utf-8'),
    ) as Partial<AuthTokenPayload>;
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSeconds
    ) {
      return null;
    }

    return payload as AuthTokenPayload;
  } catch {
    return null;
  }
}

export function generatePasswordResetToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: number;
} {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return {
    rawToken,
    tokenHash: hashResetToken(rawToken),
    expiresAt: Date.now() + 15 * 60 * 1000,
  };
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function sanitizeUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    createdAt: user.createdAt,
  };
}

export function extractBearerToken(authHeader: unknown): string | null {
  if (typeof authHeader !== 'string') return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return null;
  const token = trimmed.slice(7).trim();
  return token.length > 0 ? token : null;
}
