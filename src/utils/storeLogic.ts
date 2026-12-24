import {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  type BuilderStep,
  type Product,
  type ProductCategory,
} from '../data/catalog.ts';

export interface CartItem {
  id: string;
  productId?: string;
  name: string;
  subtitle: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
  accentHex?: string;
  kind: 'product' | 'custom-shake';
  customLayers?: string[];
  officialUrl?: string;
}

export interface CheckoutFormInput {
  fullName: string;
  phone: string;
  address: string;
  postalCode: string;
  paymentMethod: 'COD' | 'UPI';
}

export interface CheckoutValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof CheckoutFormInput, string>>;
}

export interface SavedRecipe {
  id: string;
  title: string;
  kind: 'parfait' | 'shake';
  layers: string[];
  totalPrice: number;
  createdAt: string;
}

export interface OrderRecord {
  orderNumber: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  customer: {
    fullName: string;
    phone: string;
    address: string;
    postalCode: string;
    paymentMethod: 'COD' | 'UPI';
  };
  customRecipe?: string[];
  createdAt: string;
  status: string;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function calculateSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(item.quantity));
    const price = Math.max(0, item.unitPrice);
    return sum + qty * price;
  }, 0);
}

export function calculateCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
}

export function calculateShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}

export function getFreeShippingProgress(subtotal: number): {
  qualified: boolean;
  remaining: number;
  percent: number;
} {
  const safe = Math.max(0, subtotal);
  if (safe >= FREE_SHIPPING_THRESHOLD) {
    return { qualified: true, remaining: 0, percent: 100 };
  }
  return {
    qualified: false,
    remaining: Math.round(FREE_SHIPPING_THRESHOLD - safe),
    percent: Math.min(100, Math.round((safe / FREE_SHIPPING_THRESHOLD) * 100)),
  };
}

export function upsertCartItem(items: CartItem[], incoming: CartItem): CartItem[] {
  const addQty = Math.max(1, Math.min(99, Math.floor(incoming.quantity)));
  const existingIdx = items.findIndex((i) => i.id === incoming.id);
  if (existingIdx === -1) {
    return [...items, { ...incoming, quantity: addQty }];
  }
  return items.map((item, idx) =>
    idx === existingIdx
      ? { ...item, quantity: Math.min(99, item.quantity + addQty) }
      : item,
  );
}

export function updateCartQuantity(
  items: CartItem[],
  id: string,
  delta: number,
): CartItem[] {
  return items
    .map((item) => {
      if (item.id !== id) return item;
      const next = Math.min(99, item.quantity + delta);
      return { ...item, quantity: next };
    })
    .filter((item) => item.quantity > 0);
}

export function removeCartItem(items: CartItem[], id: string): CartItem[] {
  return items.filter((item) => item.id !== id);
}

export function filterProductsByCategory(
  products: Product[],
  category: ProductCategory | string,
): Product[] {
  if (!category || category === 'All') return products;
  return products.filter((p) => p.category === category);
}

export function generateOrderNumber(sequence: number): string {
  const safe = Math.max(1, Math.floor(sequence));
  return `#${String(safe).padStart(4, '0')}`;
}

export function validateCheckoutForm(form: CheckoutFormInput): CheckoutValidationResult {
  const errors: Partial<Record<keyof CheckoutFormInput, string>> = {};
  const name = form.fullName.trim();
  const phone = form.phone.replace(/\D/g, '');
  const address = form.address.trim();
  const postal = form.postalCode.replace(/\D/g, '');

  if (name.length < 2) {
    errors.fullName = 'Enter your full name.';
  }
  if (phone.length < 10 || phone.length > 13) {
    errors.phone = 'Enter a valid 10-digit mobile number.';
  }
  if (address.length < 8) {
    errors.address = 'Enter a complete delivery address.';
  }
  if (postal.length !== 6) {
    errors.postalCode = 'Enter a valid 6-digit Indian PIN code.';
  }
  if (form.paymentMethod !== 'COD' && form.paymentMethod !== 'UPI') {
    errors.paymentMethod = 'Select a payment option.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Exponential decay curve from 1 at t=0 to 0 at t=T.
 * Matches WAAPI motion engine spec: (exp(-k*t) - exp(-k*T)) / (1 - exp(-k*T)).
 */
export function decay(k: number, T: number): (t: number) => number {
  const end = Math.exp(-k * T);
  const denom = 1 - end;
  return (t: number) => {
    const clamped = Math.max(0, Math.min(T, t));
    return (Math.exp(-k * clamped) - end) / denom;
  };
}

export function buildParfaitReceipt(
  steps: BuilderStep[],
  completedStepCount: number,
  includeOptional: boolean,
): { layers: BuilderStep[]; totalPrice: number; totalMl: number } {
  const maxIdx = Math.max(0, Math.min(steps.length, completedStepCount));
  const layers = steps
    .slice(0, maxIdx)
    .filter((step) => !step.optional || includeOptional);
  const totalPrice = layers.reduce((sum, s) => sum + s.price, 0);
  const totalMl = layers.length > 0 ? layers[layers.length - 1].mlLevel : 0;
  return { layers, totalPrice, totalMl };
}

export function sanitizeSessionId(raw: unknown): string {
  if (typeof raw !== 'string') return 'guest-default';
  const trimmed = raw.trim();
  return /^[a-zA-Z0-9_-]{8,64}$/.test(trimmed) ? trimmed : 'guest-default';
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

