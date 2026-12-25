import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import {
  calculateShipping,
  calculateSubtotal,
  formatINR,
  getFreeShippingProgress,
  type CartItem,
} from '../utils/storeLogic.ts';
import { PRODUCTS, type Product } from '../data/catalog.ts';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
  onAddUpsell: (product: Product) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onAddUpsell,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = calculateSubtotal(items);
  const shipping = calculateShipping(subtotal);
  const total = subtotal + shipping;
  const progress = getFreeShippingProgress(subtotal);
  const upsell = items.length
    ? PRODUCTS.find(
        (p) =>
          p.category === 'Super Seeds' &&
          typeof p.price === 'number' &&
          !items.some((i) => i.id === p.id),
      )
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      data-testid="cart-drawer"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close cart backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-[#1e1619]/45 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Panel */}
      <div className="relative z-10 flex h-full w-full max-w-[420px] flex-col bg-[#faf8f6] text-[#1e1619] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1e1619]/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#a83a5a]" />
            <h2 className="text-[18px] font-bold">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1e1619]/14 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free Shipping Progress Bar (₹399 threshold) */}
        <div className="border-b border-[#1e1619]/10 bg-white px-6 py-3.5">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold">
            <Truck className="h-4 w-4 shrink-0 text-[#a83a5a]" />
            {progress.qualified ? (
              <span className="text-[#2c6b48]">
                You unlocked free shipping on this order.
              </span>
            ) : (
              <span>
                Add <strong className="font-mono-tech">{formatINR(progress.remaining)}</strong> more for free shipping over ₹399
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1e1619]/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress.percent}%`,
                backgroundColor: progress.qualified ? '#2c6b48' : '#a83a5a',
              }}
            />
          </div>
        </div>

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1e1619]/6 text-[#1e1619]/45">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-4 text-[16px] font-bold">Your bag is empty</p>
              <p className="mt-1 max-w-[240px] text-[13.5px] text-[#1e1619]/65">
                Add protein muesli, oats, super seeds, or a custom parfait to get started.
              </p>
              <a
                href="#protein-shop"
                onClick={onClose}
                className="mt-5 rounded-full bg-[#1e1619] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#3a282f]"
              >
                Explore Products
              </a>
            </div>
          ) : (
            <ul className="divide-y divide-[#1e1619]/10">
              {items.map((item) => (
                <li key={item.id} className="flex gap-3.5 py-4">
                  <div
                    className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl border border-[#1e1619]/8 flex items-center justify-center bg-white"
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.dataset.fallbackApplied) return;
                          target.dataset.fallbackApplied = '1';
                          target.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                            `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="#faf7f4"/><circle cx="40" cy="40" r="14" fill="${item.accentHex ?? '#a83a5a'}"/></svg>`,
                          )}`;
                        }}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <span
                        className="h-5 w-5 rounded-full"
                        style={{ backgroundColor: item.accentHex ?? '#a83a5a' }}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-[#1e1619]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-[#1e1619]/60">
                          {item.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name} from cart`}
                        onClick={() => onRemoveItem(item.id)}
                        className="rounded-md p-1 text-[#1e1619]/45 hover:bg-black/5 hover:text-[#b91c1c] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center rounded-lg border border-[#1e1619]/14 bg-white">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${item.name}`}
                          onClick={() => onUpdateQty(item.id, -1)}
                          className="flex h-7 w-7 items-center justify-center hover:bg-black/5 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-tech w-7 text-center text-[12.5px] font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${item.name}`}
                          onClick={() => onUpdateQty(item.id, 1)}
                          className="flex h-7 w-7 items-center justify-center hover:bg-black/5 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-mono-tech text-[14px] font-medium text-[#1e1619]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-[#1e1619]/10 bg-white px-6 py-5 space-y-3">
            {upsell && (
              <button
                type="button"
                onClick={() => onAddUpsell(upsell)}
                className="mb-3 w-full cursor-pointer rounded-xl border border-dashed border-[#a83a5a] px-3 py-2.5 text-left text-[13px] font-semibold"
              >
                Pair it with {upsell.shortName} · +₹{upsell.price}
              </button>
            )}
            <div className="flex items-center justify-between text-[13.5px] text-[#1e1619]/70">
              <span>Subtotal</span>
              <span data-testid="cart-subtotal" className="font-mono-tech font-medium text-[#1e1619]">
                {formatINR(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[13.5px] text-[#1e1619]/70">
              <span>Shipping</span>
              <span className="font-mono-tech font-medium text-[#1e1619]">
                {shipping === 0 ? 'Free' : formatINR(shipping)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#1e1619]/10 pt-3">
              <span className="text-[15px] font-bold">Total</span>
              <span className="font-mono-tech text-[18px] font-medium">
                {formatINR(total)}
              </span>
            </div>

            <button
              type="button"
              data-testid="proceed-checkout-btn"
              onClick={onCheckout}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1e1619] px-5 py-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#3a282f] cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
