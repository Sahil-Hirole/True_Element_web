import { useMemo, useState } from 'react';
import { Check, ExternalLink, Plus, Search, Truck } from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  type BestForTag,
  type Product,
  type ProductCategory,
} from '../data/catalog.ts';
import { keywordSearchProducts } from '../utils/mediaHelpers.ts';
import type { MediaManifest } from '../utils/mediaStatus.ts';
import { formatINR } from '../utils/storeLogic.ts';
import { ProductArtwork } from './ProductArtwork.tsx';

interface ProductCatalogProps {
  products: Product[];
  manifest: MediaManifest;
  activeCategory: ProductCategory;
  loading: boolean;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

const BEST_FOR_OPTIONS: Array<'All' | BestForTag> = [
  'All',
  'Breakfast',
  'Gym',
  'Topping',
];

export function ProductCatalog({
  products,
  manifest,
  activeCategory,
  loading,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
}: ProductCatalogProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bestForFilter, setBestForFilter] = useState<'All' | BestForTag>('All');

  const handleAdd = (product: Product) => {
    if (typeof product.price !== 'number') return;
    onAddToCart(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1100);
  };

  const displayedProducts = useMemo(() => {
    const searched =
      searchQuery.trim().length > 0
        ? keywordSearchProducts(products, searchQuery).map((m) => m.product)
        : products;
    if (bestForFilter === 'All') return searched;
    return searched.filter((p) => p.bestFor === bestForFilter);
  }, [bestForFilter, products, searchQuery]);

  return (
    <section
      id="protein-shop"
      data-testid="protein-catalog"
      aria-label="True Elements Protein Products Catalog"
      className="bg-[var(--te-paper)] text-[var(--te-ink)] transition-colors duration-300"
    >
      <div className="border-y border-[var(--te-border)] bg-[var(--te-strip-bg)] px-5 py-2.5 text-center text-[var(--te-strip-text)]">
        <p className="inline-flex items-center gap-2 text-[12.5px] font-medium tracking-[0.02em]">
          <Truck className="h-3.5 w-3.5 shrink-0 opacity-85" />
          Free shipping on all orders over ₹399
        </p>
      </div>

      <div className="mx-auto max-w-[1280px] px-5 py-16 md:px-10 md:py-24">
        <div className="flex flex-col gap-6 border-b border-[var(--te-border)] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[540px]">
            <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.14em] text-[var(--te-berry)]">
              True Elements Pantry
            </p>
            <h2
              className="mt-2 text-[32px] font-bold leading-[1.08] tracking-[-0.02em] text-[var(--te-ink)] md:text-[42px]"
              style={{ textWrap: 'balance' }}
            >
              Protein Products &amp; Everyday Fuel
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--te-muted-ink)]">
              Tap any product card to view nutrition pack details, ingredients, allergens, and jar videos.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter products by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PRODUCT_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(category)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--te-ink)] text-[var(--te-paper)]'
                      : 'border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Simple Search + Best-For Filter Row */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--te-muted-ink)]" />
            <input
              type="search"
              data-testid="catalog-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search muesli, oats, seeds, dark chocolate..."
              aria-label="Search protein products"
              className="h-10 w-full rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] pl-10 pr-4 text-[13.5px] text-[var(--te-ink)] placeholder:text-[var(--te-muted-ink)]"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by Best for"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="font-mono-tech mr-1 text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]">
              Best for:
            </span>
            {BEST_FOR_OPTIONS.map((tag) => {
              const selected = bestForFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setBestForFilter(tag)}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--te-berry)] text-[var(--te-accent-contrast)]'
                      : 'border border-[var(--te-border)] bg-[var(--te-paper)] text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Count Readout */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--te-muted-ink)]">
          <span className="font-mono-tech">
            Showing {displayedProducts.length}{' '}
            {displayedProducts.length === 1 ? 'product' : 'products'}
            {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
          </span>
          <a
            href="https://true-elements.com/collections/high-protein"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--te-berry)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            View Official High Protein Range
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[380px] animate-pulse rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)]"
              />
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-10 text-center">
            <p className="text-[16px] font-semibold text-[var(--te-ink)]">
              No products matched your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setBestForFilter('All');
              }}
              className="mt-3 rounded-xl bg-[var(--te-ink)] px-4 py-2 text-[13px] font-semibold text-[var(--te-paper)] cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div
            data-testid="product-grid"
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
          >
            {displayedProducts.map((product) => {
              const isAdded = recentlyAddedId === product.id;
              const hasPhoto = Boolean(product.imageUrl) || manifest.photos.has(product.id);
              const hasPrice = typeof product.price === 'number';

              return (
                <article
                  key={product.id}
                  data-testid="product-card"
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(30,22,25,0.12)]"
                >
                  {/* Card Tap Target opening Product Detail Modal */}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    data-testid={`open-product-${product.id}`}
                    className="flex flex-1 flex-col text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--te-berry)]"
                  >
                    {/* 1. Real front photo */}
                    {hasPhoto && (
                      <div className="aspect-[4/3] w-full overflow-hidden border-b border-[var(--te-border)] bg-[#faf7f4]">
                        <ProductArtwork product={product} hasPhoto={hasPhoto} />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-5 pb-3">
                      {/* 2. Product name */}
                      <h3 className="text-[18px] font-bold leading-snug text-[var(--te-ink)]">
                        {product.name}
                      </h3>

                      {/* 3. One line saying what it is */}
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--te-muted-ink)]">
                        {product.oneLiner}
                      </p>

                      {/* 4. Protein per 100g (only if confirmed) */}
                      {product.proteinPer100g && (
                        <p className="mt-2.5 text-[13px] font-semibold text-[var(--te-berry)]">
                          {product.proteinPer100g}
                        </p>
                      )}

                      {/* 5. Pack size */}
                      <p className="font-mono-tech mt-1.5 text-[12px] text-[var(--te-muted-ink)]">
                        Pack size: {product.packSize}
                      </p>

                      {/* 6. Price (only if confirmed) */}
                      {hasPrice && (
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="font-mono-tech text-[20px] font-semibold text-[var(--te-ink)]">
                            {formatINR(product.price!)}
                          </span>
                          {product.mrp && product.mrp > product.price! && (
                            <span className="font-mono-tech text-[13px] text-[var(--te-muted-ink)] line-through">
                              MRP {formatINR(product.mrp)}
                            </span>
                          )}
                        </div>
                      )}

                      {/* 7. "Best for" tag */}
                      <p className="font-mono-tech mt-2 text-[11.5px] uppercase tracking-[0.06em] text-[var(--te-ink)]/75">
                        Best for: {product.bestFor}
                      </p>
                    </div>
                  </button>

                  {/* 8. Add to Cart OR "See price on True Elements" */}
                  <div className="mt-auto px-5 pb-5 pt-2">
                    {hasPrice ? (
                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        aria-label={`Add ${product.name} to cart`}
                        className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isAdded
                            ? 'bg-[#2c6b48] text-white'
                            : 'bg-[var(--te-ink)] text-[var(--te-paper)] hover:opacity-90'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Add to Cart
                          </>
                        )}
                      </button>
                    ) : (
                      <a
                        href={product.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-4 text-[12.5px] font-semibold text-[var(--te-ink)] transition-colors hover:border-[var(--te-ink)] whitespace-nowrap"
                      >
                        See price on True Elements
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
