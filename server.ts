import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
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
  validateCheckoutForm,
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
    };
  } catch {
    return defaultState();
  }
}

function writeStore(state: StoreState): void {
  ensureStoreDir();
  const tmpFile = path.resolve(DATA_DIR, `store.${Date.now()}.tmp.json`);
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

function getSession(req: Request): string {
  return sanitizeSessionId(req.headers['x-session-id']);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, geminiConfigured: hasGeminiKey() });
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
    const session = getSession(req);
    const store = readStore();
    const items = store.carts[session] ?? [];
    const subtotal = calculateSubtotal(items);
    const shippingFee = calculateShipping(subtotal);
    res.json({ items, subtotal, shippingFee, total: subtotal + shippingFee });
  });

  app.put('/api/cart', (req: Request, res: Response) => {
    const session = getSession(req);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : null;
    if (!rawItems) {
      res.status(400).json({ error: 'Expected items array.' });
      return;
    }
    const items = rawItems
      .slice(0, 50)
      .map(normalizeCartItem)
      .filter((i: CartItem | null): i is CartItem => Boolean(i));
    const store = readStore();
    store.carts[session] = items;
    writeStore(store);
    const subtotal = calculateSubtotal(items);
    const shippingFee = calculateShipping(subtotal);
    res.json({ items, subtotal, shippingFee, total: subtotal + shippingFee });
  });

  app.post('/api/cart/items', (req: Request, res: Response) => {
    const session = getSession(req);
    const item = normalizeCartItem(req.body);
    if (!item) {
      res.status(400).json({ error: 'Invalid cart item payload.' });
      return;
    }
    const store = readStore();
    const next = upsertCartItem(store.carts[session] ?? [], item);
    store.carts[session] = next;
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
    const session = getSession(req);
    const itemId = String(req.params.id ?? '').trim();
    const delta = Number(req.body?.delta);
    if (!itemId || !Number.isFinite(delta) || Math.abs(delta) > 99) {
      res.status(400).json({ error: 'Invalid quantity update.' });
      return;
    }
    const store = readStore();
    const current = store.carts[session] ?? [];
    const next =
      delta === 0
        ? removeCartItem(current, itemId)
        : updateCartQuantity(current, itemId, Math.trunc(delta));
    store.carts[session] = next;
    writeStore(store);
    const subtotal = calculateSubtotal(next);
    const shippingFee = calculateShipping(subtotal);
    res.json({ items: next, subtotal, shippingFee, total: subtotal + shippingFee });
  });

  app.delete('/api/cart', (req: Request, res: Response) => {
    const session = getSession(req);
    const store = readStore();
    store.carts[session] = [];
    writeStore(store);
    res.json({ items: [], subtotal: 0, shippingFee: 0, total: 0 });
  });

  app.get('/api/recipes', (req: Request, res: Response) => {
    const session = getSession(req);
    const store = readStore();
    res.json({ recipes: store.recipes[session] ?? [] });
  });

  app.post('/api/recipes', (req: Request, res: Response) => {
    const session = getSession(req);
    const rawLayers = Array.isArray(req.body?.layers) ? req.body.layers : [];
    const validLayers = rawLayers
      .map((l: unknown) =>
        typeof l === 'string' ? builderStepByName.get(l) : undefined,
      )
      .filter(
        (l: (typeof BUILDER_STEPS)[number] | undefined): l is (typeof BUILDER_STEPS)[number] =>
          Boolean(l),
      );

    if (validLayers.length === 0) {
      res.status(400).json({ error: 'Select at least one valid parfait layer.' });
      return;
    }
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim().length > 0
        ? req.body.title.trim().slice(0, 80)
        : 'Custom Protein Parfait';
    const recipe: SavedRecipe = {
      id: `rcp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title,
      kind: req.body?.kind === 'shake' ? 'shake' : 'parfait',
      layers: validLayers.map((l: (typeof BUILDER_STEPS)[number]) => l.name),
      totalPrice: validLayers.reduce(
        (sum: number, l: (typeof BUILDER_STEPS)[number]) => sum + l.price,
        0,
      ),
      createdAt: new Date().toISOString(),
    };
    const store = readStore();
    const list = store.recipes[session] ?? [];
    store.recipes[session] = [recipe, ...list].slice(0, 20);
    writeStore(store);
    res.status(201).json({ recipe });
  });

  app.get('/api/orders', (req: Request, res: Response) => {
    const session = getSession(req);
    const store = readStore();
    const ids = store.ordersBySession[session] ?? [];
    const orders = ids
      .map((id) => store.orders[id])
      .filter((o): o is OrderRecord => Boolean(o));
    res.json({ orders });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const session = getSession(req);
    const source = req.body?.source === 'builder' ? 'builder' : 'cart';
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const normalizedItems = rawItems
      .slice(0, 50)
      .map(normalizeCartItem)
      .filter((i: CartItem | null): i is CartItem => Boolean(i));

    if (normalizedItems.length === 0) {
      res.status(400).json({ error: 'Your order must include at least one item.' });
      return;
    }

    let customer = {
      fullName: 'Parfait Bar Guest',
      phone: '9999999999',
      address: 'In-Studio Counter Pickup',
      postalCode: '411001',
      paymentMethod: 'COD' as 'COD' | 'UPI',
    };

    if (source !== 'builder') {
      const formInput = {
        fullName: String(req.body?.customer?.fullName ?? ''),
        phone: String(req.body?.customer?.phone ?? ''),
        address: String(req.body?.customer?.address ?? ''),
        postalCode: String(req.body?.customer?.postalCode ?? ''),
        paymentMethod:
          req.body?.customer?.paymentMethod === 'UPI'
            ? ('UPI' as const)
            : ('COD' as const),
      };
      const validation = validateCheckoutForm(formInput);
      if (!validation.valid) {
        res.status(400).json({
          error: 'Please check your delivery details.',
          fieldErrors: validation.errors,
        });
        return;
      }
      customer = {
        fullName: formInput.fullName.trim().slice(0, 100),
        phone: formInput.phone.replace(/\D/g, '').slice(0, 13),
        address: formInput.address.trim().slice(0, 240),
        postalCode: formInput.postalCode.replace(/\D/g, '').slice(0, 6),
        paymentMethod: formInput.paymentMethod,
      };
    }

    const customRecipe = Array.isArray(req.body?.customRecipe)
      ? req.body.customRecipe
          .map((l: unknown) =>
            typeof l === 'string' ? builderStepByName.get(l)?.name : undefined,
          )
          .filter((name: string | undefined): name is string => Boolean(name))
      : undefined;

    const store = readStore();
    const orderNumber = generateOrderNumber(store.sequence);
    const plainId = orderNumber.replace('#', '');
    store.sequence += 1;

    const subtotal = calculateSubtotal(normalizedItems);
    const shippingFee =
      source === 'builder' ? 0 : calculateShipping(subtotal);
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
    const prevOrders = store.ordersBySession[session] ?? [];
    store.ordersBySession[session] = [plainId, ...prevOrders].slice(0, 30);

    if (req.body?.clearCart) {
      store.carts[session] = [];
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
      const prevRecipes = store.recipes[session] ?? [];
      store.recipes[session] = [savedRecipe, ...prevRecipes].slice(0, 20);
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
    const session = getSession(req);
    const allowed = (store.ordersBySession[session] ?? []).includes(rawId);
    if (!allowed) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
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
