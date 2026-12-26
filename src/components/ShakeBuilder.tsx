import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Cherry,
  Cloud,
  Droplets,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react';
import {
  BUILDER_STEPS,
  PRODUCTS,
  type Product,
} from '../data/catalog.ts';
import {
  LIQUID_BASE_OPTIONS,
  PROTEIN_BOOSTER_OPTIONS,
  SHAKE_AND_JUICE_RECIPES,
  SWEETENER_OPTIONS,
  buildCustomShakePlan,
  type LiquidBaseId,
  type ProteinBoosterId,
  type RecipeCategory,
  type SweetenerOptionId,
  type TextureStyleId,
} from '../utils/shakeRecipes.ts';
import { buildParfaitReceipt, formatINR } from '../utils/storeLogic.ts';
import { placeOrder } from '../services/api.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface ShakeBuilderProps {
  onAddBundle: (products: Product[]) => void;
  onAddCustomParfait: (layers: string[], totalPrice: number) => void;
  onOrderCreated: (orderNumber: string) => void;
  onHoverJarColor: (color: string | null) => void;
}

const STEP_ICONS = [
  Wheat,
  UtensilsCrossed,
  Cherry,
  Droplets,
  Cloud,
  Flame,
  Sparkles,
];

const ML_TICKS = [350, 300, 250, 200, 150, 100];

export function ShakeBuilder({
  onAddBundle,
  onAddCustomParfait,
  onOrderCreated,
  onHoverJarColor,
}: ShakeBuilderProps) {
  const [mode, setMode] = useState<'parfait' | 'shake'>('parfait');
  const [recipeFilter, setRecipeFilter] = useState<'all' | RecipeCategory>('all');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    SHAKE_AND_JUICE_RECIPES[0].id,
  );
  const [liquidId, setLiquidId] = useState<LiquidBaseId>(
    SHAKE_AND_JUICE_RECIPES[0].defaultLiquidId,
  );
  const [boosterId, setBoosterId] = useState<ProteinBoosterId>(
    SHAKE_AND_JUICE_RECIPES[0].defaultBoosterId,
  );
  const [sweetenerId, setSweetenerId] = useState<SweetenerOptionId>(
    SHAKE_AND_JUICE_RECIPES[0].defaultSweetenerId,
  );
  const [textureId, setTextureId] = useState<TextureStyleId>(
    SHAKE_AND_JUICE_RECIPES[0].defaultTextureId,
  );
  // completedSteps: 0..7 (0 = empty jar ready for step 1, 7 = all 7 clips finished)
  const [completedSteps, setCompletedSteps] = useState(0);
  const [activeClipIdx, setActiveClipIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [includeOptionalSeeds, setIncludeOptionalSeeds] = useState(true);
  const [orderStatus, setOrderStatus] = useState<'idle' | 'submitting' | 'served'>('idle');
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState<boolean[]>(() =>
    BUILDER_STEPS.map(() => false),
  );

  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotionRef = useRef(false);
  const autoplayRef = useRef(autoplay);
  autoplayRef.current = autoplay;
  const completedRef = useRef(completedSteps);
  completedRef.current = completedSteps;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const nextStepIdx = completedSteps < BUILDER_STEPS.length ? completedSteps : null;
  const displayStepIdx =
    isPlaying ? activeClipIdx : completedSteps > 0 ? completedSteps - 1 : 0;
  const behindWord =
    orderStatus === 'served'
      ? 'enjoy'
      : completedSteps === 0 && !isPlaying
        ? 'the jar'
        : BUILDER_STEPS[displayStepIdx].word;

  const receipt = useMemo(
    () => buildParfaitReceipt(BUILDER_STEPS, completedSteps, includeOptionalSeeds),
    [completedSteps, includeOptionalSeeds],
  );

  const currentMl = useMemo(() => {
    if (completedSteps === 0 && !isPlaying) return 0;
    const idx = isPlaying ? activeClipIdx : completedSteps - 1;
    return BUILDER_STEPS[Math.max(0, Math.min(BUILDER_STEPS.length - 1, idx))].mlLevel;
  }, [activeClipIdx, completedSteps, isPlaying]);

  const mlFillPercent = useMemo(() => {
    if (currentMl <= 0) return 0;
    const clamped = Math.max(100, Math.min(350, currentMl));
    return ((clamped - 100) / 250) * 100;
  }, [currentMl]);

  // Draw 1280x720 canvas word behind the glass jar with crystal-clear glass refraction
  useEffect(() => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    canvas.width = W;
    canvas.height = H;

    const textCenterX = W * 0.4945;
    const textCenterY = H * 0.46;

    // Exact silhouette matching the glass Mason jar in the 16:9 stage
    const traceJarSilhouette = () => {
      const cx = W * 0.496;
      const neckLeft = W * 0.415;
      const neckRight = W * 0.577;
      const bodyLeft = W * 0.398;
      const bodyRight = W * 0.594;
      const topY = H * 0.308;
      const neckEndY = H * 0.365;
      const shoulderEndY = H * 0.425;
      const bottomStartY = H * 0.785;
      const bottomY = H * 0.84;

      ctx.beginPath();
      ctx.moveTo(neckLeft, topY);
      ctx.lineTo(neckRight, topY);
      ctx.lineTo(neckRight, neckEndY);
      ctx.quadraticCurveTo(bodyRight, neckEndY + 8, bodyRight, shoulderEndY);
      ctx.lineTo(bodyRight, bottomStartY);
      ctx.quadraticCurveTo(bodyRight, bottomY, cx + 68, bottomY);
      ctx.lineTo(cx - 68, bottomY);
      ctx.quadraticCurveTo(bodyLeft, bottomY, bodyLeft, bottomStartY);
      ctx.lineTo(bodyLeft, shoulderEndY);
      ctx.quadraticCurveTo(bodyLeft, neckEndY + 8, neckLeft, neckEndY);
      ctx.closePath();
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // 1. Very faint outer word behind the glass jar so it never competes with the jar
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle =
        orderStatus === 'served'
          ? 'rgba(168, 58, 90, 0.14)'
          : 'rgba(56, 20, 32, 0.09)';
      ctx.font = 'italic 400 228px "Instrument Serif", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(behindWord, textCenterX, textCenterY);

      // Punch clean jar contour before rendering glass-refracted ink inside
      ctx.globalCompositeOperation = 'destination-out';
      traceJarSilhouette();
      ctx.fill();
      ctx.restore();

      // 2. Soft glass refraction pass strictly on the typography inside the jar
      ctx.save();
      traceJarSilhouette();
      ctx.clip();

      ctx.translate(textCenterX, textCenterY);
      ctx.scale(1.036, 0.986);
      ctx.translate(-textCenterX, -textCenterY);

      ctx.font = 'italic 400 228px "Instrument Serif", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Delicate specular edge highlight on the refracted glyphs
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillText(behindWord, textCenterX + 1.2, textCenterY + 1.2);

      const fillTopY =
        completedSteps === 0 && !isPlaying
          ? H * 0.84
          : H * (0.76 - (mlFillPercent / 100) * 0.34);

      const glassTextGrad = ctx.createLinearGradient(0, H * 0.31, 0, Math.max(H * 0.48, fillTopY));
      const baseInk =
        orderStatus === 'served' ? '168, 58, 90' : '56, 20, 32';
      glassTextGrad.addColorStop(0, `rgba(${baseInk}, 0.15)`);
      glassTextGrad.addColorStop(
        0.65,
        `rgba(${baseInk}, ${completedSteps === 0 ? 0.11 : 0.07})`,
      );
      glassTextGrad.addColorStop(
        1,
        `rgba(${baseInk}, ${completedSteps === 0 ? 0.08 : 0.02})`,
      );
      ctx.fillStyle = glassTextGrad;
      ctx.fillText(behindWord, textCenterX, textCenterY);

      ctx.restore();
    };

    draw();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw).catch(() => {});
    }
  }, [behindWord, completedSteps, isPlaying, mlFillPercent, orderStatus]);

  const finishStep = useCallback((stepIndex: number) => {
    setIsPlaying(false);
    setCompletedSteps((prev) => Math.max(prev, stepIndex + 1));
  }, []);

  const playStep = useCallback(
    (stepIndex: number) => {
      if (stepIndex < 0 || stepIndex >= BUILDER_STEPS.length) return;
      if (isPlaying || orderStatus === 'served') return;

      setActiveClipIdx(stepIndex);

      if (reducedMotionRef.current) {
        const video = videoRefs.current[stepIndex];
        if (video && Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = Math.max(0, video.duration - 0.05);
        }
        finishStep(stepIndex);
        return;
      }

      const video = videoRefs.current[stepIndex];
      if (!video) {
        finishStep(stepIndex);
        return;
      }

      setIsPlaying(true);
      try {
        video.currentTime = 0;
        video.playbackRate = 1.6;
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Gracefully advance even if autoplay policy or network stalls
            window.setTimeout(() => finishStep(stepIndex), 550);
          });
        }
      } catch {
        window.setTimeout(() => finishStep(stepIndex), 550);
      }
    },
    [finishStep, isPlaying, orderStatus],
  );

  // Autoplay chain
  useEffect(() => {
    if (!autoplay || isPlaying || orderStatus === 'served') return;
    if (completedSteps >= BUILDER_STEPS.length) {
      setAutoplay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      playStep(completedSteps);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [autoplay, completedSteps, isPlaying, orderStatus, playStep]);

  const handleReset = useCallback(() => {
    setAutoplay(false);
    setIsPlaying(false);
    setCompletedSteps(0);
    setActiveClipIdx(0);
    setOrderStatus('idle');
    setOrderNumber(null);
    setOrderError(null);
    setIncludeOptionalSeeds(true);
    videoRefs.current.forEach((v) => {
      if (!v) return;
      try {
        v.pause();
        v.currentTime = 0;
      } catch {
        // Ignore seek error before metadata
      }
    });
  }, []);

  const handlePlaceBuilderOrder = async () => {
    if (orderStatus === 'submitting' || receipt.layers.length === 0) return;
    setOrderError(null);
    setOrderStatus('submitting');
    try {
      const layerNames = receipt.layers.map((l) => l.name);
      const result = await placeOrder({
        source: 'builder',
        items: [
          {
            id: `parfait-${Date.now()}`,
            name: 'True Elements Custom Protein Parfait',
            subtitle: `${layerNames.length} layers`,
            unitPrice: receipt.totalPrice,
            quantity: 1,
            accentHex: '#a83a5a',
            kind: 'custom-shake',
            customLayers: layerNames,
          },
        ],
        customRecipe: layerNames,
      });
      if (result.order) {
        setOrderNumber(result.order.orderNumber);
        setOrderStatus('served');
        onOrderCreated(result.order.orderNumber);
      } else {
        setOrderError(result.error || 'Could not place order.');
        setOrderStatus('idle');
      }
    } catch {
      setOrderError('Network error while placing order.');
      setOrderStatus('idle');
    }
  };

  const filteredRecipes = useMemo(
    () =>
      recipeFilter === 'all'
        ? SHAKE_AND_JUICE_RECIPES
        : SHAKE_AND_JUICE_RECIPES.filter((r) => r.category === recipeFilter),
    [recipeFilter],
  );

  const selectedRecipe = useMemo(
    () =>
      SHAKE_AND_JUICE_RECIPES.find((r) => r.id === selectedRecipeId) ??
      SHAKE_AND_JUICE_RECIPES[0],
    [selectedRecipeId],
  );

  const customShakePlan = useMemo(
    () =>
      buildCustomShakePlan(selectedRecipe, PRODUCTS, {
        liquidId,
        boosterId,
        sweetenerId,
        textureId,
      }),
    [selectedRecipe, liquidId, boosterId, sweetenerId, textureId],
  );

  const handleSelectRecipe = (recipeId: string) => {
    const found = SHAKE_AND_JUICE_RECIPES.find((r) => r.id === recipeId);
    if (!found) return;
    setSelectedRecipeId(found.id);
    setLiquidId(found.defaultLiquidId);
    setBoosterId(found.defaultBoosterId);
    setSweetenerId(found.defaultSweetenerId);
    setTextureId(found.defaultTextureId);
  };

  const handleAddShakeBundle = () => {
    onAddBundle(customShakePlan.bundleProducts);
  };

  const currentShownVideoIdx = isPlaying
    ? activeClipIdx
    : Math.min(Math.max(0, completedSteps - 1), BUILDER_STEPS.length - 1);

  const showSummaryCard = completedSteps >= BUILDER_STEPS.length && mode === 'parfait';

  return (
    <section
      id="shake-builder"
      data-testid="shake-builder"
      data-completed-steps={completedSteps}
      data-order-status={orderStatus}
      aria-label="Interactive 7-Step Protein Parfait and Shake Builder"
      className="relative flex min-h-[100svh] w-full flex-col overflow-hidden text-[#1e1619]"
      style={{ backgroundColor: '#e4c3c8' }}
    >
      {/* Top Builder Header Bar */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1e1619]/10 px-4 py-3 md:px-8 md:py-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
          <BrandLogo color="#2d1720" compact />
          <div className="flex items-center rounded-full border border-[#1e1619]/15 bg-white/50 p-0.5 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setMode('parfait')}
              aria-pressed={mode === 'parfait'}
              className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'parfait'
                  ? 'bg-[#1e1619] text-white'
                  : 'text-[#1e1619]/75 hover:text-[#1e1619]'
              }`}
            >
              7-Step Parfait
            </button>
            <button
              type="button"
              data-testid="tab-shakes-juices"
              onClick={() => setMode('shake')}
              aria-pressed={mode === 'shake'}
              className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'shake'
                  ? 'bg-[#1e1619] text-white'
                  : 'text-[#1e1619]/75 hover:text-[#1e1619]'
              }`}
            >
              Shakes &amp; Juices (5)
            </button>
          </div>
        </div>

        {/* 7 Step Progress Bars (desktop) */}
        {mode === 'parfait' && (
          <div className="hidden xl:flex items-center gap-2" aria-label="Builder step progress">
            {BUILDER_STEPS.map((step, i) => {
              const done = i < completedSteps;
              const current = i === activeClipIdx && isPlaying;
              return (
                <button
                  key={step.code}
                  type="button"
                  onClick={() => {
                    if (i === completedSteps && !isPlaying) playStep(i);
                  }}
                  className="group flex flex-col items-start gap-1 cursor-pointer"
                  aria-label={`Step ${step.code}: ${step.name}`}
                >
                  <span
                    className={`font-mono-tech text-[10px] tracking-[0.06em] transition-colors ${
                      done || current ? 'text-[#1e1619] font-medium' : 'text-[#1e1619]/45'
                    }`}
                  >
                    {step.code} {step.shortLabel}
                  </span>
                  <span className="h-[3px] w-[62px] overflow-hidden rounded-full bg-[#1e1619]/15">
                    <span
                      className="block h-full rounded-full transition-all duration-500"
                      style={{
                        width: done ? '100%' : current ? '55%' : '0%',
                        backgroundColor: '#a83a5a',
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Right Counters + Play/Reset circular buttons */}
        <div className="flex items-center gap-2.5 md:gap-4">
          <span
            data-testid="builder-step-counter"
            className="font-mono-tech text-[13px] font-medium tracking-[0.06em] text-[#1e1619]/85"
          >
            {String(Math.min(completedSteps, 7)).padStart(2, '0')}/07
          </span>
          <span
            data-testid="builder-price"
            className="font-mono-tech text-[14px] font-medium text-[#a83a5a]"
          >
            {formatINR(receipt.totalPrice)}
          </span>
          {mode === 'parfait' && (
            <>
              <button
                type="button"
                aria-label={autoplay ? 'Pause autoplay' : 'Autoplay all steps'}
                onClick={() => {
                  if (completedSteps >= BUILDER_STEPS.length) {
                    handleReset();
                    setAutoplay(true);
                  } else {
                    setAutoplay((a) => !a);
                  }
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1e1619]/20 bg-white/60 text-[#1e1619] backdrop-blur-sm transition-colors hover:bg-white cursor-pointer"
              >
                {autoplay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
              </button>
              <button
                type="button"
                aria-label="Reset parfait builder"
                onClick={handleReset}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1e1619]/20 bg-white/60 text-[#1e1619] backdrop-blur-sm transition-colors hover:bg-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mode 1: Interactive 7-Step Protein Parfait Chained-Video Stage */}
      {mode === 'parfait' ? (
        <div className="relative w-full flex-1 min-h-[500px] overflow-hidden">
          {/* Centered 16:9 Stage with Camera Zoom Finale */}
          <div className="builder-stage-wrap">
            <div
              className="builder-stage"
              style={{
                transform:
                  orderStatus === 'served'
                    ? 'scale(1.55)'
                    : 'scale(1)',
                transition: 'transform 1.6s cubic-bezier(.65,0,.25,1)',
              }}
            >
              {/* All 7 Chained Pour Videos stacked in exact same 16:9 box */}
              {BUILDER_STEPS.map((step, idx) => (
                <video
                  key={step.code}
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                  }}
                  src={step.videoUrl}
                  muted
                  playsInline
                  preload="auto"
                  aria-label={`${step.name} pour video`}
                  onLoadedData={() => {
                    setVideoReady((prev) => {
                      if (prev[idx]) return prev;
                      const next = [...prev];
                      next[idx] = true;
                      return next;
                    });
                  }}
                  onEnded={() => finishStep(idx)}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  style={{
                    opacity: idx === currentShownVideoIdx ? 1 : 0,
                    zIndex: idx === currentShownVideoIdx ? 2 : 1,
                  }}
                />
              ))}

              {/* Subtle visual fallback while video buffers */}
              {!videoReady[currentShownVideoIdx] && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[3] flex items-center justify-center bg-[#e4c3c8]"
                >
                  <div className="flex flex-col items-center gap-3">
                    <div className="h-[220px] w-[140px] rounded-[34px] border-2 border-[#a83a5a]/25 bg-white/35 shadow-inner backdrop-blur-sm relative overflow-hidden">
                      {BUILDER_STEPS.slice(0, completedSteps).map((layer, i) => (
                        <div
                          key={layer.code}
                          style={{
                            position: 'absolute',
                            bottom: `${i * 13}%`,
                            left: 0,
                            right: 0,
                            height: '15%',
                            backgroundColor: layer.swatchHex,
                          }}
                        />
                      ))}
                    </div>
                    <span className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#1e1619]/60">
                      Loading pour frame…
                    </span>
                  </div>
                </div>
              )}

              {/* Canvas word behind glass jar (glass-clear refraction inside jar walls) */}
              <canvas
                ref={maskCanvasRef}
                data-testid="builder-mask-canvas"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[4] h-full w-full transition-opacity duration-700"
                style={{
                  opacity: completedSteps === 0 && orderStatus !== 'served' ? 0.78 : 0.85,
                }}
              />

              {/* Interactive Jar Hit Target */}
              {nextStepIdx !== null && orderStatus !== 'served' && (
                <button
                  type="button"
                  data-testid="builder-jar-trigger"
                  onClick={() => playStep(nextStepIdx)}
                  onMouseEnter={() =>
                    onHoverJarColor(BUILDER_STEPS[nextStepIdx].swatchHex)
                  }
                  onMouseLeave={() => onHoverJarColor(null)}
                  aria-label={`Click jar to ${BUILDER_STEPS[nextStepIdx].actionLabel}`}
                  className="absolute left-[38%] top-[18%] z-[6] h-[70%] w-[23%] cursor-pointer rounded-[42px] bg-transparent focus-visible:outline-2 focus-visible:outline-[#a83a5a]"
                />
              )}

              {/* Right Layer Anatomy Leader Lines inside stage (desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[5] hidden lg:block"
              >
                {BUILDER_STEPS.slice(0, completedSteps).map((layer) => (
                  <div
                    key={layer.code}
                    className="absolute left-[59.8%] flex items-center gap-2 transition-all duration-500"
                    style={{ top: `${layer.anatomyTopPct}%` }}
                  >
                    <span className="h-[1px] w-10 bg-[#1e1619]/40" />
                    <span
                      className="h-2 w-2 rounded-full border border-white/80"
                      style={{ backgroundColor: layer.swatchHex }}
                    />
                    <span className="font-mono-tech whitespace-nowrap text-[11px] font-medium tracking-[0.04em] text-[#1e1619]/85">
                      {layer.name} · {layer.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Left Semicircle Arc Stepper (Desktop — all 7 buttons strictly on screen) */}
          <div
            aria-label="Parfait ingredients"
            className="pointer-events-none absolute left-2 top-1/2 z-20 hidden -translate-y-1/2 lg:block"
          >
            <div className="relative h-[420px] w-[230px]">
              {/* Thin semicircle guide */}
              <svg
                width="230"
                height="420"
                viewBox="0 0 230 420"
                fill="none"
                aria-hidden="true"
                className="absolute inset-0"
              >
                <path
                  d="M 24 24 A 186 186 0 0 1 24 396"
                  stroke="rgba(30,22,25,0.22)"
                  strokeWidth="1"
                />
              </svg>

              {BUILDER_STEPS.map((step, i) => {
                const Icon = STEP_ICONS[i];
                const isNext = i === nextStepIdx;
                const isDone = i < completedSteps;
                // Spread all 7 buttons symmetrically (-54deg to +54deg) so none ever clip off screen
                const angleDeg = -54 + i * 18;
                const rad = (angleDeg * Math.PI) / 180;
                const x = 24 + Math.cos(rad) * 148;
                const y = 210 + Math.sin(rad) * 166;

                return (
                  <button
                    key={step.code}
                    type="button"
                    data-testid={`builder-arc-btn-${step.code}`}
                    onClick={() => {
                      if (i === completedSteps && !isPlaying) playStep(i);
                    }}
                    aria-label={`${step.code} ${step.name} (${step.amount})`}
                    className={`pointer-events-auto absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-all duration-500 cursor-pointer ${
                      isNext
                        ? 'scale-115 border-[#a83a5a] bg-[#a83a5a] text-white shadow-[0_0_0_8px_rgba(168,58,90,0.2)]'
                        : isDone
                          ? 'border-[#1e1619]/35 bg-white/85 text-[#a83a5a]'
                          : 'border-[#1e1619]/15 bg-white/45 text-[#1e1619]/55 hover:bg-white/75'
                    }`}
                    style={{ left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px` }}
                    title={`${step.name} · ${step.amount}`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Vertical ml Scale (100 to 350 ml) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 items-center gap-3 md:right-8 md:flex"
          >
            <div className="flex h-[260px] flex-col justify-between text-right font-mono-tech text-[11px] text-[#1e1619]/65">
              {ML_TICKS.map((tick) => (
                <span key={tick}>{tick} ml</span>
              ))}
            </div>
            <div className="relative h-[260px] w-[1px] bg-[#1e1619]/25">
              <div
                className="absolute bottom-0 left-[-1px] w-[3px] rounded-full bg-[#a83a5a] transition-all duration-700"
                style={{ height: `${mlFillPercent}%` }}
              />
            </div>
          </div>

          {/* Frosted 310px Order Summary Card after Step 7 */}
          {showSummaryCard && (
            <aside
              data-testid="builder-receipt-card"
              aria-label="Parfait Order Summary"
              className="absolute left-4 top-4 z-30 w-[calc(100%-32px)] max-w-[310px] rounded-2xl border border-white/60 bg-white/72 p-5 text-[#1e1619] shadow-[0_18px_48px_rgba(62,22,38,0.16)] backdrop-blur-xl md:left-8 md:top-10"
            >
              {orderStatus === 'served' && orderNumber ? (
                <div className="space-y-3">
                  <p className="font-mono-tech text-[12px] font-medium uppercase tracking-[0.12em] text-[#a83a5a]">
                    Order {orderNumber}
                  </p>
                  <h3 className="font-serif-editorial text-[34px] italic leading-none">
                    Serving…
                  </h3>
                  <p className="text-[13px] leading-relaxed text-[#1e1619]/75">
                    Your custom True Elements protein parfait is recorded and saved in your Orders tab.
                  </p>
                  <div className="flex items-center justify-between border-t border-[#1e1619]/10 pt-3 font-mono-tech text-[13px]">
                    <span>{receipt.layers.length} layers</span>
                    <span className="font-medium">{formatINR(receipt.totalPrice)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#1e1619]/20 bg-white/80 px-4 py-2.5 text-[13px] font-semibold hover:bg-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Build another parfait
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-serif-editorial text-[26px] italic leading-none">
                      Order Summary
                    </h3>
                    <span className="font-mono-tech text-[11px] text-[#1e1619]/60">
                      {receipt.totalMl} ml
                    </span>
                  </div>

                  <ul className="divide-y divide-[#1e1619]/10 text-[12.5px]">
                    {BUILDER_STEPS.map((step) => {
                      const isOptional = Boolean(step.optional);
                      const included = !isOptional || includeOptionalSeeds;
                      return (
                        <li
                          key={step.code}
                          className={`flex items-center justify-between py-1.5 ${
                            included ? 'opacity-100' : 'opacity-45 line-through'
                          }`}
                        >
                          <span className="flex items-center gap-2 pr-2">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: step.swatchHex }}
                            />
                            <span className="truncate">{step.name}</span>
                          </span>
                          <span className="font-mono-tech shrink-0 text-[11.5px]">
                            {formatINR(step.price)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <label className="flex items-center justify-between gap-2 rounded-xl bg-white/55 px-3 py-2 text-[12px] cursor-pointer">
                    <span className="font-medium">Include 7-in-1 Super Seeds</span>
                    <input
                      type="checkbox"
                      checked={includeOptionalSeeds}
                      onChange={(e) => setIncludeOptionalSeeds(e.target.checked)}
                      className="h-4 w-4 accent-[#a83a5a]"
                    />
                  </label>

                  <div className="flex items-center justify-between border-t border-[#1e1619]/12 pt-3">
                    <span className="text-[13px] font-semibold">Total</span>
                    <span className="font-mono-tech text-[18px] font-medium">
                      {formatINR(receipt.totalPrice)}
                    </span>
                  </div>

                  {orderError && (
                    <p className="text-[12px] font-medium text-[#b91c1c]" role="alert">
                      {orderError}
                    </p>
                  )}

                  <button
                    type="button"
                    data-testid="builder-place-order"
                    disabled={orderStatus === 'submitting'}
                    onClick={handlePlaceBuilderOrder}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1e1619] px-5 py-3 text-[13px] font-semibold text-white transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
                  >
                    {orderStatus === 'submitting' ? 'Placing order…' : 'Place Order'}
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onAddCustomParfait(
                        receipt.layers.map((l) => l.name),
                        receipt.totalPrice,
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#1e1619]/20 bg-white/60 px-4 py-2 text-[12px] font-semibold hover:bg-white cursor-pointer"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add custom parfait to cart
                  </button>
                </div>
              )}
            </aside>
          )}

          {/* Mobile Horizontal Icon Row + Bottom Action Bar */}
          <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 px-4 pb-5">
            <div
              aria-label="Parfait layer steps"
              className="flex max-w-full flex-wrap items-center justify-center gap-2 pb-1 lg:hidden"
            >
              {BUILDER_STEPS.map((step, i) => {
                const Icon = STEP_ICONS[i];
                const isNext = i === nextStepIdx;
                const isDone = i < completedSteps;
                return (
                  <button
                    key={step.code}
                    type="button"
                    data-testid={`builder-mobile-btn-${step.code}`}
                    onClick={() => {
                      if (i === completedSteps && !isPlaying) playStep(i);
                    }}
                    aria-label={`Step ${step.code}: ${step.name}`}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                      isNext
                        ? 'border-[#a83a5a] bg-[#a83a5a] text-white'
                        : isDone
                          ? 'border-[#1e1619]/30 bg-white/85 text-[#a83a5a]'
                          : 'border-[#1e1619]/15 bg-white/45 text-[#1e1619]/60'
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>

            {nextStepIdx !== null && orderStatus !== 'served' && (
              <div className="flex w-full max-w-[440px] flex-col items-center gap-1.5 sm:w-auto">
                <button
                  type="button"
                  data-testid="builder-next-step-btn"
                  disabled={isPlaying}
                  onClick={() => playStep(nextStepIdx)}
                  onMouseEnter={() =>
                    onHoverJarColor(BUILDER_STEPS[nextStepIdx].swatchHex)
                  }
                  onMouseLeave={() => onHoverJarColor(null)}
                  className="flex w-full items-center justify-center gap-3 rounded-full bg-[#1e1619] px-7 py-3.5 text-[14px] font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 sm:w-auto whitespace-nowrap cursor-pointer"
                >
                  <span className="font-mono-tech text-[12px] opacity-70">
                    {BUILDER_STEPS[nextStepIdx].code}/07
                  </span>
                  <span>
                    {isPlaying
                      ? `Pouring ${BUILDER_STEPS[activeClipIdx].shortLabel.toLowerCase()}…`
                      : BUILDER_STEPS[nextStepIdx].actionLabel}
                  </span>
                  <span className="font-mono-tech text-[12px] text-[#ffd3df]">
                    {BUILDER_STEPS[nextStepIdx].amount}
                  </span>
                </button>
                <p className="text-[11.5px] font-medium text-[#1e1619]/65">
                  Tap the jar, glowing icon, or button to pour each layer
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Mode 2: Protein Shakes & Juices Studio with True Elements Products & Live Options */
        <div
          data-testid="rolled-oats-shake-panel"
          className="mx-auto max-w-[1220px] px-5 py-10 md:px-10 md:py-12"
        >
          {/* Recipe Filter + 5 Selectable Drink Cards */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.12em] text-[#a83a5a]">
                High-Protein Recipes with True Elements
              </p>
              <h2 className="mt-1 text-[26px] font-bold tracking-tight text-[#1e1619] md:text-[32px]">
                Protein Shakes &amp; Cold-Pressed Juices
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Filter shake and juice recipes"
              className="flex items-center gap-1 rounded-full border border-[#1e1619]/15 bg-white/60 p-1"
            >
              {(
                [
                  { id: 'all', label: 'All Recipes (5)' },
                  { id: 'shake', label: 'Protein Shakes' },
                  { id: 'juice', label: 'Protein Juices' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={recipeFilter === tab.id}
                  data-testid={`recipe-filter-${tab.id}`}
                  onClick={() => {
                    setRecipeFilter(tab.id);
                    const nextPool =
                      tab.id === 'all'
                        ? SHAKE_AND_JUICE_RECIPES
                        : SHAKE_AND_JUICE_RECIPES.filter((r) => r.category === tab.id);
                    if (
                      nextPool.length > 0 &&
                      !nextPool.some((r) => r.id === selectedRecipeId)
                    ) {
                      handleSelectRecipe(nextPool[0].id);
                    }
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    recipeFilter === tab.id
                      ? 'bg-[#1e1619] text-white'
                      : 'text-[#1e1619]/75 hover:text-[#1e1619]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Recipe Picker Row */}
          <div
            className={`mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 ${
              filteredRecipes.length <= 2
                ? 'lg:grid-cols-2'
                : filteredRecipes.length === 3
                  ? 'lg:grid-cols-3'
                  : 'lg:grid-cols-5'
            }`}
          >
            {filteredRecipes.map((rec) => {
              const selected = rec.id === selectedRecipe.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  data-testid={`recipe-card-${rec.id}`}
                  onClick={() => handleSelectRecipe(rec.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#a83a5a] bg-white shadow-md'
                      : 'border-[#1e1619]/12 bg-white/60 hover:bg-white/90'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech uppercase tracking-[0.08em] text-[#a83a5a]">
                      <span>{rec.category === 'juice' ? 'Protein Juice' : 'Protein Shake'}</span>
                      <span className="text-[#1e1619]/60">{rec.prepTime}</span>
                    </div>
                    <h3 className="mt-1.5 text-[14.5px] font-bold leading-snug text-[#1e1619]">
                      {rec.title}
                    </h3>
                  </div>
                  <p className="font-mono-tech mt-3 text-[11.5px] text-[#1e1619]/70">
                    Base {rec.baseProteinGrams}g protein · {rec.yield}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Main Two-Column Customized Recipe & Method Panel */}
          <div className="mt-6 grid w-full items-stretch gap-6 lg:grid-cols-12">
            {/* Left: Options Configurator + Dynamic Ingredients */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#1e1619]/10 bg-white/80 p-6 backdrop-blur-md lg:col-span-7 md:p-8">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.12em] text-[#a83a5a]">
                    {selectedRecipe.category === 'juice'
                      ? 'Fresh Protein Juice Formula'
                      : 'Creamy Blender Shake Formula'}{' '}
                    · {selectedRecipe.prepTime}
                  </p>
                  <span
                    data-testid="custom-shake-macros"
                    className="font-mono-tech text-[12.5px] font-semibold text-[#1e1619]"
                  >
                    {customShakePlan.totalProteinGrams}g Protein · {customShakePlan.totalCalories} kcal
                  </span>
                </div>

                <h3
                  className="font-serif-editorial mt-2 text-[36px] italic leading-[1.02] text-[#1e1619] md:text-[46px]"
                  style={{ textWrap: 'balance' }}
                >
                  {selectedRecipe.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#1e1619]/75">
                  {selectedRecipe.tagline}
                </p>

                {/* Interactive Recipe Options Grid */}
                <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#1e1619]/10 bg-[#faf8f6]/90 p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="shake-liquid-select"
                      className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[#1e1619]/65"
                    >
                      1. Juice or Milk Base
                    </label>
                    <select
                      id="shake-liquid-select"
                      data-testid="shake-liquid-select"
                      value={liquidId}
                      onChange={(e) => setLiquidId(e.target.value as LiquidBaseId)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1e1619]/15 bg-white px-3 text-[13px] font-semibold text-[#1e1619]"
                    >
                      {LIQUID_BASE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label} ({opt.extraProteinGrams > 0 ? `+${opt.extraProteinGrams}g` : 'hydration'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="shake-booster-select"
                      className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[#1e1619]/65"
                    >
                      2. True Elements Booster
                    </label>
                    <select
                      id="shake-booster-select"
                      data-testid="shake-booster-select"
                      value={boosterId}
                      onChange={(e) => setBoosterId(e.target.value as ProteinBoosterId)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1e1619]/15 bg-white px-3 text-[13px] font-semibold text-[#1e1619]"
                    >
                      {PROTEIN_BOOSTER_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label.replace(/^True Elements\s+/, '')}{' '}
                          {opt.extraProteinGrams > 0 ? `(+${opt.extraProteinGrams}g)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="shake-sweetener-select"
                      className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[#1e1619]/65"
                    >
                      3. Sweetness &amp; Spice
                    </label>
                    <select
                      id="shake-sweetener-select"
                      data-testid="shake-sweetener-select"
                      value={sweetenerId}
                      onChange={(e) => setSweetenerId(e.target.value as SweetenerOptionId)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#1e1619]/15 bg-white px-3 text-[13px] font-semibold text-[#1e1619]"
                    >
                      {SWEETENER_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[#1e1619]/65">
                      4. Texture Style
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#1e1619]/15 bg-white p-1">
                      <button
                        type="button"
                        data-testid="texture-light-juice"
                        onClick={() => setTextureId('light-juice')}
                        className={`h-8 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                          textureId === 'light-juice'
                            ? 'bg-[#1e1619] text-white'
                            : 'text-[#1e1619]/70 hover:text-[#1e1619]'
                        }`}
                      >
                        Light Juice
                      </button>
                      <button
                        type="button"
                        data-testid="texture-thick-shake"
                        onClick={() => setTextureId('thick-shake')}
                        className={`h-8 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                          textureId === 'thick-shake'
                            ? 'bg-[#1e1619] text-white'
                            : 'text-[#1e1619]/70 hover:text-[#1e1619]'
                        }`}
                      >
                        Thick Shake
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Ingredients Breakdown */}
                <h4 className="mt-6 text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#1e1619]/70">
                  Customized Ingredients
                </h4>
                <ul className="mt-2.5 divide-y divide-[#1e1619]/10 text-[13.5px]">
                  {customShakePlan.ingredients.map((row) => (
                    <li
                      key={`${row.item}-${row.amount}`}
                      className="flex items-center justify-between gap-4 py-2"
                    >
                      <span className="font-medium text-[#1e1619]">
                        {row.item}
                        {row.isTrueElements && (
                          <span className="ml-2 font-mono-tech text-[10.5px] uppercase tracking-[0.06em] text-[#a83a5a]">
                            True Elements
                          </span>
                        )}
                      </span>
                      <span className="font-mono-tech shrink-0 text-[12.5px] text-[#1e1619]/65">
                        {row.amount}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1e1619]/10 pt-5">
                <button
                  type="button"
                  data-testid="add-shake-bundle-btn"
                  onClick={handleAddShakeBundle}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1e1619] px-6 py-3 text-[13.5px] font-semibold text-white transition-transform hover:scale-[1.02] cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add {customShakePlan.bundleProducts.length} Recipe Products ({formatINR(customShakePlan.bundleTotalINR)})
                </button>
                <span className="font-mono-tech text-[12px] text-[#1e1619]/65">
                  {selectedRecipe.yield} · {customShakePlan.totalProteinGrams}g Plant Protein
                </span>
              </div>
            </div>

            {/* Right: Preparation Steps + Included True Elements Packs */}
            <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#1e1619]/10 bg-[#2d1720] p-6 text-white lg:col-span-5 md:p-8">
              <div>
                <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.12em] text-[#ffd3df]">
                  Blender &amp; Cold-Press Method
                </p>
                <ol className="mt-5 space-y-4">
                  {customShakePlan.steps.map((stepText, idx) => (
                    <li key={stepText} className="flex items-start gap-3.5">
                      <span className="font-mono-tech mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#ffd3df]/35 text-[12px] text-[#ffd3df]">
                        0{idx + 1}
                      </span>
                      <p className="text-[14px] leading-relaxed text-white/90">
                        {stepText}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#ffd3df]">
                  True Elements Pantry Packs in This Recipe
                </p>
                <ul className="mt-2.5 space-y-1.5 text-[13px] text-white/85">
                  {customShakePlan.bundleProducts.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3">
                      <span className="truncate">{p.name} ({p.packSize})</span>
                      <span className="font-mono-tech shrink-0 text-[#ffd3df]">
                        {typeof p.price === 'number' ? formatINR(p.price) : 'Official site'}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2.5 text-[12px] text-white/65">
                  {customShakePlan.liquid.blendNote}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
