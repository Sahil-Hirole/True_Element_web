import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  extractBearerToken,
  generatePasswordResetToken,
  GENERIC_ACCOUNT_NOTICE,
  GENERIC_SERVER_ERROR_MSG,
  hashPassword,
  hashResetToken,
  INVALID_CREDENTIALS_MSG,
  sanitizeUser,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  type PasswordResetRecord,
  type StoredUser,
} from './server/auth.ts';
import {
  forgotPasswordRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  resetPasswordRateLimiter,
} from './server/rateLimit.ts';
import {
  cartItemPayloadSchema,
  cartPatchSchema,
  cartSyncSchema,
  forgotPasswordSchema,
  formatZodError,
  loginSchema,
  orderSubmissionSchema,
  recipeCreateSchema,
  registerSchema,
  resetPasswordSchema,
} from './server/validation.ts';
import {
  attachLiveWebSockets,
  evaluateNutritionGoal,
  extractApiError,
  generateLayeredSvg,
  hasGeminiKey,
  semanticSearchCatalog,
  transcribeAudioClip,
} from './server/gemini.ts';
import {
  BUILDER_STEPS,
  PRODUCTS,
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from './src/data/catalog.ts';
import {
  calculateShipping,
  calculateSubtotal,
  generateOrderNumber,
  removeCartItem,
  sanitizeSessionId,
  updateCartQuantity,
  upsertCartItem,
  type CartItem,
  type OrderRecord,
  type SavedRecipe,
} from './src/utils/storeLogic.ts';

interface StoreState {
  sequence: number;
  carts: Record<string, CartItem[]>;
  recipes: Record<string, SavedRecipe[]>;
  orders: Record<string, OrderRecord>;
  ordersBySession: Record<string, string[]>;
  users: Record<string, StoredUser>;
  userIdsByEmail: Record<string, string>;
  passwordResets: Record<string, PasswordResetRecord>;
  revokedJtis: Record<string, number>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

function ensureStoreDir(): void {
  if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Resolved store path escapes data directory.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function defaultState(): StoreState {
  return {
    sequence: 427,
    carts: {},
    recipes: {},
    orders: {},
    ordersBySession: {},
    users: {},
    userIdsByEmail: {},
    passwordResets: {},
    revokedJtis: {},
  };
}

function readStore(): StoreState {
  try {
    ensureStoreDir();
    if (!fs.existsSync(STORE_FILE)) {
      return defaultState();
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return {
      sequence:
        typeof parsed.sequence === 'number' && parsed.sequence >= 427
          ? parsed.sequence
          : 427,
      carts: parsed.carts && typeof parsed.carts === 'object' ? parsed.carts : {},
      recipes:
        parsed.recipes && typeof parsed.recipes === 'object' ? parsed.recipes : {},
      orders: parsed.orders && typeof parsed.orders === 'object' ? parsed.orders : {},
      ordersBySession:
        parsed.ordersBySession && typeof parsed.ordersBySession === 'object'
          ? parsed.ordersBySession
          : {},
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      userIdsByEmail:
        parsed.userIdsByEmail && typeof parsed.userIdsByEmail === 'object'
          ? parsed.userIdsByEmail
          : {},
      passwordResets:
        parsed.passwordResets && typeof parsed.passwordResets === 'object'
          ? parsed.passwordResets
          : {},
      revokedJtis:
        parsed.revokedJtis && typeof parsed.revokedJtis === 'object'
          ? parsed.revokedJtis
          : {},
    };
  } catch {
    return defaultState();
  }
}

function writeStore(state: StoreState): void {
  ensureStoreDir();
  const now = Date.now();
  for (const [jti, expMs] of Object.entries(state.revokedJtis)) {
    if (typeof expMs !== 'number' || expMs <= now) {
      delete state.revokedJtis[jti];
    }
  }
  for (const [hash, rec] of Object.entries(state.passwordResets)) {
    if (!rec || typeof rec.expiresAt !== 'number' || rec.expiresAt <= now) {
      delete state.passwordResets[hash];
    }
  }
  const tmpFile = path.resolve(DATA_DIR, `store.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp.json`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path.');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

const productMap = new Map(PRODUCTS.map((p) => [p.id, p]));
const builderStepByName = new Map(BUILDER_STEPS.map((s) => [s.name, s]));

function normalizeCartItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const qty = Math.max(1, Math.min(99, Math.floor(Number(obj.quantity) || 1)));

  if (obj.kind === 'custom-shake') {
    const rawLayers = Array.isArray(obj.customLayers) ? obj.customLayers : [];
    const validLayers = rawLayers
      .map((l) => (typeof l === 'string' ? builderStepByName.get(l) : undefined))
      .filter((l): l is (typeof BUILDER_STEPS)[number] => Boolean(l));

    if (validLayers.length === 0) return null;
    const computedPrice = validLayers.reduce((sum, layer) => sum + layer.price, 0);
    const idRaw = typeof obj.id === 'string' ? obj.id : `parfait-${validLayers.length}`;
    const safeId = idRaw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'parfait-custom';
    return {
      id: safeId,
      name:
        typeof obj.name === 'string' && obj.name.trim().length > 0
          ? obj.name.trim().slice(0, 80)
          : 'True Elements Custom Protein Parfait',
      subtitle: `${validLayers.length} layers`,
      unitPrice: computedPrice,
      quantity: qty,
      accentHex: '#a83a5a',
      kind: 'custom-shake',
      customLayers: validLayers.map((l) => l.name),
    };
  }

  const productId = typeof obj.productId === 'string' ? obj.productId : typeof obj.id === 'string' ? obj.id : '';
  const product = productMap.get(productId);
  if (!product || typeof product.price !== 'number') return null;

  return {
    id: product.id,
    productId: product.id,
    name: product.name,
    subtitle: `${product.packSize} · ${product.proteinHighlight}`,
    unitPrice: product.price,
    quantity: qty,
    imageUrl: product.imageUrl,
    accentHex: product.accentHex,
    kind: 'product',
    officialUrl: product.officialUrl,
  };
}

function getGuestSessionId(req: Request): string {
  return sanitizeSessionId(req.headers['x-session-id']);
}

function resolveAuthenticatedUser(
  req: Request,
  store: StoreState,
): { user: StoredUser; jti: string } | null {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return null;
  const payload = verifyAuthToken(token);
  if (!payload) return null;
  if (store.revokedJtis[payload.jti]) return null;
  const user = store.users[payload.sub];
  if (!user) return null;
  return { user, jti: payload.jti };
}

function getScopeKey(req: Request, store: StoreState): string {
  const auth = resolveAuthenticatedUser(req, store);
  if (auth) {
    return `user:${auth.user.id}`;
  }
  return getGuestSessionId(req);
}

function mergeGuestSessionIntoUser(
  store: StoreState,
  guestSessionId: string,
  userId: string,
): void {
  if (!guestSessionId || guestSessionId === 'guest-default') return;
  const userScope = `user:${userId}`;
  if (userScope === guestSessionId) return;

  const guestCart = store.carts[guestSessionId];
  if (Array.isArray(guestCart) && guestCart.length > 0) {
    let nextCart = store.carts[userScope] ?? [];
    for (const item of guestCart) {
      nextCart = upsertCartItem(nextCart, item);
    }
    store.carts[userScope] = nextCart;
    delete store.carts[guestSessionId];
  }

  const guestOrderIds = store.ordersBySession[guestSessionId];
  if (Array.isArray(guestOrderIds) && guestOrderIds.length > 0) {
    const existingIds = store.ordersBySession[userScope] ?? [];
    const mergedIds = Array.from(new Set([...guestOrderIds, ...existingIds])).slice(0, 30);
    store.ordersBySession[userScope] = mergedIds;
    delete store.ordersBySession[guestSessionId];
  }

  const guestRecipes = store.recipes[guestSessionId];
  if (Array.isArray(guestRecipes) && guestRecipes.length > 0) {
    const existingRecipes = store.recipes[userScope] ?? [];
    const seen = new Set(existingRecipes.map((r) => r.id));
    const merged = [
      ...guestRecipes.filter((r) => !seen.has(r.id)),
      ...existingRecipes,
    ].slice(0, 20);
    store.recipes[userScope] = merged;
    delete store.recipes[guestSessionId];
  }
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, geminiConfigured: hasGeminiKey() });
  });

  const handleRegister = asyncHandler(async (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(formatZodError(parsed.error, 'Please check your registration details.'));
      return;
    }

    const { fullName, email, password } = parsed.data;
    const store = readStore();
    const existingUserId = store.userIdsByEmail[email];

    if (existingUserId && store.users[existingUserId]) {
      // Constant-work hashing to avoid timing discrepancy before returning generic notice
      await hashPassword(password);
      res.status(200).json({ message: GENERIC_ACCOUNT_NOTICE });
      return;
    }

    const passwordHash = await hashPassword(password);
    const nowIso = new Date().toISOString();
    const user: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      email,
      fullName,
      passwordHash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.users[user.id] = user;
    store.userIdsByEmail[email] = user.id;
    mergeGuestSessionIntoUser(store, getGuestSessionId(req), user.id);
    writeStore(store);

    const token = signAuthToken(user);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  });

  const handleLogin = asyncHandler(async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(formatZodError(parsed.error, 'Enter a valid email and password.'));
      return;
    }

    const { email, password } = parsed.data;
    const store = readStore();
    const userId = store.userIdsByEmail[email];
    const user = userId ? store.users[userId] : undefined;

    const isPasswordValid = await verifyPassword(password, user?.passwordHash);
    if (!user || !isPasswordValid) {
      res.status(401).json({ error: INVALID_CREDENTIALS_MSG });
      return;
    }

    mergeGuestSessionIntoUser(store, getGuestSessionId(req), user.id);
    writeStore(store);

    const token = signAuthToken(user);
    res.status(200).json({
      token,
      user: sanitizeUser(user),
    });
  });

  const handleForgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(formatZodError(parsed.error, 'Enter a valid email address.'));
      return;
    }

    const { email } = parsed.data;
    const store = readStore();
    const userId = store.userIdsByEmail[email];
    const user = userId ? store.users[userId] : undefined;

    if (user) {
      const { tokenHash, expiresAt } = generatePasswordResetToken();
      store.passwordResets[tokenHash] = {
        userId: user.id,
        tokenHash,
        expiresAt,
      };
      writeStore(store);
    }

    res.status(200).json({ message: GENERIC_ACCOUNT_NOTICE });
  });

  const handleResetPassword = asyncHandler(async (req: Request, res: Response) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(
          formatZodError(
            parsed.error,
            'Please provide a valid reset token and strong password.',
          ),
        );
      return;
    }

    const tokenHash = hashResetToken(parsed.data.token);
    const store = readStore();
    const record = store.passwordResets[tokenHash];

    if (!record || record.expiresAt <= Date.now()) {
      if (record) {
        delete store.passwordResets[tokenHash];
        writeStore(store);
      }
      res.status(400).json({ error: 'Invalid or expired reset token.' });
      return;
    }

    const user = store.users[record.userId];
    if (!user) {
      delete store.passwordResets[tokenHash];
      writeStore(store);
      res.status(400).json({ error: 'Invalid or expired reset token.' });
      return;
    }

    user.passwordHash = await hashPassword(parsed.data.password);
    user.updatedAt = new Date().toISOString();
    delete store.passwordResets[tokenHash];
    writeStore(store);

    res.status(200).json({ message: 'Password updated. You can now sign in.' });
  });

  app.post('/api/auth/register', registerRateLimiter, handleRegister);
  app.post('/api/auth/login', loginRateLimiter, handleLogin);
  app.post('/api/auth/forgot-password', forgotPasswordRateLimiter, handleForgotPassword);
  app.post('/api/auth/reset-password', resetPasswordRateLimiter, handleResetPassword);

  // Direct route aliases mounted with identical rate limiters and handlers
  app.post('/register', registerRateLimiter, handleRegister);
  app.post('/login', loginRateLimiter, handleLogin);
  app.post('/forgot-password', forgotPasswordRateLimiter, handleForgotPassword);

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const store = readStore();
    const auth = resolveAuthenticatedUser(req, store);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.json({ user: sanitizeUser(auth.user) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req.headers.authorization);
    if (token) {
      const payload = verifyAuthToken(token);
      if (payload) {
        const store = readStore();
        store.revokedJtis[payload.jti] = payload.exp * 1000;
        writeStore(store);
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/media-manifest', (_req: Request, res: Response) => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const productsDir = path.resolve(publicDir, 'products');
    const videosDir = path.resolve(publicDir, 'videos');
    const safeList = (dir: string, ext: string): string[] => {
      if (!dir.startsWith(publicDir + path.sep) || !fs.existsSync(dir)) return [];
      return fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(ext) && !f.startsWith('.'));
    };
    res.json({
      products: safeList(productsDir, '.jpg'),
      videos: safeList(videosDir, '.mp4'),
    });
  });

  app.post('/api/gemini/svg-layers', async (req: Request, res: Response) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (prompt.length < 3) {
      res.status(400).json({ error: 'Describe the layered graphic you want to generate.' });
      return;
    }
    try {
      const result = await generateLayeredSvg(prompt);
      res.json(result);
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(hasGeminiKey() ? status : 503).json({ error: message });
    }
  });

  app.post('/api/gemini/decide', async (req: Request, res: Response) => {
    const input = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (input.length < 3) {
      res.status(400).json({ error: 'Enter a nutrition goal or product question to evaluate.' });
      return;
    }
    try {
      const evaluation = await evaluateNutritionGoal(input);
      res.json(evaluation);
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(hasGeminiKey() ? status : 503).json({ error: message });
    }
  });

  app.post('/api/gemini/search', async (req: Request, res: Response) => {
    try {
      const results = await semanticSearchCatalog({
        text: typeof req.body?.text === 'string' ? req.body.text : undefined,
        imageBase64:
          typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : undefined,
        imageMimeType:
          typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType : undefined,
        audioBase64:
          typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : undefined,
        audioMimeType:
          typeof req.body?.audioMimeType === 'string' ? req.body.audioMimeType : undefined,
      });
      res.json({ results });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(hasGeminiKey() ? status : 503).json({ error: message });
    }
  });

  app.post('/api/gemini/transcribe', async (req: Request, res: Response) => {
    const data = typeof req.body?.data === 'string' ? req.body.data : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
    const allowedMime = new Set([
      'audio/mp3',
      'audio/mpeg',
      'audio/wav',
      'audio/webm',
      'audio/ogg',
      'audio/mp4',
      'audio/m4a',
    ]);
    if (!data || !allowedMime.has(mimeType)) {
      res.status(400).json({ error: 'Upload a supported audio clip (MP3, WAV, WebM, OGG, M4A).' });
      return;
    }
    try {
      const transcript = await transcribeAudioClip(
        data,
        mimeType === 'audio/mp3' ? 'audio/mpeg' : mimeType,
      );
      res.json({ transcript });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(hasGeminiKey() ? status : 503).json({ error: message });
    }
  });

  app.get('/api/products', (req: Request, res: Response) => {
    const rawCategory =
      typeof req.query.category === 'string' ? req.query.category.trim() : 'All';
    const isValidCategory = (PRODUCT_CATEGORIES as string[]).includes(rawCategory);
    if (!isValidCategory) {
      res.status(400).json({ error: 'Unknown product category.' });
      return;
    }
    const category = rawCategory as ProductCategory;
    const filtered =
      category === 'All'
        ? PRODUCTS
        : PRODUCTS.filter((product) => product.category === category);
    res.json({
      category,
      count: filtered.length,
      freeShippingThreshold: 399,
      products: filtered,
    });
  });

  app.get('/api/cart', (req: Request, res: Response) => {
    const store = readStore();
    const scope = getScopeKey(req, store);
    const items = store.carts[scope] ?? [];
    const subtotal = calculateSubtotal(items);
    const shippingFee = calculateShipping(subtotal);
    res.json({ items, subtotal, shippingFee, total: subtotal + shippingFee });
  });

  app.put('/api/cart', (req: Request, res: Response) => {
    const parsed = cartSyncSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error, 'Invalid cart payload.'));
      return;
    }
    const store = readStore();
    const scope = getScopeKey(req, store);
    const items = parsed.data.items
      .map(normalizeCartItem)
      .filter((i: CartItem | null): i is CartItem => Boolean(i));
    store.carts[scope] = items;
    writeStore(store);
    const subtotal = calculateSubtotal(items);
    const shippingFee = calculateShipping(subtotal);
    res.json({ items, subtotal, shippingFee, total: subtotal + shippingFee });
  });

  app.post('/api/cart/items', (req: Request, res: Response) => {
    const parsed = cartItemPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(formatZodError(parsed.error, 'Invalid cart item payload.'));
      return;
    }
    const item = normalizeCartItem(parsed.data);
    if (!item) {
      res.status(400).json({ error: 'Invalid cart item payload.' });
      return;
    }
    const store = readStore();
    const scope = getScopeKey(req, store);
    const next = upsertCartItem(store.carts[scope] ?? [], item);
    store.carts[scope] = next;
    writeStore(store);
    const subtotal = calculateSubtotal(next);
    const shippingFee = calculateShipping(subtotal);
    res.status(201).json({
      items: next,
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
    });
  });

  app.patch('/api/cart/items/:id', (req: Request, res: Response) => {
    const itemId = String(req.params.id ?? '').trim();
    const parsed = cartPatchSchema.safeParse(req.body);
    if (!itemId || !parsed.success) {
      res.status(400).json({ error: 'Invalid quantity update.' });
      return;
    }
    const delta = parsed.data.delta;
    const store = readStore();
    const scope = getScopeKey(req, store);
    const current = store.carts[scope] ?? [];
    const next =
      delta === 0
        ? removeCartItem(current, itemId)
        : updateCartQuantity(current, itemId, delta);
    store.carts[scope] = next;
    writeStore(store);
    const subtotal = calculateSubtotal(next);
    const shippingFee = calculateShipping(subtotal);
    res.json({ items: next, subtotal, shippingFee, total: subtotal + shippingFee });
  });

  app.delete('/api/cart', (req: Request, res: Response) => {
    const store = readStore();
    const scope = getScopeKey(req, store);
    store.carts[scope] = [];
    writeStore(store);
    res.json({ items: [], subtotal: 0, shippingFee: 0, total: 0 });
  });

  app.get('/api/recipes', (req: Request, res: Response) => {
    const store = readStore();
    const scope = getScopeKey(req, store);
    res.json({ recipes: store.recipes[scope] ?? [] });
  });

  app.post('/api/recipes', (req: Request, res: Response) => {
    const parsed = recipeCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(formatZodError(parsed.error, 'Select at least one valid parfait layer.'));
      return;
    }
    const validLayers = parsed.data.layers
      .map((l) => builderStepByName.get(l))
      .filter((l): l is (typeof BUILDER_STEPS)[number] => Boolean(l));

    if (validLayers.length === 0) {
      res.status(400).json({ error: 'Select at least one valid parfait layer.' });
      return;
    }
    const title = parsed.data.title || 'Custom Protein Parfait';
    const recipe: SavedRecipe = {
      id: `rcp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title,
      kind: parsed.data.kind === 'shake' ? 'shake' : 'parfait',
      layers: validLayers.map((l) => l.name),
      totalPrice: validLayers.reduce((sum, l) => sum + l.price, 0),
      createdAt: new Date().toISOString(),
    };
    const store = readStore();
    const scope = getScopeKey(req, store);
    const list = store.recipes[scope] ?? [];
    store.recipes[scope] = [recipe, ...list].slice(0, 20);
    writeStore(store);
    res.status(201).json({ recipe });
  });

  app.get('/api/orders', (req: Request, res: Response) => {
    const store = readStore();
    const scope = getScopeKey(req, store);
    const ids = store.ordersBySession[scope] ?? [];
    const orders = ids
      .map((id) => store.orders[id])
      .filter((o): o is OrderRecord => Boolean(o));
    res.json({ orders });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const parsed = orderSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(formatZodError(parsed.error, 'Please check your delivery details.'));
      return;
    }

    const { source, items, customer: validatedCustomer, customRecipe: rawRecipe, clearCart } =
      parsed.data;

    const normalizedItems = items
      .map(normalizeCartItem)
      .filter((i: CartItem | null): i is CartItem => Boolean(i));

    if (normalizedItems.length === 0) {
      res.status(400).json({ error: 'Your order must include at least one valid item.' });
      return;
    }

    const customer =
      source === 'builder'
        ? {
            fullName: 'Parfait Bar Guest',
            phone: '9999999999',
            address: 'In-Studio Counter Pickup',
            postalCode: '411001',
            paymentMethod: 'COD' as const,
          }
        : validatedCustomer!;

    const customRecipe = rawRecipe
      ? rawRecipe
          .map((l) => builderStepByName.get(l)?.name)
          .filter((name): name is string => Boolean(name))
      : undefined;

    const store = readStore();
    const scope = getScopeKey(req, store);
    const orderNumber = generateOrderNumber(store.sequence);
    const plainId = orderNumber.replace('#', '');
    store.sequence += 1;

    const subtotal = calculateSubtotal(normalizedItems);
    const shippingFee = source === 'builder' ? 0 : calculateShipping(subtotal);
    const total = subtotal + shippingFee;

    const order: OrderRecord = {
      orderNumber,
      items: normalizedItems,
      subtotal,
      shippingFee,
      total,
      customer,
      customRecipe,
      createdAt: new Date().toISOString(),
      status: source === 'builder' ? 'Serving' : 'Confirmed — Preparing Shipment',
    };

    store.orders[plainId] = order;
    const prevOrders = store.ordersBySession[scope] ?? [];
    store.ordersBySession[scope] = [plainId, ...prevOrders].slice(0, 30);

    if (clearCart) {
      store.carts[scope] = [];
    }

    if (customRecipe && customRecipe.length > 0) {
      const savedRecipe: SavedRecipe = {
        id: `rcp_${Date.now()}_${plainId}`,
        title: `Parfait ${orderNumber}`,
        kind: 'parfait',
        layers: customRecipe,
        totalPrice: subtotal,
        createdAt: order.createdAt,
      };
      const prevRecipes = store.recipes[scope] ?? [];
      store.recipes[scope] = [savedRecipe, ...prevRecipes].slice(0, 20);
    }

    writeStore(store);
    res.status(201).json({ order });
  });

  app.get('/api/orders/:id', (req: Request, res: Response) => {
    const rawId = String(req.params.id ?? '').replace(/^#/, '').trim();
    if (!/^\d{1,8}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid order ID format.' });
      return;
    }
    const store = readStore();
    const order = store.orders[rawId];
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const scope = getScopeKey(req, store);
    const allowed = (store.ordersBySession[scope] ?? []).includes(rawId);
    if (!allowed) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: unknown }).type === 'entity.parse.failed'
    ) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    console.error('Unhandled API error');
    res.status(500).json({ error: GENERIC_SERVER_ERROR_MSG });
  });

  const publicDir = path.resolve(process.cwd(), 'public');
  app.use(['/products', '/videos'], (req: Request, res: Response, next) => {
    const rel = req.originalUrl.split('?')[0].replace(/^\/+/, '');
    const candidate = path.resolve(publicDir, rel);
    if (!candidate.startsWith(publicDir + path.sep) || !fs.existsSync(candidate)) {
      res.status(404).end();
      return;
    }
    next();
  });

  const httpServer = http.createServer(app);
  attachLiveWebSockets(httpServer);

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';

    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
if ('document' in globalThis) {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: !disableHmr,
          ws: disableHmr ? false : { server: httpServer },
        },
        appType: 'spa',
      }),
    );

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite middleware:', err);
      process.exit(1);
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const readCliFlag = (flag: string): string | undefined => {
    const idx = process.argv.indexOf(flag);
    if (idx !== -1 && idx + 1 < process.argv.length) {
      return process.argv[idx + 1];
    }
    const eqPrefix = `${flag}=`;
    const eqArg = process.argv.find((arg) => arg.startsWith(eqPrefix));
    return eqArg ? eqArg.slice(eqPrefix.length) : undefined;
  };

  const port = Number(readCliFlag('--port') || process.env.PORT) || 3000;
  const host = readCliFlag('--host') || process.env.HOST || '0.0.0.0';

  httpServer.on('error', (err) => {
    console.error(`HTTP server error on ${host}:${port}:`, err);
    process.exit(1);
  });

  httpServer.listen(port, host, () => {
    console.log(`True Elements server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
