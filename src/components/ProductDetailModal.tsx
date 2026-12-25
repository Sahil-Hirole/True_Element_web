import { useEffect, useState } from 'react';
import { ExternalLink, Pause, Play, Plus, X } from 'lucide-react';
import type { Product } from '../data/catalog.ts';
import type { MediaManifest } from '../utils/mediaStatus.ts';
import { formatINR } from '../utils/storeLogic.ts';
import {
  buildProductPlaceholderSvg,
  resolveProductImageSrc,
} from '../utils/productFallback.ts';

interface ProductDetailModalProps {
  product: Product | null;
  manifest: MediaManifest;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  manifest,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [frontError, setFrontError] = useState(false);
  const [backError, setBackError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);

  useEffect(() => {
    setFrontError(false);
    setBackError(false);
    setVideoError(false);
    setVideoPaused(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, product]);

  if (!product) return null;

  const frontSrc = resolveProductImageSrc(product, manifest.photos.has(product.id));
  const hasFront = Boolean(frontSrc);
  const hasBack = manifest.backPhotos.has(product.id) && !backError;
  const hasVideo = manifest.videos.has(product.id) && !videoError;
  const hasPrice = typeof product.price === 'number';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      data-testid="product-detail-modal"
      className="fixed inset-0 z-[75] flex items-center justify-center p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close product details backdrop"
        className="absolute inset-0 bg-[#1e1619]/60 backdrop-blur-xs"
      />

      <div className="relative z-10 max-h-[90svh] w-full max-w-[780px] overflow-y-auto rounded-3xl border border-[#1e1619]/15 bg-[#faf8f6] p-6 text-[#1e1619] shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#1e1619]/10 pb-4">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#a83a5a]">
              Best for: {product.bestFor} · {product.packSize}
              {product.proteinPer100g ? ` · ${product.proteinPer100g}` : ''}
            </p>
            <h2
              id="product-detail-title"
              className="mt-1 text-[24px] font-bold leading-tight text-[#1e1619] md:text-[28px]"
            >
              {product.name}
            </h2>
            <p className="mt-1 text-[14.5px] text-[#1e1619]/75">
              {product.oneLiner}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#1e1619]/15 bg-white text-[#1e1619] hover:bg-[#1e1619]/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Uploaded Front, Back & Video Media (rendered ONLY when real files exist) */}
        {(hasFront || hasBack || hasVideo) && (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {hasFront && frontSrc && (
              <div className="overflow-hidden rounded-2xl border border-[#1e1619]/10 bg-[#faf7f4]">
                <p className="font-mono-tech border-b border-[#1e1619]/10 bg-white px-3 py-1.5 text-[10.5px] uppercase tracking-[0.08em] text-[#1e1619]/65">
                  Front of Pack
                </p>
                <img
                  src={
                    frontError
                      ? buildProductPlaceholderSvg(product.shortName, product.packSize, product.accentHex)
                      : frontSrc
                  }
                  alt={`${product.name} front pack`}
                  onError={() => {
                    if (!frontError) setFrontError(true);
                  }}
                  className="aspect-square w-full object-contain p-4"
                />
              </div>
            )}

            {hasBack && (
              <div className="overflow-hidden rounded-2xl border border-[#1e1619]/10 bg-white">
                <p className="font-mono-tech border-b border-[#1e1619]/10 px-3 py-1.5 text-[10.5px] uppercase tracking-[0.08em] text-[#1e1619]/65">
                  Back &amp; Nutrition Label
                </p>
                <img
                  src={`/products/${product.id}-back.jpg`}
                  alt={`${product.name} back nutrition label`}
                  onError={() => setBackError(true)}
                  className="aspect-square w-full object-contain p-2"
                />
              </div>
            )}

            {hasVideo && (
              <div className={`relative overflow-hidden rounded-2xl border border-[#1e1619]/10 bg-[#edd3d7] ${hasFront && hasBack ? 'sm:col-span-2' : ''}`}>
                <video
                  src={`/videos/${product.id}.mp4`}
                  poster={hasFront && !frontError ? frontSrc : undefined}
                  muted
                  loop
                  playsInline
                  autoPlay={!videoPaused}
                  onError={() => setVideoError(true)}
                  ref={(el) => {
                    if (!el) return;
                    if (videoPaused) el.pause();
                    else {
                      const p = el.play();
                      if (p && typeof p.catch === 'function') p.catch(() => {});
                    }
                  }}
                  className="aspect-video w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setVideoPaused((v) => !v)}
                  aria-label={videoPaused ? 'Play jar video' : 'Pause jar video'}
                  className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1619]/80 text-white cursor-pointer"
                >
                  {videoPaused ? (
                    <Play className="h-4 w-4 ml-0.5" />
                  ) : (
                    <Pause className="h-4 w-4" />
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Factual Pack Details */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#1e1619]/10 bg-white p-4">
            <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#a83a5a]">
              What is inside
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#1e1619]/85">
              {product.whatsInside ??
                'Full ingredient list appears once the back pack photo is uploaded.'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#1e1619]/10 bg-white p-4">
            <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#a83a5a]">
              How to eat it
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#1e1619]/85">
              {product.howToEat ?? 'Enjoy with milk, yogurt, or oats.'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#1e1619]/10 bg-white p-4">
            <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#a83a5a]">
              Allergens from pack
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#1e1619]/85">
              {product.allergens ??
                'Upload back pack photo to confirm the full allergen declaration.'}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1e1619]/10 pt-5">
          <div>
            {hasPrice ? (
              <div className="flex items-baseline gap-2">
                <span className="font-mono-tech text-[22px] font-semibold text-[#1e1619]">
                  {formatINR(product.price!)}
                </span>
                <span className="text-[12.5px] text-[#1e1619]/65">
                  · {product.packSize}
                </span>
              </div>
            ) : (
              <p className="text-[13px] font-medium text-[#1e1619]/75">
                Price not confirmed yet — check live MRP on True Elements.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasPrice && (
              <button
                type="button"
                onClick={() => onAddToCart(product)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1e1619] px-5 text-[13.5px] font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add to Cart
              </button>
            )}
            <a
              href={product.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#1e1619]/20 bg-white px-5 text-[13px] font-semibold text-[#1e1619] hover:bg-[#1e1619]/5"
            >
              {hasPrice ? 'Official True Elements Page' : 'See price on True Elements'}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
