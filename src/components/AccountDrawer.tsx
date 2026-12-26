import { useState, type FormEvent } from 'react';
import { LogOut, Receipt, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import {
  formatINR,
  type OrderRecord,
  type SavedRecipe,
} from '../utils/storeLogic.ts';
import {
  fetchOrderById,
  forgotPassword,
  loginAccount,
  logoutAccount,
  registerAccount,
  resetPassword,
  type PublicUser,
} from '../services/api.ts';

interface AccountDrawerProps {
  open: boolean;
  authUser: PublicUser | null;
  orders: OrderRecord[];
  recipes: SavedRecipe[];
  onClose: () => void;
  onAddRecipeToCart: (recipe: SavedRecipe) => void;
  onAuthSuccess: (user: PublicUser) => void;
  onLogout: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function AccountDrawer({
  open,
  authUser,
  orders,
  recipes,
  onClose,
  onAddRecipeToCart,
  onAuthSuccess,
  onLogout,
}: AccountDrawerProps) {
  const [tab, setTab] = useState<'orders' | 'recipes'>('orders');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);

  const [authPanelOpen, setAuthPanelOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!open) return null;

  const inspectOrder = async (order: OrderRecord) => {
    setLoadingOrder(true);
    const fetched = await fetchOrderById(order.orderNumber);
    setSelectedOrder(fetched ?? order);
    setLoadingOrder(false);
  };

  const openMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthPanelOpen(true);
    setAuthError(null);
    setAuthNotice(null);
    setFieldErrors({});
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    setFieldErrors({});

    try {
      if (authMode === 'login') {
        const res = await loginAccount({ email, password });
        if (res.user) {
          setPassword('');
          setAuthPanelOpen(false);
          onAuthSuccess(res.user);
        } else {
          setFieldErrors(res.fieldErrors ?? {});
          setAuthError(res.error || 'Invalid email or password.');
        }
      } else if (authMode === 'register') {
        const res = await registerAccount({ fullName, email, password });
        if (res.user) {
          setPassword('');
          setAuthPanelOpen(false);
          onAuthSuccess(res.user);
        } else if (res.message) {
          setPassword('');
          setAuthNotice(res.message);
        } else {
          setFieldErrors(res.fieldErrors ?? {});
          setAuthError(res.error || 'Please check your registration details.');
        }
      } else if (authMode === 'forgot') {
        const res = await forgotPassword({ email });
        if (res.message) {
          setAuthNotice(res.message);
        } else {
          setFieldErrors(res.fieldErrors ?? {});
          setAuthError(res.error || 'Enter a valid email address.');
        }
      } else {
        const res = await resetPassword({ token: resetToken, password });
        if (res.message) {
          setResetToken('');
          setPassword('');
          setAuthMode('login');
          setAuthNotice(res.message);
        } else {
          setFieldErrors(res.fieldErrors ?? {});
          setAuthError(res.error || 'Unable to reset password.');
        }
      }
    } catch {
      setAuthError('Something went wrong. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    await logoutAccount();
    setAuthBusy(false);
    setAuthNotice(null);
    setAuthError(null);
    onLogout();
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
          <h2 className="text-[18px] font-bold">Account, Orders &amp; Recipes</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1e1619]/14 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#1e1619]/10 bg-white px-6 py-3.5">
          {authUser ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#1e1619] truncate">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#2c6b48]" />
                  <span className="truncate">{authUser.fullName}</span>
                </p>
                <p className="text-[12px] text-[#1e1619]/60 truncate">{authUser.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#1e1619]/18 px-3 py-1.5 text-[12px] font-semibold hover:bg-[#faf8f6] cursor-pointer disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#1e1619]/75">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#a83a5a]" />
                  <span>Sign in to keep orders &amp; recipes synced</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      authPanelOpen && authMode === 'login'
                        ? setAuthPanelOpen(false)
                        : openMode('login')
                    }
                    className="rounded-lg bg-[#1e1619] px-2.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#3a282f] cursor-pointer"
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      authPanelOpen && authMode === 'register'
                        ? setAuthPanelOpen(false)
                        : openMode('register')
                    }
                    className="rounded-lg border border-[#1e1619]/18 px-2.5 py-1.5 text-[12px] font-semibold hover:bg-[#faf8f6] cursor-pointer"
                  >
                    Register
                  </button>
                </div>
              </div>

              {authPanelOpen && (
                <form
                  onSubmit={handleAuthSubmit}
                  className="mt-3.5 space-y-3 rounded-2xl border border-[#1e1619]/10 bg-[#faf8f6] p-4"
                  noValidate
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13.5px] font-bold">
                      {authMode === 'login'
                        ? 'Sign in'
                        : authMode === 'register'
                          ? 'Create account'
                          : authMode === 'forgot'
                            ? 'Reset password'
                            : 'Set new password'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setAuthPanelOpen(false)}
                      className="text-[12px] font-medium text-[#1e1619]/55 hover:text-[#1e1619] cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>

                  {authMode === 'register' && (
                    <div>
                      <label htmlFor="auth-fullname" className="block text-[12px] font-semibold">
                        Full Name
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="mt-1 w-full rounded-xl border border-[#1e1619]/18 bg-white px-3 py-2 text-[13px] focus:border-[#a83a5a] focus:outline-none"
                      />
                      {fieldErrors.fullName && (
                        <p className="mt-1 text-[11.5px] text-[#b91c1c]">
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>
                  )}

                  {(authMode === 'login' || authMode === 'register' || authMode === 'forgot') && (
                    <div>
                      <label htmlFor="auth-email" className="block text-[12px] font-semibold">
                        Email
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1 w-full rounded-xl border border-[#1e1619]/18 bg-white px-3 py-2 text-[13px] focus:border-[#a83a5a] focus:outline-none"
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11.5px] text-[#b91c1c]">{fieldErrors.email}</p>
                      )}
                    </div>
                  )}

                  {authMode === 'reset' && (
                    <div>
                      <label htmlFor="auth-reset-token" className="block text-[12px] font-semibold">
                        Reset Token
                      </label>
                      <input
                        id="auth-reset-token"
                        type="text"
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        placeholder="Paste token from instructions"
                        className="mt-1 w-full rounded-xl border border-[#1e1619]/18 bg-white px-3 py-2 text-[13px] font-mono-tech focus:border-[#a83a5a] focus:outline-none"
                      />
                      {fieldErrors.token && (
                        <p className="mt-1 text-[11.5px] text-[#b91c1c]">{fieldErrors.token}</p>
                      )}
                    </div>
                  )}

                  {(authMode === 'login' || authMode === 'register' || authMode === 'reset') && (
                    <div>
                      <label htmlFor="auth-password" className="block text-[12px] font-semibold">
                        Password
                      </label>
                      <input
                        id="auth-password"
                        type="password"
                        autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 chars with letters & numbers"
                        className="mt-1 w-full rounded-xl border border-[#1e1619]/18 bg-white px-3 py-2 text-[13px] focus:border-[#a83a5a] focus:outline-none"
                      />
                      {fieldErrors.password && (
                        <p className="mt-1 text-[11.5px] text-[#b91c1c]">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>
                  )}

                  {authError && (
                    <p className="text-[12px] font-medium text-[#b91c1c]" role="alert">
                      {authError}
                    </p>
                  )}

                  {authNotice && (
                    <p
                      className="rounded-lg border border-[#2c6b48]/25 bg-[#2c6b48]/10 px-3 py-2 text-[12px] font-medium text-[#1e1619]"
                      role="status"
                    >
                      {authNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full rounded-xl bg-[#1e1619] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#3a282f] disabled:opacity-60 cursor-pointer"
                  >
                    {authBusy
                      ? 'Please wait…'
                      : authMode === 'login'
                        ? 'Sign in'
                        : authMode === 'register'
                          ? 'Create account'
                          : authMode === 'forgot'
                            ? 'Send reset instructions'
                            : 'Update password'}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px] text-[#1e1619]/65">
                    {authMode !== 'login' ? (
                      <button
                        type="button"
                        onClick={() => openMode('login')}
                        className="font-semibold text-[#a83a5a] hover:underline cursor-pointer"
                      >
                        Back to Sign in
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openMode('forgot')}
                        className="font-semibold text-[#a83a5a] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}

                    {authMode === 'forgot' ? (
                      <button
                        type="button"
                        onClick={() => openMode('reset')}
                        className="font-semibold hover:underline cursor-pointer"
                      >
                        Enter reset token
                      </button>
                    ) : authMode !== 'register' ? (
                      <button
                        type="button"
                        onClick={() => openMode('register')}
                        className="font-semibold hover:underline cursor-pointer"
                      >
                        Create account
                      </button>
                    ) : null}
                  </div>
                </form>
              )}
            </div>
          )}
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
