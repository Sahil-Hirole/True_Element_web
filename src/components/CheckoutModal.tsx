import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  calculateShipping,
  calculateSubtotal,
  formatINR,
  validateCheckoutForm,
  type CartItem,
  type CheckoutFormInput,
  type OrderRecord,
} from '../utils/storeLogic.ts';
import {
  isExternalBackendConfigured,
  placeOrder,
  submitPayment,
} from '../services/api.ts';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onOrderComplete: (order: OrderRecord) => void;
}

const INITIAL_FORM: CheckoutFormInput = {
  fullName: '',
  phone: '',
  address: '',
  postalCode: '',
  paymentMethod: 'COD',
};

export function CheckoutModal({
  open,
  items,
  onClose,
  onOrderComplete,
}: CheckoutModalProps) {
  const [form, setForm] = useState<CheckoutFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [paymentNote, setPaymentNote] = useState<string | null>(null);

  if (!open) return null;

  const subtotal = calculateSubtotal(items);
  const shipping = calculateShipping(subtotal);
  const total = subtotal + shipping;

  const handleClose = () => {
    setConfirmedOrder(null);
    setPaymentNote(null);
    setSubmitError(null);
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    try {
      const customRecipe = items
        .filter((i) => i.kind === 'custom-shake' && i.customLayers)
        .flatMap((i) => i.customLayers ?? []);

      const result = await placeOrder({
        source: 'cart',
        items,
        customer: form,
        customRecipe: customRecipe.length > 0 ? customRecipe : undefined,
        clearCart: true,
      });

      if (!result.order) {
        if (result.fieldErrors) {
          setErrors(result.fieldErrors as Partial<Record<keyof CheckoutFormInput, string>>);
        }
        setSubmitError(result.error || 'Unable to place your order.');
        return;
      }

      if (form.paymentMethod === 'UPI' || isExternalBackendConfigured()) {
        const payRes = await submitPayment({
          orderNumber: result.order.orderNumber,
          amount: result.order.total,
          method: form.paymentMethod,
          customer: {
            fullName: result.order.customer.fullName,
            phone: result.order.customer.phone,
            postalCode: result.order.customer.postalCode,
          },
        });
        if (payRes.paymentId || payRes.status) {
          setPaymentNote(
            payRes.message ||
              `Payment ${payRes.status ?? 'initiated'}${payRes.paymentId ? ` (${payRes.paymentId})` : ''}.`,
          );
        }
      }

      setConfirmedOrder(result.order);
      setForm(INITIAL_FORM);
      onOrderComplete(result.order);
    } catch {
      setSubmitError('Connection error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      data-testid="checkout-modal"
    >
      <button
        type="button"
        aria-label="Close checkout backdrop"
        onClick={handleClose}
        className="fixed inset-0 bg-[#1e1619]/55 backdrop-blur-xs cursor-pointer"
      />

      <div className="relative z-10 max-h-[90svh] w-full max-w-[540px] overflow-y-auto rounded-3xl bg-[#faf8f6] p-6 text-[#1e1619] shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#1e1619]/10 pb-4">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#a83a5a]">
              {confirmedOrder ? 'Order Confirmed' : 'Express Checkout'}
            </p>
            <h2 className="mt-1 text-[24px] font-bold">
              {confirmedOrder ? `Order ${confirmedOrder.orderNumber}` : 'Delivery Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close checkout modal"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1e1619]/14 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmedOrder ? (
          <div data-testid="order-confirmation" className="mt-6 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[#2c6b48]/20 bg-[#2c6b48]/8 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2c6b48]" />
              <div>
                <p className="text-[14.5px] font-bold text-[#1e1619]">
                  Order {confirmedOrder.orderNumber} Confirmed — Preparing Shipment
                </p>
                <p className="mt-0.5 text-[13px] text-[#1e1619]/75">
                  Delivering to {confirmedOrder.customer.fullName}, PIN {confirmedOrder.customer.postalCode} ({confirmedOrder.customer.paymentMethod}).
                </p>
                {paymentNote && (
                  <p className="mt-1 text-[12px] font-medium text-[#2c6b48]">
                    {paymentNote}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1e1619]/10 bg-white p-4">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#1e1619]/55">
                Receipt Summary
              </p>
              <ul className="mt-3 divide-y divide-[#1e1619]/8 text-[13.5px]">
                {confirmedOrder.items.map((item) => (
                  <li key={item.id} className="flex justify-between py-2 gap-3">
                    <span>
                      {item.quantity} × {item.name}
                    </span>
                    <span className="font-mono-tech shrink-0">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 space-y-1.5 border-t border-[#1e1619]/10 pt-3 text-[13.5px]">
                <div className="flex justify-between text-[#1e1619]/70">
                  <span>Shipping</span>
                  <span className="font-mono-tech">
                    {confirmedOrder.shippingFee === 0
                      ? 'Free'
                      : formatINR(confirmedOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-[16px] font-bold">
                  <span>Total Paid / Due</span>
                  <span className="font-mono-tech">{formatINR(confirmedOrder.total)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="w-full rounded-xl bg-[#1e1619] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#3a282f] cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="checkout-name" className="block text-[13px] font-semibold">
                Full Name
              </label>
              <input
                id="checkout-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                placeholder="Riya Deshmukh"
                className="mt-1.5 w-full rounded-xl border border-[#1e1619]/18 bg-white px-4 py-2.5 text-[14px] focus:border-[#a83a5a] focus:outline-none"
              />
              {errors.fullName && (
                <p className="mt-1 text-[12px] text-[#b91c1c]">{errors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-phone" className="block text-[13px] font-semibold">
                  Mobile Number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="9876543210"
                  className="mt-1.5 w-full rounded-xl border border-[#1e1619]/18 bg-white px-4 py-2.5 text-[14px] focus:border-[#a83a5a] focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-[12px] text-[#b91c1c]">{errors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-pin" className="block text-[13px] font-semibold">
                  PIN Code
                </label>
                <input
                  id="checkout-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={form.postalCode}
                  onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
                  placeholder="411045"
                  className="mt-1.5 w-full rounded-xl border border-[#1e1619]/18 bg-white px-4 py-2.5 text-[14px] font-mono-tech focus:border-[#a83a5a] focus:outline-none"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-[12px] text-[#b91c1c]">{errors.postalCode}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="checkout-address" className="block text-[13px] font-semibold">
                Street Address &amp; City
              </label>
              <textarea
                id="checkout-address"
                rows={2}
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="Flat 402, Baner Road, Balewadi, Pune"
                className="mt-1.5 w-full rounded-xl border border-[#1e1619]/18 bg-white px-4 py-2.5 text-[14px] focus:border-[#a83a5a] focus:outline-none"
              />
              {errors.address && (
                <p className="mt-1 text-[12px] text-[#b91c1c]">{errors.address}</p>
              )}
            </div>

            <fieldset>
              <legend className="text-[13px] font-semibold">Payment Method</legend>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(['COD', 'UPI'] as const).map((method) => {
                  const selected = form.paymentMethod === method;
                  return (
                    <label
                      key={method}
                      className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                        selected
                          ? 'border-[#1e1619] bg-[#1e1619] text-white'
                          : 'border-[#1e1619]/18 bg-white text-[#1e1619] hover:border-[#1e1619]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={selected}
                        onChange={() => setForm((f) => ({ ...f, paymentMethod: method }))}
                        className="sr-only"
                      />
                      {method === 'COD' ? 'Cash on Delivery' : 'UPI on Delivery'}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="rounded-2xl border border-[#1e1619]/10 bg-white px-4 py-3 text-[13.5px]">
              <div className="flex justify-between text-[#1e1619]/70">
                <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span className="font-mono-tech">{formatINR(subtotal)}</span>
              </div>
              <div className="mt-1 flex justify-between text-[#1e1619]/70">
                <span>Shipping (Free over ₹399)</span>
                <span className="font-mono-tech">
                  {shipping === 0 ? 'Free' : formatINR(shipping)}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-[#1e1619]/10 pt-2 text-[16px] font-bold">
                <span>Order Total</span>
                <span className="font-mono-tech">{formatINR(total)}</span>
              </div>
            </div>

            {submitError && (
              <p className="text-[12.5px] font-medium text-[#b91c1c]" role="alert">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              data-testid="submit-checkout-btn"
              disabled={submitting}
              className="w-full rounded-xl bg-[#1e1619] px-5 py-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#3a282f] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Placing Order…' : `Confirm Order · ${formatINR(total)}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
