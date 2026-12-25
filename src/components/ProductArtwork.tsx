import { useEffect, useState } from 'react';
import type { Product } from '../data/catalog.ts';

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
  }, [product.id, hasPhoto]);

  if (hasPhoto && !imgError) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-white ${className}`}>
        <img
          src={`/products/${product.id}.jpg`}
          alt={product.name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-[1.03]"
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
        public/products/{product.id}.jpg
      </p>
    </div>
  );
}
