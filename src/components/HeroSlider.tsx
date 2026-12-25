import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Menu,
  Minus,
  Palette,
  Plus,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { HERO_SLIDES, type HeroSlide } from '../data/catalog.ts';
import { decay, formatINR } from '../utils/storeLogic.ts';
import {
  STORE_THEMES,
  STORE_THEME_LIST,
  type StoreThemeId,
} from '../utils/themeConfig.ts';
import { computeVolumePreservingScale } from '../utils/animationPrinciples.ts';
import type { HeroMotionSettings } from './MotionPrinciplesLab.tsx';
import { BrandLogo } from './BrandLogo.tsx';

interface HeroSliderProps {
  cartCount: number;
  activeTheme: StoreThemeId;
  heroMotion: HeroMotionSettings;
  onSelectTheme: (theme: StoreThemeId) => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onBuyNow: (slide: HeroSlide, quantity: number) => void;
}

function sampleKeyframes(
  durationMs: number,
  build: (p: number, tSec: number) => Keyframe,
): Keyframe[] {
  const stepMs = 20;
  const count = Math.max(2, Math.ceil(durationMs / stepMs) + 1);
  const frames: Keyframe[] = [];
  for (let i = 0; i < count; i++) {
    const tMs = Math.min(durationMs, i * stepMs);
    const p = tMs / durationMs;
    const frame = build(p, tMs / 1000);
    frames.push({ ...frame, offset: p });
  }
  return frames;
}

export function HeroSlider({
  cartCount,
  activeTheme,
  heroMotion,
  onSelectTheme,
  onOpenCart,
  onOpenAccount,
  onBuyNow,
}: HeroSliderProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const rootRef = useRef<HTMLElement | null>(null);
  const bloomRef = useRef<HTMLDivElement | null>(null);
  const bgBRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLAnchorElement | null>(null);
  const navItemsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const wordLeftRef = useRef<HTMLDivElement | null>(null);
  const wordRightRef = useRef<HTMLDivElement | null>(null);
  const bigBowlRef = useRef<HTMLDivElement | null>(null);
  const smallBowlRef = useRef<HTMLDivElement | null>(null);
  const oldBigRef = useRef<HTMLDivElement | null>(null);
  const oldSmallRef = useRef<HTMLDivElement | null>(null);
  const uiFadeRefs = useRef<(HTMLElement | null)[]>([]);

  const animatingRef = useRef(false);
  const dragStartRef = useRef<number | null>(null);
  const wheelLockRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const loadedRef = useRef(false);

  const slide = HERO_SLIDES[activeIdx];
  const prevSlide = prevIdx !== null ? HERO_SLIDES[prevIdx] : null;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Load sequence WAAPI animation
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    if (reducedMotionRef.current) return;

    const bloom = bloomRef.current;
    if (bloom) {
      bloom.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.08)', opacity: 0.9 },
          { transform: 'translate(-50%, -50%) scale(2.8)', opacity: 0 },
        ],
        { duration: 260, delay: 0, easing: 'ease-out', fill: 'both' },
      );
    }

    if (logoRef.current) {
      logoRef.current.animate(
        [
          { opacity: 0, transform: 'translateY(-12px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 420, delay: 167, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
      );
    }

    navItemsRef.current.forEach((el, i) => {
      if (!el) return;
      el.animate(
        [
          { opacity: 0, transform: 'translateY(-10px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        {
          duration: 380,
          delay: 233 + 67 * i,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'both',
        },
      );
    });

    const glideLeft = decay(5.5, 1.0);
    if (wordLeftRef.current) {
      wordLeftRef.current.animate(
        sampleKeyframes(1000, (_p, t) => {
          const d = glideLeft(t);
          return {
            opacity: Math.min(1, (1 - d) * 1.45),
            transform: `translate3d(${-d * 240}px, 0, 0) scaleX(0.835)`,
          };
        }),
        { duration: 1000, delay: 120, fill: 'both' },
      );
    }

    const glideRight = decay(5.5, 1.0);
    if (wordRightRef.current) {
      wordRightRef.current.animate(
        sampleKeyframes(1000, (_p, t) => {
          const d = glideRight(t);
          return {
            opacity: Math.min(1, (1 - d) * 1.45),
            transform: `translate3d(${d * 240}px, 0, 0) scaleX(0.835)`,
          };
        }),
        { duration: 1000, delay: 150, fill: 'both' },
      );
    }

    const riseSmall = decay(7.5, 0.75);
    if (smallBowlRef.current) {
      smallBowlRef.current.animate(
        sampleKeyframes(750, (_p, t) => {
          const d = riseSmall(t);
          const rot = -8 - d * 10;
          return {
            opacity: Math.min(1, 1 - d * 0.6),
            transform: `translate3d(0, ${d * 520}px, 0) rotate(${rot}deg)`,
          };
        }),
        { duration: 750, delay: 400, fill: 'both' },
      );
    }

    const riseBig = decay(7.5, 0.75);
    if (bigBowlRef.current) {
      bigBowlRef.current.animate(
        sampleKeyframes(750, (_p, t) => {
          const d = riseBig(t);
          const rot = -12 - d * 8;
          return {
            opacity: Math.min(1, 1 - d * 0.55),
            transform: `translate3d(0, ${d * 580}px, 0) rotate(${rot}deg)`,
          };
        }),
        { duration: 750, delay: 430, fill: 'both' },
      );
    }

    uiFadeRefs.current.forEach((el, idx) => {
      if (!el) return;
      el.animate(
        [
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        {
          duration: 540,
          delay: 900 + idx * 140,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'both',
        },
      );
    });
  }, []);

  const go = useCallback(
    (dir: 1 | -1 | number, absoluteIndex?: number) => {
      if (animatingRef.current) return;
      const target =
        typeof absoluteIndex === 'number'
          ? (absoluteIndex + HERO_SLIDES.length) % HERO_SLIDES.length
          : (activeIdx + dir + HERO_SLIDES.length) % HERO_SLIDES.length;
      if (target === activeIdx) return;

      setPrevIdx(activeIdx);
      setActiveIdx(target);
      setQuantity(1);

      if (reducedMotionRef.current) {
        setPrevIdx(null);
        return;
      }

      animatingRef.current = true;

      // Crossfade radial glow layer #bgB
      const bgB = bgBRef.current;
      if (bgB) {
        bgB.animate(
          [
            { opacity: 0, transform: 'scale(0.92)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 230, delay: 470, easing: 'ease-out', fill: 'both' },
        );
      }

      window.requestAnimationFrame(() => {
        const ex = heroMotion.enhancedPrinciples ? heroMotion.exaggeration : 1;
        const tScale = heroMotion.enhancedPrinciples ? heroMotion.timingScale : 1;
        const exitDuration = Math.round(280 * tScale);
        const enterDuration = Math.round(750 * tScale);

        // Exit old bowls out top with subtle anticipation coil & arc curve
        if (oldBigRef.current) {
          oldBigRef.current.animate(
            sampleKeyframes(exitDuration, (p) => {
              const coil = heroMotion.enhancedPrinciples && p < 0.22 ? Math.sin((p / 0.22) * Math.PI) * 28 * ex : 0;
              const q = Math.pow(p, 1.5);
              const arcX = heroMotion.enhancedPrinciples ? Math.sin(q * Math.PI) * 44 * ex : 0;
              const scale = heroMotion.enhancedPrinciples
                ? computeVolumePreservingScale(1 + q * 0.14, ex)
                : { scaleX: 1, scaleY: 1 };
              return {
                opacity: 1 - q,
                transform: `translate3d(${arcX.toFixed(1)}px, ${(-q * 560 + coil).toFixed(1)}px, 0) rotate(${-12 + q * 6 * ex}deg) scale(${scale.scaleX}, ${scale.scaleY})`,
              };
            }),
            { duration: exitDuration, fill: 'both' },
          );
        }
        if (oldSmallRef.current) {
          oldSmallRef.current.animate(
            sampleKeyframes(exitDuration, (p) => {
              const q = Math.pow(p, 1.5);
              const arcX = heroMotion.enhancedPrinciples ? -Math.sin(q * Math.PI) * 32 * ex : 0;
              return {
                opacity: 1 - q,
                transform: `translate3d(${arcX.toFixed(1)}px, ${-q * 520}px, 0) rotate(${-8 + q * 5 * ex}deg)`,
              };
            }),
            { duration: exitDuration, fill: 'both' },
          );
        }

        // Enter new bowls rising from bottom with Arcs, Squash & Stretch, and Overlapping Follow-Through
        const riseBig = decay(7.5, 0.75);
        if (bigBowlRef.current) {
          bigBowlRef.current.animate(
            sampleKeyframes(enterDuration, (p, t) => {
              const d = riseBig(t / tScale);
              const arcX = heroMotion.enhancedPrinciples ? -Math.sin(p * Math.PI) * 38 * ex : 0;
              const squashPulse =
                heroMotion.enhancedPrinciples && p > 0.65
                  ? Math.sin(((p - 0.65) / 0.35) * Math.PI) * 0.09 * ex
                  : 0;
              const scale = computeVolumePreservingScale(1 - squashPulse, 1);
              return {
                opacity: Math.min(1, 1 - d * 0.4),
                transform: `translate3d(${arcX.toFixed(1)}px, ${d * 560}px, 0) rotate(${-12 - d * 6 * ex}deg) scale(${scale.scaleX}, ${scale.scaleY})`,
              };
            }),
            { duration: enterDuration, delay: Math.round(120 * tScale), fill: 'both' },
          );
        }
        const riseSmall = decay(7.5, 0.75);
        if (smallBowlRef.current) {
          smallBowlRef.current.animate(
            sampleKeyframes(enterDuration, (p, t) => {
              const d = riseSmall(t / tScale);
              const arcX = heroMotion.enhancedPrinciples ? Math.sin(p * Math.PI) * 28 * ex : 0;
              return {
                opacity: Math.min(1, 1 - d * 0.4),
                transform: `translate3d(${arcX.toFixed(1)}px, ${d * 500}px, 0) rotate(${-8 - d * 6 * ex}deg)`,
              };
            }),
            { duration: enterDuration, delay: Math.round(90 * tScale), fill: 'both' },
          );
        }

        window.setTimeout(() => {
          setPrevIdx(null);
          animatingRef.current = false;
        }, Math.round(900 * tScale));
      });
    },
    [activeIdx, heroMotion],
  );

  // Auto-advance every ~3.5s (pauses on hover, drag, or reduced motion)
  useEffect(() => {
    if (isPaused || reducedMotionRef.current) return;
    const timer = window.setInterval(() => {
      go(1);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [go, isPaused]);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragStartRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (dragStartRef.current === null) return;
    const delta = e.clientX - dragStartRef.current;
    dragStartRef.current = null;
    if (Math.abs(delta) > 55) {
      go(delta < 0 ? 1 : -1);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    // Only capture horizontal wheel swipes so vertical scrolling down to builder works effortlessly
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 28) {
      const now = Date.now();
      if (now - wheelLockRef.current > 900) {
        wheelLockRef.current = now;
        go(e.deltaX > 0 ? 1 : -1);
      }
    }
  };

  const navLinks: Array<{
    label: string;
    href: string;
    external?: boolean;
    action?: () => void;
  }> = [
    { label: 'Bowls', href: '#hero', action: () => go(1) },
    { label: 'Shake Builder', href: '#shake-builder' },
    { label: 'See in Bowl', href: '#see-in-bowl' },
    { label: 'Reviews', href: '#reviews' },
    { label: 'Protein Shop', href: '#protein-shop' },
    { label: 'Fuel Moments', href: '#fitness' },
    { label: 'FAQ', href: '#faq' },
  ];

  const handleThemePick = (themeId: StoreThemeId) => {
    onSelectTheme(themeId);
    setThemeMenuOpen(false);
    const targetSlide = STORE_THEMES[themeId].heroSlideIndex;
    if (typeof targetSlide === 'number' && targetSlide !== activeIdx) {
      go(0, targetSlide);
    }
  };

  const isLightSlide = slide.id === 's1';

  return (
    <section
      id="hero"
      ref={rootRef}
      data-testid="hero-slider"
      data-active-slide={slide.id}
      aria-label="True Elements Protein Bowls Showcase"
      className="hero-root transition-colors duration-700"
      style={{
        backgroundColor: slide.bgHex,
        color: slide.textHex,
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Ambient radial glow crossfade layer */}
      <div
        id="bgB"
        ref={bgBRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 56% 48%, ${slide.glowHex} 0%, ${slide.bgHex} 64%)`,
        }}
      />

      {/* Initial load bloom disc */}
      <div
        ref={bloomRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] rounded-full opacity-0"
        style={{
          background: `radial-gradient(circle, ${slide.accentHex} 0%, transparent 72%)`,
        }}
      />

      {/* Top Navigation Bar pinned to viewport edges */}
      <header className="relative z-40 flex items-center justify-between gap-4 px-5 py-4 md:px-10 md:py-6">
        <a
          ref={logoRef}
          href="#hero"
          aria-label="True Elements Home"
          className="whitespace-nowrap shrink-0 focus-visible:rounded-md"
        >
          <BrandLogo color={slide.textHex} />
        </a>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-5 xl:gap-7 text-[14px] font-medium tracking-[0.01em]"
        >
          {navLinks.map((link, idx) => (
            <a
              key={link.label}
              ref={(el) => {
                navItemsRef.current[idx] = el;
              }}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              onClick={
                link.action
                  ? (e) => {
                      e.preventDefault();
                      link.action?.();
                    }
                  : undefined
              }
              className="whitespace-nowrap shrink-0 border-b border-transparent pb-0.5 transition-all duration-150 hover:border-current"
              style={{ color: slide.textHex }}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="relative flex items-center gap-2 shrink-0">
          <div className="relative">
            <button
              type="button"
              data-testid="theme-menu-button"
              onClick={() => setThemeMenuOpen((v) => !v)}
              aria-label="Choose storefront color theme"
              aria-expanded={themeMenuOpen}
              className="flex h-10 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-semibold transition-colors hover:opacity-85 whitespace-nowrap cursor-pointer"
              style={{
                borderColor: isLightSlide
                  ? 'rgba(43,22,12,0.22)'
                  : 'rgba(255,255,255,0.32)',
                color: slide.textHex,
              }}
            >
              <Palette className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{STORE_THEMES[activeTheme].label}</span>
            </button>

            {themeMenuOpen && (
              <div
                role="menu"
                aria-label="Storefront themes"
                className="absolute right-0 top-12 z-50 w-48 rounded-2xl border border-[#1e1619]/12 bg-white p-1.5 text-[#1e1619] shadow-xl"
              >
                {STORE_THEME_LIST.map((preset) => {
                  const selected = activeTheme === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      data-testid={`theme-option-${preset.id}`}
                      onClick={() => handleThemePick(preset.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-semibold transition-colors cursor-pointer ${
                        selected ? 'bg-[#1e1619]/8 text-[#1e1619]' : 'hover:bg-[#1e1619]/5'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.swatchHex }}
                        />
                        {preset.label}
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 text-[#a83a5a]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Open account and order history"
            className="flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:opacity-85 cursor-pointer"
            style={{
              borderColor: isLightSlide
                ? 'rgba(43,22,12,0.22)'
                : 'rgba(255,255,255,0.32)',
              color: slide.textHex,
            }}
          >
            <User className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            data-testid="hero-cart-button"
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:opacity-85 cursor-pointer"
            style={{
              borderColor: isLightSlide
                ? 'rgba(43,22,12,0.22)'
                : 'rgba(255,255,255,0.32)',
              color: slide.textHex,
            }}
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span
                data-testid="cart-badge"
                className="font-mono-tech absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#E8333F] px-1 text-[11px] font-medium leading-none text-white"
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border lg:hidden cursor-pointer"
            style={{
              borderColor: isLightSlide
                ? 'rgba(43,22,12,0.22)'
                : 'rgba(255,255,255,0.32)',
              color: slide.textHex,
            }}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Sheet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-x-0 top-[72px] z-50 mx-4 rounded-2xl border bg-white/95 p-4 text-[#1e1619] shadow-xl backdrop-blur-md lg:hidden"
          style={{ borderColor: 'rgba(30,22,25,0.1)' }}
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (link.action) link.action();
                }}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-semibold hover:bg-black/5"
              >
                {link.label}
                {link.external && <ExternalLink className="h-4 w-4 opacity-60" />}
              </a>
            ))}
          </nav>

          <div className="mt-3 border-t border-[#1e1619]/10 pt-3">
            <p className="px-2 text-[11px] font-mono-tech uppercase tracking-[0.1em] text-[#1e1619]/55">
              Theme
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {STORE_THEME_LIST.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    handleThemePick(preset.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-semibold cursor-pointer ${
                    activeTheme === preset.id
                      ? 'bg-[#1e1619] text-white'
                      : 'bg-[#faf8f6] text-[#1e1619]'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-white/40"
                    style={{ backgroundColor: preset.swatchHex }}
                  />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Center Proportional 1440×900 Frame with Split-Word Layering */}
      <div className="hero-frame" aria-hidden="true">
        {/* Layer 1: TRUE behind both bowls */}
        <div
          ref={wordLeftRef}
          className="hero-word-left absolute"
          style={{
            left: 'calc(118 * var(--u))',
            top: 'calc(112 * var(--u))',
            fontSize: 'calc(270 * var(--u))',
            transform: 'scaleX(0.835)',
            transformOrigin: 'left top',
            color: slide.accentHex,
            zIndex: 3,
          }}
        >
          TRUE
        </div>

        {/* Exiting old bowls during slide transitions */}
        {prevSlide && (
          <>
            <div
              key={`old-small-${prevSlide.id}`}
              ref={oldSmallRef}
              className="hero-bowl-medallion absolute"
              style={{
                width: 'calc(248 * var(--u))',
                height: 'calc(248 * var(--u))',
                left: 'calc(396 * var(--u))',
                top: 'calc(132 * var(--u))',
                backgroundImage: `url(${prevSlide.smallImageUrl})`,
                backgroundPosition: prevSlide.smallImagePos,
                backgroundSize: prevSlide.smallImageSize,
                transform: 'rotate(-8deg)',
                zIndex: 1,
              }}
            />
            <div
              key={`old-big-${prevSlide.id}`}
              ref={oldBigRef}
              className="hero-bowl-medallion hero-bowl-big absolute"
              style={{
                width: 'calc(470 * var(--u))',
                height: 'calc(470 * var(--u))',
                left: 'calc(492 * var(--u))',
                top: 'calc(206 * var(--u))',
                backgroundImage: `url(${prevSlide.bigImageUrl})`,
                backgroundPosition: prevSlide.bigImagePos,
                backgroundSize: prevSlide.bigImageSize,
                transform: 'rotate(-12deg)',
                zIndex: 2,
              }}
            />
          </>
        )}

        {/* Active Small Bowl (z-index: 1, rest -8deg) */}
        <div
          key={`small-${slide.id}`}
          ref={smallBowlRef}
          className="hero-bowl-medallion absolute"
          style={{
            width: 'calc(248 * var(--u))',
            height: 'calc(248 * var(--u))',
            left: 'calc(396 * var(--u))',
            top: 'calc(132 * var(--u))',
            backgroundImage: `url(${slide.smallImageUrl})`,
            backgroundPosition: slide.smallImagePos,
            backgroundSize: slide.smallImageSize,
            transform: 'rotate(-8deg)',
            zIndex: 1,
          }}
        />

        {/* Active Big Bowl (z-index: 2, rest -12deg) */}
        <div
          key={`big-${slide.id}`}
          ref={bigBowlRef}
          className="hero-bowl-medallion hero-bowl-big absolute"
          style={{
            width: 'calc(470 * var(--u))',
            height: 'calc(470 * var(--u))',
            left: 'calc(492 * var(--u))',
            top: 'calc(206 * var(--u))',
            backgroundImage: `url(${slide.bigImageUrl})`,
            backgroundPosition: slide.bigImagePos,
            backgroundSize: slide.bigImageSize,
            transform: 'rotate(-12deg)',
            zIndex: 2,
          }}
        />

        {/* Layer 3: BOWL in front of both bowls */}
        <div
          ref={wordRightRef}
          className="hero-word-right absolute"
          style={{
            right: 'calc(112 * var(--u))',
            top: 'calc(422 * var(--u))',
            fontSize: 'calc(340 * var(--u))',
            transform: 'scaleX(0.835)',
            transformOrigin: 'right top',
            color: slide.accentHex,
            zIndex: 3,
          }}
        >
          BOWL
        </div>
      </div>

      {/* Clear upper-right slide index & description (zero overlap with TRUE/BOWL) */}
      <div
        ref={(el) => {
          uiFadeRefs.current[0] = el;
        }}
        className="pointer-events-none absolute right-5 top-[86px] z-30 hidden max-w-[300px] text-right md:right-10 md:top-[116px] md:block"
      >
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.14em] opacity-85">
          {String(activeIdx + 1).padStart(2, '0')} / {String(HERO_SLIDES.length).padStart(2, '0')} · Free shipping over ₹399
        </p>
        <p
          className="mt-2 text-[14px] leading-relaxed"
          style={{ color: slide.subTextHex }}
        >
          {slide.description}
        </p>
      </div>

      {/* Side Carousel Controls */}
      <div className="absolute right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2 md:right-10 md:flex">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous protein bowl slide"
          className="flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer"
          style={{
            borderColor: isLightSlide
              ? 'rgba(43,22,12,0.22)'
              : 'rgba(255,255,255,0.34)',
            color: slide.textHex,
          }}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next protein bowl slide"
          className="flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer"
          style={{
            borderColor: isLightSlide
              ? 'rgba(43,22,12,0.22)'
              : 'rgba(255,255,255,0.34)',
            color: slide.textHex,
          }}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom Edge Controls */}
      <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-4 px-5 pb-6 md:flex-row md:items-end md:justify-between md:px-10 md:pb-8">
        {/* Bottom-left: Price, Stepper, Buy Now */}
        <div
          ref={(el) => {
            uiFadeRefs.current[1] = el;
          }}
          className="flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span
              data-testid="hero-slide-price"
              className="font-mono-tech text-[28px] font-medium leading-none tracking-tight md:text-[34px]"
            >
              {formatINR(slide.price)}
            </span>

            <div
              className="flex h-10 items-center rounded-full border px-1"
              style={{
                borderColor: isLightSlide
                  ? 'rgba(43,22,12,0.24)'
                  : 'rgba(255,255,255,0.38)',
              }}
            >
              <button
                type="button"
                aria-label="Decrease hero quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/10 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span
                data-testid="hero-qty-value"
                className="font-mono-tech w-7 text-center text-[14px] font-medium"
              >
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase hero quantity"
                onClick={() => setQuantity((q) => Math.min(9, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/10 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              data-testid="hero-buy-now"
              onClick={() => onBuyNow(slide, quantity)}
              className="h-10 rounded-full bg-white px-6 text-[14px] font-bold text-[#1e1619] shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buy Now
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose slide">
              {HERO_SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={i === activeIdx}
                  aria-label={`Show slide ${i + 1}: ${s.productName}`}
                  onClick={() => go(0, i)}
                  className="h-2 rounded-full transition-all duration-300 cursor-pointer"
                  style={{
                    width: i === activeIdx ? 28 : 8,
                    backgroundColor:
                      i === activeIdx
                        ? slide.textHex
                        : isLightSlide
                          ? 'rgba(43,22,12,0.28)'
                          : 'rgba(255,255,255,0.4)',
                  }}
                />
              ))}
            </div>
            <a
              href={slide.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[12px] font-semibold underline underline-offset-4 opacity-90 hover:opacity-100 whitespace-nowrap"
            >
              Official Store
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Bottom-right: Product name, macro line, two outlined attribute buttons/tags */}
        <div
          ref={(el) => {
            uiFadeRefs.current[2] = el;
          }}
          className="max-w-[380px] text-left md:text-right"
        >
          <h1
            data-testid="hero-slide-title"
            className="text-[20px] font-bold leading-tight tracking-tight md:text-[24px]"
            style={{ textWrap: 'balance' }}
          >
            {slide.productName}
          </h1>
          <p
            className="mt-1 text-[13px] font-medium"
            style={{ color: slide.subTextHex }}
          >
            {slide.macroLine}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2 md:justify-end">
            {slide.attributes.map((attr) => (
              <span
                key={attr}
                className="rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.04em]"
                style={{
                  borderColor: isLightSlide
                    ? 'rgba(43,22,12,0.34)'
                    : 'rgba(255,255,255,0.46)',
                }}
              >
                {attr}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
