import { useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Check,
  ExternalLink,
  ImagePlus,
  Plus,
  Scale,
  Search,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
} from '../data/catalog.ts';
import {
  runNutritionDecision,
  runSemanticSearch,
  type NutritionDecisionResult,
} from '../utils/api.ts';
import {
  decisionChoiceToCategory,
  fileToBase64,
  keywordSearchProducts,
} from '../utils/mediaHelpers.ts';
import { formatINR } from '../utils/storeLogic.ts';
import { ProductArtwork } from './ProductArtwork.tsx';

interface ProductCatalogProps {
  products: Product[];
  activeCategory: ProductCategory;
  loading: boolean;
  onSelectCategory: (cat: ProductCategory) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCatalog({
  products,
  activeCategory,
  loading,
  onSelectCategory,
  onAddToCart,
}: ProductCatalogProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaFile, setMediaFile] = useState<{
    name: string;
    kind: 'image' | 'audio';
    base64: string;
    mimeType: string;
  } | null>(null);
  const [semanticScores, setSemanticScores] = useState<Record<string, number> | null>(
    null,
  );
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);

  const [goalInput, setGoalInput] = useState(
    'Post-workout breakfast bowl with high protein and roasted seeds',
  );
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionResult, setDecisionResult] = useState<NutritionDecisionResult | null>(
    null,
  );
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const handleAdd = (product: Product) => {
    onAddToCart(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1100);
  };

  const handleAttachMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'audio',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const base64 = await fileToBase64(file);
    setMediaFile({
      name: file.name,
      kind,
      base64,
      mimeType: file.type || (kind === 'image' ? 'image/jpeg' : 'audio/mpeg'),
    });
    setSemanticError(null);
  };

  const handleSemanticMatch = async () => {
    if (!searchQuery.trim() && !mediaFile) {
      setSemanticError('Enter a search phrase or attach an image/audio reference first.');
      return;
    }
    setSemanticLoading(true);
    setSemanticError(null);
    const res = await runSemanticSearch({
      text: searchQuery.trim() || undefined,
      imageBase64: mediaFile?.kind === 'image' ? mediaFile.base64 : undefined,
      imageMimeType: mediaFile?.kind === 'image' ? mediaFile.mimeType : undefined,
      audioBase64: mediaFile?.kind === 'audio' ? mediaFile.base64 : undefined,
      audioMimeType: mediaFile?.kind === 'audio' ? mediaFile.mimeType : undefined,
    });
    setSemanticLoading(false);
    if (res.error) {
      setSemanticError(res.error);
      return;
    }
    const map: Record<string, number> = {};
    (res.results ?? []).forEach((item) => {
      map[item.product.id] = item.score;
    });
    setSemanticScores(map);
  };

  const handleEvaluateGoal = async () => {
    if (goalInput.trim().length < 3) {
      setDecisionError('Enter a nutrition goal or recipe description.');
      return;
    }
    setDecisionLoading(true);
    setDecisionError(null);
    const res = await runNutritionDecision(goalInput.trim());
    setDecisionLoading(false);
    if (res.error) {
      setDecisionError(res.error);
      return;
    }
    setDecisionResult(res.result ?? null);
  };

  const displayedProducts = useMemo(() => {
    if (semanticScores) {
      return [...products].sort(
        (a, b) => (semanticScores[b.id] ?? 0) - (semanticScores[a.id] ?? 0),
      );
    }
    if (searchQuery.trim().length > 0) {
      return keywordSearchProducts(products, searchQuery).map((m) => m.product);
    }
    return products;
  }, [products, searchQuery, semanticScores]);

  const recommendedCat = decisionResult?.recommendedCategory?.choice
    ? decisionChoiceToCategory(decisionResult.recommendedCategory.choice)
    : null;

  return (
    <section
      id="protein-shop"
      data-testid="protein-catalog"
      aria-label="True Elements Protein Products Catalog"
      className="bg-[var(--te-paper)] text-[var(--te-ink)] transition-colors duration-300"
    >
      {/* Slim Free Shipping Announcement Strip */}
      <div className="border-y border-[var(--te-border)] bg-[var(--te-strip-bg)] px-5 py-2.5 text-center text-[var(--te-strip-text)]">
        <p className="inline-flex items-center gap-2 text-[12.5px] font-medium tracking-[0.02em]">
          <Truck className="h-3.5 w-3.5 shrink-0 opacity-85" />
          Free shipping on all orders over ₹399
        </p>
      </div>

      <div className="mx-auto max-w-[1280px] px-5 py-16 md:px-10 md:py-24">
        {/* Section Heading + Category Filter Bar */}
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
              Shop real INR pricing directly in your bag or head straight to the official True Elements store.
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

        {/* Search, Multimodal Semantic Match & Nutrition Decision Bar */}
        <div className="mt-6 rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-4 shadow-xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--te-muted-ink)]" />
              <input
                type="search"
                data-testid="catalog-search-input"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (semanticScores) setSemanticScores(null);
                  setSemanticError(null);
                }}
                placeholder="Search oats, pumpkin seeds, high protein, dark chocolate..."
                aria-label="Search protein products"
                className="h-10 w-full rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] pl-10 pr-4 text-[13.5px] text-[var(--te-ink)] placeholder:text-[var(--te-muted-ink)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleAttachMedia(e, 'image')}
              />
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => void handleAttachMedia(e, 'audio')}
              />

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--te-border)] bg-[var(--te-surface)] px-3 text-[12.5px] font-semibold text-[var(--te-ink)] hover:bg-[var(--te-paper)] whitespace-nowrap cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5 text-[var(--te-berry)]" />
                Match Image
              </button>

              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--te-border)] bg-[var(--te-surface)] px-3 text-[12.5px] font-semibold text-[var(--te-ink)] hover:bg-[var(--te-paper)] whitespace-nowrap cursor-pointer"
              >
                <AudioLines className="h-3.5 w-3.5 text-[var(--te-berry)]" />
                Match Audio
              </button>

              <button
                type="button"
                data-testid="semantic-match-btn"
                disabled={semanticLoading}
                onClick={() => void handleSemanticMatch()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--te-berry)] px-3.5 text-[12.5px] font-semibold text-[var(--te-accent-contrast)] transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {semanticLoading ? 'Matching…' : 'Smart Match'}
              </button>

              <button
                type="button"
                data-testid="toggle-decision-btn"
                aria-expanded={decisionOpen}
                onClick={() => setDecisionOpen((v) => !v)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  decisionOpen
                    ? 'border-[var(--te-ink)] bg-[var(--te-ink)] text-[var(--te-paper)]'
                    : 'border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-ink)] hover:bg-[var(--te-paper)]'
                }`}
              >
                <Scale className="h-3.5 w-3.5" />
                Sort, Score &amp; Decide
              </button>
            </div>
          </div>

          {mediaFile && (
            <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#a83a5a]/25 bg-[#fdf5f7] px-3 py-1.5 text-[12px]">
              <span className="truncate font-medium text-[#1e1619]">
                Attached {mediaFile.kind}: {mediaFile.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMediaFile(null);
                  setSemanticScores(null);
                }}
                aria-label="Clear attached search media"
                className="ml-2 text-[#1e1619]/60 hover:text-[#1e1619] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {semanticError && (
            <p
              role="status"
              data-testid="semantic-error"
              className="mt-2.5 rounded-lg border border-[#a83a5a]/30 bg-[#fdf5f7] px-3 py-2 text-[12.5px] text-[#7a213b]"
            >
              {semanticError}
            </p>
          )}

          {semanticScores && (
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#faf8f6] px-3 py-1.5 text-[12px] text-[#1e1619]/75">
              <span>Ranked by multimodal semantic similarity (`gemini-embedding-2`).</span>
              <button
                type="button"
                onClick={() => setSemanticScores(null)}
                className="font-semibold text-[#a83a5a] hover:underline cursor-pointer"
              >
                Reset Ranking
              </button>
            </div>
          )}

          {decisionOpen && (
            <div
              data-testid="decision-panel"
              className="mt-4 border-t border-[var(--te-border)] pt-4"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  data-testid="decision-goal-input"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="Describe your meal goal (e.g., savory high protein lunch or crunchy berry bowl)"
                  aria-label="Nutrition goal to score"
                  className="h-10 flex-1 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-3.5 text-[13.5px] text-[var(--te-ink)]"
                />
                <button
                  type="button"
                  data-testid="decision-evaluate-btn"
                  disabled={decisionLoading}
                  onClick={() => void handleEvaluateGoal()}
                  className="h-10 rounded-xl bg-[var(--te-ink)] px-4 text-[13px] font-semibold text-[var(--te-paper)] hover:opacity-90 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {decisionLoading ? 'Scoring…' : 'Score Goal'}
                </button>
              </div>

              {decisionError && (
                <p
                  role="status"
                  data-testid="decision-error"
                  className="mt-2.5 rounded-lg border border-[var(--te-berry)]/30 bg-[var(--te-paper)] px-3 py-2 text-[12.5px] text-[var(--te-berry)]"
                >
                  {decisionError}
                </p>
              )}

              {decisionResult && (
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {decisionResult.isHighProteinFit && (
                    <div className="rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-3">
                      <p className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]">
                        Protein Focus Fit
                      </p>
                      <p className="mt-1 text-[20px] font-bold text-[var(--te-ink)]">
                        {Math.round(decisionResult.isHighProteinFit.probability * 100)}%
                      </p>
                      <p className="font-mono-tech text-[11.5px] text-[var(--te-muted-ink)]">
                        Confidence {Math.round(decisionResult.isHighProteinFit.confidence * 100)}%
                      </p>
                    </div>
                  )}

                  {decisionResult.recommendedCategory && (
                    <div className="rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-3">
                      <p className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]">
                        Best Category Match
                      </p>
                      <p className="mt-1 text-[16px] font-bold text-[var(--te-ink)]">
                        {recommendedCat ?? decisionResult.recommendedCategory.choice}
                      </p>
                      {recommendedCat && (
                        <button
                          type="button"
                          onClick={() => onSelectCategory(recommendedCat)}
                          className="mt-1 text-[12px] font-semibold text-[var(--te-berry)] hover:underline cursor-pointer"
                        >
                          Filter to {recommendedCat}
                        </button>
                      )}
                    </div>
                  )}

                  {decisionResult.proteinDensityScore && (
                    <div className="rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-3">
                      <p className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]">
                        Protein Density Rubric
                      </p>
                      <p className="mt-1 text-[20px] font-bold text-[var(--te-ink)]">
                        {decisionResult.proteinDensityScore.score.toFixed(1)} / 3.0
                      </p>
                      {decisionResult.proteinDensityScore.topLabel && (
                        <p className="text-[12px] text-[var(--te-muted-ink)]">
                          {decisionResult.proteinDensityScore.topLabel}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Product Count Readout */}
        <div className="mt-6 flex items-center justify-between text-[13px] text-[var(--te-muted-ink)]">
          <span className="font-mono-tech">
            Showing {displayedProducts.length}{' '}
            {displayedProducts.length === 1 ? 'product' : 'products'}
            {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
          </span>
          <a
            href="https://true-elements.com/collections/high-in-protein"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--te-berry)] hover:underline underline-offset-4 whitespace-nowrap"
          >
            View Official High Protein Range
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Uniform 3-col Desktop / 2-col Tablet / 1-col Mobile Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[420px] animate-pulse rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)]"
              />
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-10 text-center">
            <p className="text-[16px] font-semibold text-[var(--te-ink)]">
              No products matched "{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSemanticScores(null);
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
              const semanticPct =
                semanticScores && typeof semanticScores[product.id] === 'number'
                  ? Math.max(0, Math.round(semanticScores[product.id] * 100))
                  : null;
              return (
                <article
                  key={product.id}
                  data-testid="product-card"
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(30,22,25,0.12)]"
                >
                  {/* Visual Frame (65-70% visual lead) */}
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-[var(--te-border)]">
                    <ProductArtwork product={product} />
                  </div>

                  {/* Card Details — Zero-pill clean typographic metadata */}
                  <div className="flex flex-1 flex-col p-5">
                    <p className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[var(--te-muted-ink)]">
                      {product.category}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {product.packSize}
                      {semanticPct !== null && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[var(--te-berry)]">{semanticPct}% match</span>
                        </>
                      )}
                    </p>

                    <h3 className="mt-1.5 text-[17px] font-bold leading-snug text-[var(--te-ink)]">
                      {product.name}
                    </h3>

                    <p className="mt-1 text-[13px] font-semibold text-[var(--te-berry)]">
                      {product.proteinHighlight}
                    </p>

                    <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-[var(--te-muted-ink)]">
                      {product.description}
                    </p>

                    <div className="mt-auto pt-5">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-tech text-[20px] font-medium text-[var(--te-ink)]">
                          {formatINR(product.price)}
                        </span>
                        {product.mrp && product.mrp > product.price && (
                          <span className="font-mono-tech text-[13px] text-[var(--te-muted-ink)] line-through">
                            MRP {formatINR(product.mrp)}
                          </span>
                        )}
                      </div>

                      <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          aria-label={`Add ${product.name} to cart`}
                          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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

                        <a
                          href={product.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buy ${product.name} on True Elements official store`}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--te-border)] bg-[var(--te-surface)] px-3.5 text-[12.5px] font-semibold text-[var(--te-ink)] transition-colors hover:bg-[var(--te-paper)] whitespace-nowrap"
                        >
                          Buy on True Elements
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                    </div>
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
