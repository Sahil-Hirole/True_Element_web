import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, Pause, Play, Plus } from 'lucide-react';
import type { Product } from '../data/catalog.ts';
import type { MediaManifest } from '../utils/mediaStatus.ts';
import { formatINR } from '../utils/storeLogic.ts';

interface SeeItInTheBowlProps {
  products: Product[];
  manifest: MediaManifest;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

function BowlVideoCard({
  product,
  hasPhoto,
  onSelectProduct,
  onAddToCart,
}: {
  product: Product;
  hasPhoto: boolean;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (videoFailed) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInView(Boolean(entry && entry.isIntersecting));
      },
      { threshold: 0.45 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [videoFailed]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (inView && !userPaused && !reducedMotion) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => setIsPlaying(false));
      }
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [inView, reducedMotion, userPaused, videoFailed]);

  if (videoFailed) return null;

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setUserPaused(false);
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => setIsPlaying(false));
      }
      setIsPlaying(true);
    } else {
      setUserPaused(true);
      video.pause();
      setIsPlaying(false);
    }
  };

  const showPhotoPoster = hasPhoto && !posterFailed;
  const hasPrice = typeof product.price === 'number';

  return (
    <article
      ref={cardRef}
      data-testid={`bowl-video-card-${product.id}`}
      className="flex w-[calc(100vw-40px)] max-w-[380px] shrink-0 snap-center flex-col overflow-hidden rounded-[30px] border border-white/70 bg-white/60 text-[#1e1619] shadow-[0_18px_44px_rgba(62,22,38,0.10)] backdrop-blur-md md:w-auto md:max-w-none"
    >
      {/* Glass-jar video stage on the same soft pink set */}
      <div className="relative aspect-video w-full overflow-hidden border-b border-white/60 bg-[#edd3d7]">
        <video
          ref={videoRef}
          src={`/videos/${product.id}.mp4`}
          poster={showPhotoPoster ? `/products/${product.id}.jpg` : undefined}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={`${product.name} pouring into glass jar`}
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover"
        />
        {showPhotoPoster && (
          <img
            src={`/products/${product.id}.jpg`}
            alt=""
            aria-hidden="true"
            onError={() => setPosterFailed(true)}
            className="hidden"
          />
        )}
        <button
          type="button"
          onClick={handleTogglePlay}
          data-testid={`bowl-video-toggle-${product.id}`}
          aria-label={
            isPlaying
              ? `Pause ${product.name} video`
              : `Play ${product.name} video`
          }
          className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-[#1e1619]/75 text-white shadow-md backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 ml-0.5" />
          )}
        </button>
      </div>

      {/* Card Footer */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech uppercase tracking-[0.08em] text-[#a83a5a]">
          <span>Best for: {product.bestFor}</span>
          <span className="text-[#1e1619]/65">{product.packSize}</span>
        </div>

        <h3 className="mt-2 text-[18px] font-bold leading-snug text-[#1e1619]">
          {product.name}
        </h3>
        <p className="mt-1 text-[13.5px] leading-relaxed text-[#1e1619]/75">
          {product.oneLiner}
        </p>

        {product.proteinPer100g && (
          <p className="font-mono-tech mt-2 text-[12px] font-medium text-[#1e1619]">
            {product.proteinPer100g}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1e1619] hover:text-[#a83a5a] cursor-pointer"
          >
            View details
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {hasPrice ? (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1e1619] px-4 py-2 text-[12.5px] font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add · {formatINR(product.price!)}
            </button>
          ) : (
            <a
              href={product.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#1e1619]/25 bg-white/80 px-3.5 py-2 text-[12px] font-semibold text-[#1e1619] hover:bg-white"
            >
              See price on True Elements
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function SeeItInTheBowl({
  products,
  manifest,
  onSelectProduct,
  onAddToCart,
}: SeeItInTheBowlProps) {
  // Show videos ONLY when the video file actually exists
  const videoProducts = products.filter((p) => manifest.videos.has(p.id));

  if (videoProducts.length === 0) {
    return null;
  }

  return (
    <section
      id="see-in-bowl"
      data-testid="see-in-bowl"
      aria-label="See it in the bowl"
      className="w-full overflow-x-clip border-t border-[#1e1619]/10 py-16 text-[#1e1619] md:py-20"
      style={{ backgroundColor: '#e4c3c8' }}
    >
      <div className="mx-auto max-w-[1280px] md:px-10">
        <div className="px-5 md:px-0">
          <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.14em] text-[#a83a5a]">
            Real Glass-Jar Pours
          </p>
          <h2 className="mt-1.5 font-serif-editorial text-[36px] italic leading-tight text-[#1e1619] md:text-[46px]">
            See it in the bowl
          </h2>
          <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-[#1e1619]/75">
            Watch how True Elements blends pour into the glass jar. Swipe sideways on mobile or tap any card for pack details.
          </p>
        </div>

        {/* Mobile: horizontal single-card snap swipe; Desktop: responsive 2/3-col grid */}
        <div
          className={`mt-8 flex w-full snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:grid md:gap-6 md:overflow-visible md:px-0 md:pb-0 ${
            videoProducts.length <= 2
              ? 'md:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {videoProducts.map((product) => (
            <BowlVideoCard
              key={product.id}
              product={product}
              hasPhoto={manifest.photos.has(product.id)}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
