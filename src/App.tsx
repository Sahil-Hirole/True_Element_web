import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import {
  PRODUCTS,
  type HeroSlide,
  type Product,
  type ProductCategory,
} from './data/catalog.ts';
import {
  calculateCartCount,
  removeCartItem,
  updateCartQuantity,
  upsertCartItem,
  type CartItem,
  type OrderRecord,
  type SavedRecipe,
} from './utils/storeLogic.ts';
import {
  STORE_THEMES,
  sanitizeStoreThemeId,
  type StoreThemeId,
} from './utils/themeConfig.ts';
import {
  fetchCart,
  fetchCurrentUser,
  fetchOrders,
  fetchProducts,
  fetchRecipes,
  isExternalBackendConfigured,
  syncCart,
  type PublicUser,
} from './services/api.ts';
import { useMediaManifest } from './utils/mediaStatus.ts';
import { HeroSlider } from './components/HeroSlider.tsx';
import { ShakeBuilder } from './components/ShakeBuilder.tsx';
import { SeeItInTheBowl } from './components/SeeItInTheBowl.tsx';
import { ProductCatalog } from './components/ProductCatalog.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { Intro, Reveal, Ticker, Doorways, Stack, Finale } from './components/Motion.tsx';
import { Showcase } from './components/Showcase.tsx';
import { CustomerReviews } from './components/CustomerReviews.tsx';
import { FitnessFuel } from './components/FitnessFuel.tsx';
import type { HeroMotionSettings } from './components/MotionPrinciplesLab.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { AccountDrawer } from './components/AccountDrawer.tsx';
import { CustomCursor } from './components/CustomCursor.tsx';
import BottomImageTrail from './components/BottomImageTrail.tsx';
import { Footer } from './components/Footer.tsx';

const THEME_STORAGE_KEY = 'te_theme_v1';

export default function App() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [catalogLoading, setCatalogLoading] = useState(false);

  const [activeTheme, setActiveTheme] = useState<StoreThemeId>(() => {
    try {
      return sanitizeStoreThemeId(window.localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return 'ruby-berry';
    }
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [authUser, setAuthUser] = useState<PublicUser | null>(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [hoverJarColor, setHoverJarColor] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const manifest = useMediaManifest();
  const [heroMotion] = useState<HeroMotionSettings>({
    enhancedPrinciples: true,
    exaggeration: 1.0,
    timingScale: 1.0,
  });

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const handleSelectTheme = useCallback(
    (nextTheme: StoreThemeId) => {
      setActiveTheme(nextTheme);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Ignore storage errors
      }
      showToast(`Applied ${STORE_THEMES[nextTheme].label} theme.`);
    },
    [showToast],
  );

  // Hydrate auth (when cookie session exists on external backend), cart, orders, and saved recipes
  useEffect(() => {
    let mounted = true;
    if (isExternalBackendConfigured()) {
      fetchCurrentUser().then((user) => {
        if (mounted && user) setAuthUser(user);
      });
    }
    fetchCart().then((items) => {
      if (mounted) setCart(items);
    });
    fetchOrders().then((list) => {
      if (mounted) setOrders(list);
    });
    fetchRecipes().then((list) => {
      if (mounted) setRecipes(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectCategory = useCallback(async (category: ProductCategory) => {
    setActiveCategory(category);
    setCatalogLoading(true);
    const loaded = await fetchProducts(category);
    setProducts(loaded);
    setCatalogLoading(false);
  }, []);

  const commitCart = useCallback((next: CartItem[]) => {
    setCart(next);
    void syncCart(next);
  }, []);

  const handleAddProduct = useCallback(
    (product: Product, quantity = 1) => {
      if (typeof product.price !== 'number') {
        showToast('Check live pricing on True Elements official store.');
        return;
      }
      const unitPrice = product.price;
      setCart((prev) => {
        const next = upsertCartItem(prev, {
          id: product.id,
          productId: product.id,
          name: product.name,
          subtitle: `${product.packSize}${product.proteinPer100g ? ` · ${product.proteinPer100g}` : ''}`,
          unitPrice,
          quantity,
          imageUrl:
            product.imageUrl ??
            (manifest.photos.has(product.id) ? `/products/${product.id}.jpg` : undefined),
          accentHex: product.accentHex,
          kind: 'product',
          officialUrl: product.officialUrl,
        });
        void syncCart(next);
        return next;
      });
      showToast(`Added ${product.shortName} to your bag.`);
    },
    [manifest.photos, showToast],
  );

  const handleHeroBuyNow = useCallback(
    (slide: HeroSlide, quantity: number) => {
      const product = PRODUCTS.find((p) => p.id === slide.productId);
      if (product) {
        handleAddProduct(product, quantity);
      }
      setCartOpen(true);
    },
    [handleAddProduct],
  );

  const handleAddBundle = useCallback(
    (bundleProducts: Product[]) => {
      const priced = bundleProducts.filter(
        (p): p is Product & { price: number } => typeof p.price === 'number',
      );
      if (priced.length === 0) return;
      setCart((prev) => {
        let next = prev;
        priced.forEach((product) => {
          next = upsertCartItem(next, {
            id: product.id,
            productId: product.id,
            name: product.name,
            subtitle: `${product.packSize}${product.proteinPer100g ? ` · ${product.proteinPer100g}` : ''}`,
            unitPrice: product.price,
            quantity: 1,
            imageUrl:
              product.imageUrl ??
              (manifest.photos.has(product.id) ? `/products/${product.id}.jpg` : undefined),
            accentHex: product.accentHex,
            kind: 'product',
            officialUrl: product.officialUrl,
          });
        });
        void syncCart(next);
        return next;
      });
      setCartOpen(true);
      showToast('Added recipe ingredients bundle to your bag.');
    },
    [manifest.photos, showToast],
  );

  const handleAddCustomParfait = useCallback(
    (layers: string[], totalPrice: number) => {
      const id = `parfait-${layers.length}-${totalPrice}`;
      setCart((prev) => {
        const next = upsertCartItem(prev, {
          id,
          name: 'True Elements Custom Protein Parfait',
          subtitle: `${layers.length} layers`,
          unitPrice: totalPrice,
          quantity: 1,
          accentHex: '#a83a5a',
          kind: 'custom-shake',
          customLayers: layers,
        });
        void syncCart(next);
        return next;
      });
      setCartOpen(true);
      showToast('Added custom parfait to your bag.');
    },
    [showToast],
  );

  const handleUpdateQty = useCallback((id: string, delta: number) => {
    setCart((prev) => {
      const next = updateCartQuantity(prev, id, delta);
      void syncCart(next);
      return next;
    });
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCart((prev) => {
      const next = removeCartItem(prev, id);
      void syncCart(next);
      return next;
    });
  }, []);

  const handleOpenCheckout = useCallback(() => {
    setCartOpen(false);
    setCheckoutOpen(true);
  }, []);

  const handleOrderComplete = useCallback(
    (order: OrderRecord) => {
      commitCart([]);
      setOrders((prev) => [order, ...prev]);
      fetchRecipes().then(setRecipes).catch(() => {});
      showToast(`Order ${order.orderNumber} confirmed.`);
    },
    [commitCart, showToast],
  );

  const handleBuilderOrderCreated = useCallback(
    (orderNumber: string) => {
      fetchOrders().then(setOrders).catch(() => {});
      fetchRecipes().then(setRecipes).catch(() => {});
      showToast(`Order ${orderNumber} is now serving.`);
    },
    [showToast],
  );

  const handleAddRecipeToCart = useCallback(
    (recipe: SavedRecipe) => {
      handleAddCustomParfait(recipe.layers, recipe.totalPrice);
      setAccountOpen(false);
    },
    [handleAddCustomParfait],
  );

  const handleAuthSuccess = useCallback(
    (user: PublicUser) => {
      setAuthUser(user);
      fetchCart().then(setCart).catch(() => {});
      fetchOrders().then(setOrders).catch(() => {});
      fetchRecipes().then(setRecipes).catch(() => {});
      showToast(`Signed in as ${user.fullName}.`);
    },
    [showToast],
  );

  const handleLogout = useCallback(() => {
    setAuthUser(null);
    fetchCart().then(setCart).catch(() => {});
    fetchOrders().then(setOrders).catch(() => {});
    fetchRecipes().then(setRecipes).catch(() => {});
    showToast('Signed out.');
  }, [showToast]);

  const cartCount = calculateCartCount(cart);
  const theme = STORE_THEMES[activeTheme];
  const themeVars = {
    '--te-paper': theme.paperHex,
    '--te-surface': theme.surfaceHex,
    '--te-alt-section': theme.altSectionHex,
    '--te-ink': theme.inkHex,
    '--te-muted-ink': theme.mutedInkHex,
    '--te-berry': theme.accentHex,
    '--te-accent-contrast': theme.accentContrastHex,
    '--te-strip-bg': theme.stripBgHex,
    '--te-strip-text': theme.stripTextHex,
    '--te-border': theme.borderHex,
    backgroundColor: theme.paperHex,
    color: theme.inkHex,
  } as CSSProperties;

  return (
    <div
      data-theme={activeTheme}
      style={themeVars}
      className="min-h-screen transition-colors duration-300"
    >
      <CustomCursor activeColor={hoverJarColor} />

      <Intro />

      <main>
        <HeroSlider
          cartCount={cartCount}
          activeTheme={activeTheme}
          heroMotion={heroMotion}
          onSelectTheme={handleSelectTheme}
          onOpenCart={() => setCartOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onBuyNow={handleHeroBuyNow}
        />

        <Ticker />
        <Doorways />

        <Reveal>
          <FitnessFuel
            manifest={manifest}
            onAdd={(p) => handleAddProduct(p, 1)}
            onSelectProduct={setSelectedProduct}
          />
        </Reveal>

        <Stack />

        <Showcase />

        <CustomerReviews />

        <ShakeBuilder
          onAddBundle={handleAddBundle}
          onAddCustomParfait={handleAddCustomParfait}
          onOrderCreated={handleBuilderOrderCreated}
          onHoverJarColor={setHoverJarColor}
        />

        <SeeItInTheBowl
          products={PRODUCTS}
          manifest={manifest}
          onSelectProduct={setSelectedProduct}
          onAddToCart={(p) => handleAddProduct(p, 1)}
        />

        <ProductCatalog
          products={products}
          manifest={manifest}
          activeCategory={activeCategory}
          loading={catalogLoading}
          onSelectCategory={handleSelectCategory}
          onSelectProduct={setSelectedProduct}
          onAddToCart={(product) => handleAddProduct(product, 1)}
        />

        <Finale />

        <BottomImageTrail />
      </main>

      <Footer />

      <ProductDetailModal
        product={selectedProduct}
        manifest={manifest}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p) => handleAddProduct(p, 1)}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleOpenCheckout}
        onAddUpsell={(p) => handleAddProduct(p, 1)}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={handleOrderComplete}
      />

      <AccountDrawer
        open={accountOpen}
        authUser={authUser}
        orders={orders}
        recipes={recipes}
        onClose={() => setAccountOpen(false)}
        onAddRecipeToCart={handleAddRecipeToCart}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#1e1619] px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
