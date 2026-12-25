import {
  PRODUCTS,
  type Product,
  type ProductCategory,
} from '../data/catalog.ts';
import {
  filterProductsByCategory,
  type CartItem,
  type CheckoutFormInput,
  type OrderRecord,
  type SavedRecipe,
} from './storeLogic.ts';

const SESSION_KEY = 'te_session_id_v1';
const CART_KEY = 'te_cart_v1';
const ORDERS_KEY = 'te_orders_v1';
const RECIPES_KEY = 'te_recipes_v1';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface AuthActionResponse {
  user?: PublicUser;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

// Held strictly in JS memory per security policy (never persisted to localStorage/sessionStorage)
let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function hasAuthToken(): boolean {
  return inMemoryAuthToken !== null;
}

export function getSessionId(): string {
  try {
    let existing = window.localStorage.getItem(SESSION_KEY);
    if (!existing || !/^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      const rand = Math.random().toString(36).slice(2, 10);
      existing = `te_${Date.now().toString(36)}_${rand}`;
      window.localStorage.setItem(SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return 'guest-default';
  }
}

function headers(): Record<string, string> {
  const base: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-session-id': getSessionId(),
  };
  if (inMemoryAuthToken) {
    base.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return base;
}

export function readLocalCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalCart(items: CartItem[]): void {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalOrders(): OrderRecord[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: OrderRecord[]): void {
  try {
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders.slice(0, 30)));
  } catch {
    // Ignore
  }
}

function readLocalRecipes(): SavedRecipe[] {
  try {
    const raw = window.localStorage.getItem(RECIPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedRecipe[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRecipes(recipes: SavedRecipe[]): void {
  try {
    window.localStorage.setItem(RECIPES_KEY, JSON.stringify(recipes.slice(0, 20)));
  } catch {
    // Ignore
  }
}

export async function fetchProducts(category: ProductCategory): Promise<Product[]> {
  try {
    const res = await fetch(
      `/api/products?category=${encodeURIComponent(category)}`,
      { headers: { 'x-session-id': getSessionId() } },
    );
    if (!res.ok) throw new Error('Failed to load products');
    const data = (await res.json()) as { products: Product[] };
    return data.products;
  } catch {
    return filterProductsByCategory(PRODUCTS, category);
  }
}

export async function fetchCart(): Promise<CartItem[]> {
  try {
    const res = await fetch('/api/cart', { headers: headers() });
    if (!res.ok) throw new Error('Cart fetch failed');
    const data = (await res.json()) as { items: CartItem[] };
    writeLocalCart(data.items);
    return data.items;
  } catch {
    return readLocalCart();
  }
}

export async function syncCart(items: CartItem[]): Promise<CartItem[]> {
  writeLocalCart(items);
  try {
    const res = await fetch('/api/cart', {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ items }),
    });
    if (!res.ok) throw new Error('Cart sync failed');
    const data = (await res.json()) as { items: CartItem[] };
    writeLocalCart(data.items);
    return data.items;
  } catch {
    return items;
  }
}

export async function fetchOrders(): Promise<OrderRecord[]> {
  try {
    const res = await fetch('/api/orders', { headers: headers() });
    if (!res.ok) throw new Error('Orders fetch failed');
    const data = (await res.json()) as { orders: OrderRecord[] };
    writeLocalOrders(data.orders);
    return data.orders;
  } catch {
    return readLocalOrders();
  }
}

export async function fetchOrderById(orderNumberOrId: string): Promise<OrderRecord | null> {
  const plain = orderNumberOrId.replace(/^#/, '').trim();
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(plain)}`, {
      headers: headers(),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { order: OrderRecord };
    return data.order;
  } catch {
    return (
      readLocalOrders().find(
        (o) => o.orderNumber.replace('#', '') === plain,
      ) ?? null
    );
  }
}

export async function fetchRecipes(): Promise<SavedRecipe[]> {
  try {
    const res = await fetch('/api/recipes', { headers: headers() });
    if (!res.ok) throw new Error('Recipes fetch failed');
    const data = (await res.json()) as { recipes: SavedRecipe[] };
    writeLocalRecipes(data.recipes);
    return data.recipes;
  } catch {
    return readLocalRecipes();
  }
}

export async function saveRecipe(input: {
  title: string;
  kind: 'parfait' | 'shake';
  layers: string[];
}): Promise<SavedRecipe | null> {
  try {
    const res = await fetch('/api/recipes', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error('Save recipe failed');
    const data = (await res.json()) as { recipe: SavedRecipe };
    const existing = readLocalRecipes();
    writeLocalRecipes([data.recipe, ...existing]);
    return data.recipe;
  } catch {
    return null;
  }
}

export async function placeOrder(payload: {
  source: 'cart' | 'builder';
  items: CartItem[];
  customer?: CheckoutFormInput;
  customRecipe?: string[];
  clearCart?: boolean;
}): Promise<{ order?: OrderRecord; error?: string; fieldErrors?: Record<string, string> }> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    order?: OrderRecord;
    error?: string;
    fieldErrors?: Record<string, string>;
  };
  if (!res.ok || !data.order) {
    return {
      error: data.error || 'Could not place order. Please try again.',
      fieldErrors: data.fieldErrors,
    };
  }
  const existing = readLocalOrders();
  writeLocalOrders([data.order, ...existing]);
  if (payload.clearCart) {
    writeLocalCart([]);
  }
  return { order: data.order };
}

export interface NutritionDecisionResult {
  isHighProteinFit: { probability: number; confidence: number } | null;
  recommendedCategory: {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
  proteinDensityScore: {
    score: number;
    normalized: number;
    topLabel?: string;
    confidence: number;
  } | null;
}

export interface SemanticMatchResult {
  product: Product;
  score: number;
}

export async function fetchApiHealth(): Promise<{ ok: boolean; geminiConfigured: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, geminiConfigured: false };
    return (await res.json()) as { ok: boolean; geminiConfigured: boolean };
  } catch {
    return { ok: false, geminiConfigured: false };
  }
}

export async function generateSvgLayers(prompt: string): Promise<{
  svg?: string;
  previewDataUrl?: string;
  error?: string;
}> {
  const res = await fetch('/api/gemini/svg-layers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const data = (await res.json()) as {
    svg?: string;
    previewDataUrl?: string;
    error?: string;
  };
  if (!res.ok) {
    return { error: data.error || 'Could not generate layered SVG.' };
  }
  return data;
}

export async function runNutritionDecision(
  input: string,
): Promise<{ result?: NutritionDecisionResult; error?: string }> {
  const res = await fetch('/api/gemini/decide', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input }),
  });
  const data = (await res.json()) as NutritionDecisionResult & { error?: string };
  if (!res.ok) {
    return { error: data.error || 'Could not evaluate nutrition goal.' };
  }
  return { result: data };
}

export async function runSemanticSearch(payload: {
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<{ results?: SemanticMatchResult[]; error?: string }> {
  const res = await fetch('/api/gemini/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    results?: SemanticMatchResult[];
    error?: string;
  };
  if (!res.ok) {
    return { error: data.error || 'Could not run semantic matching.' };
  }
  return { results: data.results ?? [] };
}

export async function transcribeUploadedAudio(payload: {
  data: string;
  mimeType: string;
}): Promise<{ transcript?: string; error?: string }> {
  const res = await fetch('/api/gemini/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { transcript?: string; error?: string };
  if (!res.ok) {
    return { error: data.error || 'Could not transcribe audio clip.' };
  }
  return { transcript: data.transcript };
}

async function safeParseJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function registerAccount(payload: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthActionResponse> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(payload),
  });
  const data = await safeParseJson<{
    token?: string;
    user?: PublicUser;
    message?: string;
    error?: string;
    fieldErrors?: Record<string, string>;
  }>(res);
  if (res.ok && data?.token && data.user) {
    setAuthToken(data.token);
    return { user: data.user };
  }
  if (res.ok && data?.message) {
    return { message: data.message };
  }
  return {
    error: data?.error || 'Please check your registration details.',
    fieldErrors: data?.fieldErrors,
  };
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthActionResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(payload),
  });
  const data = await safeParseJson<{
    token?: string;
    user?: PublicUser;
    error?: string;
    fieldErrors?: Record<string, string>;
  }>(res);
  if (res.ok && data?.token && data.user) {
    setAuthToken(data.token);
    return { user: data.user };
  }
  return {
    error: data?.error || 'Invalid email or password.',
    fieldErrors: data?.fieldErrors,
  };
}

export async function forgotPassword(payload: {
  email: string;
}): Promise<AuthActionResponse> {
  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await safeParseJson<{
    message?: string;
    error?: string;
    fieldErrors?: Record<string, string>;
  }>(res);
  if (res.ok && data?.message) {
    return { message: data.message };
  }
  return {
    error: data?.error || 'Enter a valid email address.',
    fieldErrors: data?.fieldErrors,
  };
}

export async function resetPassword(payload: {
  token: string;
  password: string;
}): Promise<AuthActionResponse> {
  const res = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await safeParseJson<{
    message?: string;
    error?: string;
    fieldErrors?: Record<string, string>;
  }>(res);
  if (res.ok && data?.message) {
    return { message: data.message };
  }
  return {
    error: data?.error || 'Unable to reset password.',
    fieldErrors: data?.fieldErrors,
  };
}

export async function fetchCurrentUser(): Promise<PublicUser | null> {
  if (!inMemoryAuthToken) return null;
  try {
    const res = await fetch('/api/auth/me', { headers: headers() });
    if (!res.ok) {
      setAuthToken(null);
      return null;
    }
    const data = await safeParseJson<{ user?: PublicUser }>(res);
    return data?.user ?? null;
  } catch {
    return null;
  }
}

export async function logoutAccount(): Promise<void> {
  try {
    if (inMemoryAuthToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: headers(),
      });
    }
  } catch {
    // Ignore network errors on logout cleanup
  } finally {
    setAuthToken(null);
  }
}


