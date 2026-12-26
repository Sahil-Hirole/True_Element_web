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
} from '../utils/storeLogic.ts';

const SESSION_KEY = 'te_session_id_v1';
const CART_KEY = 'te_cart_v1';
const ORDERS_KEY = 'te_orders_v1';
const RECIPES_KEY = 'te_recipes_v1';

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      fieldErrors?: Record<string, string>;
      isNetworkError?: boolean;
    },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status ?? 500;
    this.fieldErrors = options?.fieldErrors;
    this.isNetworkError = Boolean(options?.isNetworkError);
  }
}

export function normalizeApiBaseUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return trimmed.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function getApiBaseUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_API_URL === 'string'
      ? import.meta.env.VITE_API_URL
      : '';
  return normalizeApiBaseUrl(envUrl);
}

export function isExternalBackendConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

export function buildApiUrl(path: string, baseUrl = getApiBaseUrl()): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
}

export function buildWsUrl(path: string, baseUrl = getApiBaseUrl()): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (baseUrl) {
    const parsed = new URL(baseUrl);
    const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProto}//${parsed.host}${normalizedPath}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${normalizedPath}`;
}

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

export interface PaymentPayload {
  orderNumber: string;
  amount: number;
  method: 'COD' | 'UPI';
  customer?: {
    fullName: string;
    phone: string;
    postalCode: string;
  };
}

export interface PaymentResponse {
  paymentId?: string;
  status?: string;
  upiUri?: string;
  message?: string;
  error?: string;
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

function buildHeaders(hasJsonBody: boolean, includeSession = true): Record<string, string> {
  const result: Record<string, string> = {};
  if (hasJsonBody) {
    result['Content-Type'] = 'application/json';
  }
  if (includeSession && typeof window !== 'undefined') {
    result['x-session-id'] = getSessionId();
  }
  if (inMemoryAuthToken) {
    result.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return result;
}

async function safeParseJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  includeSession?: boolean;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const hasJsonBody = options.body !== undefined;
  const url = buildApiUrl(path);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'include',
      headers: buildHeaders(hasJsonBody, options.includeSession ?? true),
      body: hasJsonBody ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please check your connection.', {
      status: 0,
      isNetworkError: true,
    });
  }

  const data = await safeParseJson<
    T & { error?: string; message?: string; fieldErrors?: Record<string, string> }
  >(response);

  if (!response.ok) {
    const message =
      data?.error ||
      data?.message ||
      (response.status >= 500
        ? 'Something went wrong. Please try again.'
        : `Request failed (${response.status}).`);
    throw new ApiError(message, {
      status: response.status,
      fieldErrors: data?.fieldErrors,
      isNetworkError: false,
    });
  }

  return (data ?? {}) as T;
}

export function normalizeApiError(
  err: unknown,
  fallbackMessage = 'Something went wrong. Please try again.',
): { message: string; status: number; fieldErrors?: Record<string, string> } {
  if (err instanceof ApiError) {
    return {
      message: err.message || fallbackMessage,
      status: err.status,
      fieldErrors: err.fieldErrors,
    };
  }
  if (err instanceof Error && err.message) {
    return { message: err.message, status: 500 };
  }
  return { message: fallbackMessage, status: 500 };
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

export async function fetchMediaManifest(): Promise<{
  products?: string[];
  videos?: string[];
}> {
  return apiRequest<{ products?: string[]; videos?: string[] }>('/api/media-manifest', {
    includeSession: false,
  });
}

export async function fetchProducts(category: ProductCategory): Promise<Product[]> {
  try {
    const query =
      category && category !== 'All'
        ? `?category=${encodeURIComponent(category)}`
        : '';
    const data = await apiRequest<{ products?: Product[] }>(`/api/products${query}`);
    const list = Array.isArray(data.products) ? data.products : PRODUCTS;
    return category === 'All' ? list : filterProductsByCategory(list, category);
  } catch {
    return filterProductsByCategory(PRODUCTS, category);
  }
}

export async function fetchCart(): Promise<CartItem[]> {
  try {
    const data = await apiRequest<{ items?: CartItem[] }>('/api/cart');
    const items = Array.isArray(data.items) ? data.items : [];
    writeLocalCart(items);
    return items;
  } catch {
    return readLocalCart();
  }
}

export async function syncCart(items: CartItem[]): Promise<CartItem[]> {
  writeLocalCart(items);
  try {
    const data = await apiRequest<{ items?: CartItem[] }>('/api/cart', {
      method: 'PUT',
      body: { items },
    });
    const next = Array.isArray(data.items) ? data.items : items;
    writeLocalCart(next);
    return next;
  } catch {
    return items;
  }
}

export async function fetchOrders(): Promise<OrderRecord[]> {
  try {
    const data = await apiRequest<{ orders?: OrderRecord[] }>('/api/orders');
    const orders = Array.isArray(data.orders) ? data.orders : [];
    writeLocalOrders(orders);
    return orders;
  } catch {
    return readLocalOrders();
  }
}

export async function fetchOrderById(orderNumberOrId: string): Promise<OrderRecord | null> {
  const plain = orderNumberOrId.replace(/^#/, '').trim();
  try {
    const data = await apiRequest<{ order?: OrderRecord }>(
      `/api/orders/${encodeURIComponent(plain)}`,
    );
    return data.order ?? null;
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
    const data = await apiRequest<{ recipes?: SavedRecipe[] }>('/api/recipes');
    const recipes = Array.isArray(data.recipes) ? data.recipes : [];
    writeLocalRecipes(recipes);
    return recipes;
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
    const data = await apiRequest<{ recipe?: SavedRecipe }>('/api/recipes', {
      method: 'POST',
      body: input,
    });
    if (!data.recipe) return null;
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
  try {
    const data = await apiRequest<{ order?: OrderRecord }>('/api/orders', {
      method: 'POST',
      body: payload,
    });
    if (!data.order) {
      return { error: 'Could not place order. Please try again.' };
    }
    const existing = readLocalOrders();
    writeLocalOrders([data.order, ...existing]);
    if (payload.clearCart) {
      writeLocalCart([]);
    }
    return { order: data.order };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Could not place order. Please try again.');
    return {
      error: normalized.message,
      fieldErrors: normalized.fieldErrors,
    };
  }
}

export async function submitPayment(payload: PaymentPayload): Promise<PaymentResponse> {
  try {
    return await apiRequest<PaymentResponse>('/api/payments', {
      method: 'POST',
      body: payload,
    });
  } catch (err) {
    const normalized = normalizeApiError(err, 'Payment verification unavailable.');
    return { error: normalized.message };
  }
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
    const data = await apiRequest<{ ok?: boolean; status?: string; geminiConfigured?: boolean }>(
      isExternalBackendConfigured() ? '/health' : '/api/health',
      { includeSession: false },
    );
    return {
      ok: Boolean(data.ok ?? data.status === 'ok'),
      geminiConfigured: Boolean(data.geminiConfigured),
    };
  } catch {
    if (isExternalBackendConfigured()) {
      try {
        const fallback = await apiRequest<{ ok?: boolean; geminiConfigured?: boolean }>(
          '/api/health',
          { includeSession: false },
        );
        return {
          ok: Boolean(fallback.ok),
          geminiConfigured: Boolean(fallback.geminiConfigured),
        };
      } catch {
        return { ok: false, geminiConfigured: false };
      }
    }
    return { ok: false, geminiConfigured: false };
  }
}

async function callGeminiWithFallback<T>(
  subRoute: string,
  task: string,
  body: Record<string, unknown>,
): Promise<T> {
  try {
    return await apiRequest<T>(subRoute, { method: 'POST', body });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return apiRequest<T>('/api/gemini', {
        method: 'POST',
        body: { task, ...body },
      });
    }
    throw err;
  }
}

export async function generateSvgLayers(prompt: string): Promise<{
  svg?: string;
  previewDataUrl?: string;
  error?: string;
}> {
  try {
    return await callGeminiWithFallback<{ svg?: string; previewDataUrl?: string }>(
      '/api/gemini/svg-layers',
      'svg-layers',
      { prompt },
    );
  } catch (err) {
    return {
      error: normalizeApiError(err, 'Could not generate layered SVG.').message,
    };
  }
}

export async function runNutritionDecision(
  input: string,
): Promise<{ result?: NutritionDecisionResult; error?: string }> {
  try {
    const result = await callGeminiWithFallback<NutritionDecisionResult>(
      '/api/gemini/decide',
      'decide',
      { input },
    );
    return { result };
  } catch (err) {
    return {
      error: normalizeApiError(err, 'Could not evaluate nutrition goal.').message,
    };
  }
}

export async function runSemanticSearch(payload: {
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<{ results?: SemanticMatchResult[]; error?: string }> {
  try {
    const data = await callGeminiWithFallback<{ results?: SemanticMatchResult[] }>(
      '/api/gemini/search',
      'search',
      payload,
    );
    return { results: data.results ?? [] };
  } catch (err) {
    return {
      error: normalizeApiError(err, 'Could not run semantic matching.').message,
    };
  }
}

export async function transcribeUploadedAudio(payload: {
  data: string;
  mimeType: string;
}): Promise<{ transcript?: string; error?: string }> {
  try {
    const data = await callGeminiWithFallback<{ transcript?: string }>(
      '/api/gemini/transcribe',
      'transcribe',
      payload,
    );
    return { transcript: data.transcript };
  } catch (err) {
    return {
      error: normalizeApiError(err, 'Could not transcribe audio clip.').message,
    };
  }
}

export async function registerAccount(payload: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthActionResponse> {
  try {
    const data = await apiRequest<{
      token?: string;
      user?: PublicUser;
      message?: string;
    }>('/api/auth/register', { method: 'POST', body: payload });
    if (data.token) {
      setAuthToken(data.token);
    }
    if (data.user) {
      return { user: data.user, message: data.message };
    }
    return { message: data.message };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Please check your registration details.');
    return {
      error: normalized.message,
      fieldErrors: normalized.fieldErrors,
    };
  }
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthActionResponse> {
  try {
    const data = await apiRequest<{
      token?: string;
      user?: PublicUser;
      message?: string;
    }>('/api/auth/login', { method: 'POST', body: payload });
    if (data.token) {
      setAuthToken(data.token);
    }
    if (data.user) {
      return { user: data.user, message: data.message };
    }
    return { error: 'Invalid email or password.' };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Invalid email or password.');
    return {
      error: normalized.message,
      fieldErrors: normalized.fieldErrors,
    };
  }
}

export async function forgotPassword(payload: {
  email: string;
}): Promise<AuthActionResponse> {
  try {
    const data = await apiRequest<{ message?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: payload,
      includeSession: false,
    });
    return { message: data.message };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Enter a valid email address.');
    return {
      error: normalized.message,
      fieldErrors: normalized.fieldErrors,
    };
  }
}

export async function resetPassword(payload: {
  token: string;
  password: string;
}): Promise<AuthActionResponse> {
  try {
    const data = await apiRequest<{ message?: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
      includeSession: false,
    });
    return { message: data.message };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Unable to reset password.');
    return {
      error: normalized.message,
      fieldErrors: normalized.fieldErrors,
    };
  }
}

export async function fetchCurrentUser(): Promise<PublicUser | null> {
  if (!inMemoryAuthToken && !isExternalBackendConfigured()) return null;
  try {
    const data = await apiRequest<{ user?: PublicUser }>('/api/auth/me');
    return data.user ?? null;
  } catch {
    setAuthToken(null);
    return null;
  }
}

export async function logoutAccount(): Promise<void> {
  try {
    if (inMemoryAuthToken || isExternalBackendConfigured()) {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    }
  } catch {
    // Ignore network errors on logout cleanup
  } finally {
    setAuthToken(null);
  }
}
