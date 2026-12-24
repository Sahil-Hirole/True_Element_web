import { useState } from 'react';
import { Receipt, Sparkles, X } from 'lucide-react';
import {
  formatINR,
  type OrderRecord,
  type SavedRecipe,
} from '../utils/storeLogic.ts';
import { fetchOrderById } from '../utils/api.ts';

interface AccountDrawerProps {
  open: boolean;
  orders: OrderRecord[];
  recipes: SavedRecipe[];
  onClose: () => void;
  onAddRecipeToCart: (recipe: SavedRecipe) => void;
}

export function AccountDrawer({
  open,
  orders,
  recipes,
  onClose,
  onAddRecipeToCart,
}: AccountDrawerProps) {
  const [tab, setTab] = useState<'orders' | 'recipes'>('orders');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);

  if (!open) return null;

  const inspectOrder = async (order: OrderRecord) => {
    setLoadingOrder(true);
    const fetched = await fetchOrderById(order.orderNumber);
    setSelectedOrder(fetched ?? order);
    setLoadingOrder(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Account, Orders and Saved Recipes"
    >
      <button
        type="button"
        aria-label="Close account backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-[#1e1619]/45 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative z-10 flex h-full w-full max-w-[420px] flex-col bg-[#faf8f6] text-[#1e1619] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1e1619]/10 px-6 py-4">
          <h2 className="text-[18px] font-bold">Orders &amp; Recipes</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1e1619]/14 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-[#1e1619]/10 bg-white px-6">
          <button
            type="button"
            onClick={() => {
              setTab('orders');
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-1.5 border-b-2 px-2 py-3.5 text-[13.5px] font-semibold transition-colors cursor-pointer mr-6 ${
              tab === 'orders'
                ? 'border-[#a83a5a] text-[#1e1619]'
                : 'border-transparent text-[#1e1619]/55 hover:text-[#1e1619]'
            }`}
          >
            <Receipt className="h-4 w-4" />
            Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('recipes')}
            className={`flex items-center gap-1.5 border-b-2 px-2 py-3.5 text-[13.5px] font-semibold transition-colors cursor-pointer ${
              tab === 'recipes'
                ? 'border-[#a83a5a] text-[#1e1619]'
                : 'border-transparent text-[#1e1619]/55 hover:text-[#1e1619]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Saved Recipes ({recipes.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'orders' ? (
            selectedOrder ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="text-[13px] font-semibold text-[#a83a5a] hover:underline cursor-pointer"
                >
                  ← All orders
                </button>
                <div className="rounded-2xl border border-[#1e1619]/10 bg-white p-5 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono-tech text-[14px] font-medium text-[#a83a5a]">
                      ORDER {selectedOrder.orderNumber}
                    </span>
                    <span className="text-[12px] font-medium text-[#1e1619]/60">
                      {selectedOrder.status}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#1e1619]/65">
                    {selectedOrder.customer.fullName} · PIN {selectedOrder.customer.postalCode}
                  </p>
                  <ul className="divide-y divide-[#1e1619]/8 text-[13px]">
                    {selectedOrder.items.map((item) => (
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
                  <div className="flex justify-between border-t border-[#1e1619]/10 pt-3 font-bold">
                    <span>Total</span>
                    <span className="font-mono-tech">{formatINR(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>
            ) : orders.length === 0 ? (
              <p className="mt-12 text-center text-[14px] text-[#1e1619]/60">
                No orders yet. Place a parfait order in the builder or check out from your bag.
              </p>
            ) : (
              <ul className="space-y-3">
                {orders.map((order) => (
                  <li key={order.orderNumber}>
                    <button
                      type="button"
                      onClick={() => inspectOrder(order)}
                      disabled={loadingOrder}
                      className="flex w-full items-center justify-between rounded-2xl border border-[#1e1619]/10 bg-white p-4 text-left transition-colors hover:border-[#1e1619]/30 cursor-pointer"
                    >
                      <div>
                        <p className="font-mono-tech text-[13.5px] font-medium text-[#1e1619]">
                          Order {order.orderNumber}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#1e1619]/60">
                          {order.status} · {order.items.length} item(s)
                        </p>
                      </div>
                      <span className="font-mono-tech text-[14px] font-medium text-[#a83a5a]">
                        {formatINR(order.total)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : recipes.length === 0 ? (
            <p className="mt-12 text-center text-[14px] text-[#1e1619]/60">
              Complete the 7-step parfait builder and place an order to save your custom recipe here.
            </p>
          ) : (
            <ul className="space-y-3">
              {recipes.map((recipe) => (
                <li
                  key={recipe.id}
                  className="rounded-2xl border border-[#1e1619]/10 bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[14.5px] font-bold">{recipe.title}</h3>
                    <span className="font-mono-tech text-[13px] font-medium text-[#a83a5a]">
                      {formatINR(recipe.totalPrice)}
                    </span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[#1e1619]/65">
                    {recipe.layers.join(' · ')}
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddRecipeToCart(recipe)}
                    className="rounded-lg border border-[#1e1619]/16 px-3 py-1.5 text-[12px] font-semibold hover:bg-[#faf8f6] cursor-pointer"
                  >
                    Add to bag
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
