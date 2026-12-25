import { useEffect, useState } from 'react';
import type { Product } from '../data/catalog.ts';
import {
  buildProductPlaceholderSvg,
  resolveProductImageSrc,
} from '../utils/productFallback.ts';

interface ProductArtworkProps {
  product: Product;
  hasPhoto: boolean;
  showPendingNotice?: boolean;
  className?: string;
}

export function ProductArtwork({
  product,
  hasPhoto,
  showPendingNotice = false,
  className = '',
}: ProductArtworkProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [product.id, product.imageUrl, hasPhoto]);

  const resolvedSrc = resolveProductImageSrc(product, hasPhoto);
  if (resolvedSrc) {
    const activeSrc = imgError
      ? buildProductPlaceholderSvg(product.shortName, product.packSize, product.accentHex)
      : resolvedSrc;

    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#faf7f4] ${className}`}>
        <img
          src={activeSrc}
          alt={product.name}
          loading="lazy"
          onError={() => {
            if (!imgError) setImgError(true);
          }}
          className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (!showPendingNotice) {
    return null;
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-[#f6f1ee] px-5 text-center ${className}`}
    >
      <p className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#a83a5a]">
        Photo Pending Upload
      </p>
      <p className="mt-1.5 text-[12.5px] font-medium text-[#1e1619]/75">
        {product.shortName}
      </p>
      <p className="font-mono-tech mt-1 text-[11px] text-[#1e1619]/55">
        public/images/products/{product.id}.jpg
      </p>
    </div>
  );
}
