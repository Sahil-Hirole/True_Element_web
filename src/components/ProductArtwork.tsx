import { useState } from 'react';
import type { Product } from '../data/catalog.ts';

interface ProductArtworkProps {
  product: Product;
}

const ARTWORK_META: Record<
  Exclude<Product['artworkVariant'], 'photo'>,
  { bg: string; pouch: string; label: string; badge: string; seeds: string[] }
> = {
  'watermelon-seeds': {
    bg: 'linear-gradient(145deg, #f7efef 0%, #ede0e2 100%)',
    pouch: '#a63646',
    label: 'WATERMELON',
    badge: '32.9g Protein',
    seeds: ['#f2ebd9', '#e5dac1', '#d8caa9'],
  },
  'savoury-oats': {
    bg: 'linear-gradient(145deg, #f5efe8 0%, #e9ddd0 100%)',
    pouch: '#87512e',
    label: 'SAVOURY OATS',
    badge: 'Flavours of Asia',
    seeds: ['#d8a962', '#8f9e59', '#c26942'],
  },
  'pumpkin-seeds': {
    bg: 'linear-gradient(145deg, #eef3ef 0%, #dfe8e0 100%)',
    pouch: '#365f44',
    label: 'PUMPKIN',
    badge: 'Raw Green',
    seeds: ['#5e8a62', '#4c7550', '#7ca37d'],
  },
  'steel-cut-oats': {
    bg: 'linear-gradient(145deg, #f4f1ea 0%, #e7e0d2 100%)',
    pouch: '#6d5a3e',
    label: 'STEEL CUT',
    badge: 'Whole Grain',
    seeds: ['#c7ae82', '#b39567', '#d8c5a1'],
  },
  'flax-seeds': {
    bg: 'linear-gradient(145deg, #f5eee9 0%, #e9dcd3 100%)',
    pouch: '#75462b',
    label: 'FLAX SEEDS',
    badge: 'Omega-3 Rich',
    seeds: ['#9e5f36', '#7e4826', '#ba7e53'],
  },
};

export function ProductArtwork({ product }: ProductArtworkProps) {
  const [imgError, setImgError] = useState(false);

  if (product.artworkVariant === 'photo' && product.imageUrl && !imgError) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#f1ede9]">
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
            product.imageCropClass ?? 'object-center'
          }`}
        />
      </div>
    );
  }

  const meta =
    ARTWORK_META[
      product.artworkVariant === 'photo' ? 'steel-cut-oats' : product.artworkVariant
    ];

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-5"
      style={{ background: meta.bg }}
      aria-label={product.name}
    >
      {/* Soft architectural tabletop shadow */}
      <div
        aria-hidden="true"
        className="absolute bottom-6 left-1/2 h-4 w-[180px] -translate-x-1/2 rounded-full bg-black/10 blur-md"
      />

      {/* Bespoke studio stand-up pouch & ceramic bowl illustration */}
      <svg
        viewBox="0 0 280 210"
        fill="none"
        className="relative h-full max-h-[205px] w-full transition-transform duration-500 group-hover:scale-[1.03]"
        role="img"
        aria-label={`${product.name} pack illustration`}
      >
        {/* Stand-up pouch */}
        <path
          d="M66 28 L166 28 L174 166 C174 173 168 178 160 178 L72 178 C64 178 58 173 58 166 Z"
          fill={meta.pouch}
        />
        {/* Top heat-seal rim */}
        <rect x="64" y="28" width="104" height="14" rx="2" fill="rgba(255,255,255,0.14)" />
        <line
          x1="68"
          y1="44"
          x2="164"
          y2="44"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        {/* Minimalist label panel */}
        <rect x="76" y="64" width="80" height="84" rx="6" fill="#faf8f5" />
        <text
          x="116"
          y="88"
          textAnchor="middle"
          fill={meta.pouch}
          fontFamily="Kaushan Script, cursive"
          fontSize="12"
        >
          True Elements
        </text>
        <line x1="88" y1="96" x2="144" y2="96" stroke="rgba(30,22,25,0.14)" strokeWidth="1" />
        <text
          x="116"
          y="114"
          textAnchor="middle"
          fill="#1e1619"
          fontFamily="League Gothic, sans-serif"
          fontSize="16"
          letterSpacing="0.5"
        >
          {meta.label}
        </text>
        <text
          x="116"
          y="130"
          textAnchor="middle"
          fill="#5c5156"
          fontFamily="DM Mono, monospace"
          fontSize="8.5"
        >
          {meta.badge}
        </text>
        <text
          x="116"
          y="141"
          textAnchor="middle"
          fill="#7a6f74"
          fontFamily="DM Mono, monospace"
          fontSize="8"
        >
          {product.packSize}
        </text>

        {/* Subtle ceramic bowl */}
        <ellipse cx="198" cy="144" rx="44" ry="12" fill="#e6dfd7" />
        <path
          d="M154 144 C154 176 172 184 198 184 C224 184 242 176 242 144 Z"
          fill="#f7f4f0"
          stroke="rgba(30,22,25,0.08)"
          strokeWidth="1"
        />
        {/* Seed / grain texture clusters inside bowl */}
        {Array.from({ length: 18 }).map((_, i) => {
          const angle = i * 2.39;
          const rad = 8 + (i % 5) * 6.5;
          const cx = 198 + Math.cos(angle) * rad * 1.15;
          const cy = 143 + Math.sin(angle) * rad * 0.34;
          return (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx={product.artworkVariant === 'flax-seeds' ? 4.2 : 5}
              ry={2.6}
              transform={`rotate(${(i * 37) % 180} ${cx} ${cy})`}
              fill={meta.seeds[i % meta.seeds.length]}
            />
          );
        })}
      </svg>
    </div>
  );
}
