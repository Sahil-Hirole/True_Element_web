import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import {
  MOTION_PRINCIPLES,
  buildPrincipleBowlKeyframes,
  computeParabolicArcPoint,
  computeVolumePreservingScale,
  slowInSlowOut,
  type InterpolationMode,
  type MotionPrincipleId,
} from '../utils/animationPrinciples.ts';

export interface HeroMotionSettings {
  enhancedPrinciples: boolean;
  exaggeration: number;
  timingScale: number;
}

interface MotionPrinciplesLabProps {
  heroMotion: HeroMotionSettings;
  onChangeHeroMotion: (next: HeroMotionSettings) => void;
}

export function MotionPrinciplesLab({
  heroMotion,
  onChangeHeroMotion,
}: MotionPrinciplesLabProps) {
  const [activeId, setActiveId] = useState<MotionPrincipleId>('squash-stretch');
  const [durationMs, setDurationMs] = useState<number>(780);
  const [exaggeration, setExaggeration] = useState<number>(1.15);
  const [mode, setMode] = useState<InterpolationMode>('pose-to-pose');
  const [autoCycle, setAutoCycle] = useState(false);
  const [playCount, setPlayCount] = useState(0);

  const bowlRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const seedLeftRef = useRef<HTMLDivElement | null>(null);
  const seedRightRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const activeAnimsRef = useRef<Animation[]>([]);

  const activeSpec = useMemo(
    () => MOTION_PRINCIPLES.find((p) => p.id === activeId) ?? MOTION_PRINCIPLES[0],
    [activeId],
  );

  const cancelRunningAnimations = useCallback(() => {
    activeAnimsRef.current.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already finished animations
      }
    });
    activeAnimsRef.current = [];
  }, []);

  const triggerAnimation = useCallback(
    (
      targetId: MotionPrincipleId = activeId,
      targetDuration: number = durationMs,
      targetExaggeration: number = exaggeration,
      targetMode: InterpolationMode = mode,
    ) => {
      cancelRunningAnimations();
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq.matches) return;

      const keyframes = buildPrincipleBowlKeyframes({
        principle: targetId,
        durationMs: targetDuration,
        exaggeration: targetExaggeration,
        mode: targetMode,
      });

      const easing =
        targetId === 'slow-in-out'
          ? 'linear'
          : targetId === 'timing'
            ? 'cubic-bezier(0.22, 1, 0.36, 1)'
            : 'ease-in-out';

      const created: Animation[] = [];

      if (bowlRef.current) {
        created.push(
          bowlRef.current.animate(keyframes, {
            duration: targetDuration,
            easing,
            fill: 'both',
          }),
        );
      }

      // Shadow responds organically to lift & squash
      if (shadowRef.current) {
        const shadowScale = targetId === 'squash-stretch' || targetId === 'exaggeration' ? 1.32 : 0.72;
        created.push(
          shadowRef.current.animate(
            [
              { transform: 'scaleX(0.88)', opacity: 0.28, offset: 0 },
              {
                transform: `scaleX(${(0.65 * Math.min(1.4, targetExaggeration)).toFixed(2)})`,
                opacity: 0.16,
                offset: 0.45,
              },
              { transform: `scaleX(${shadowScale})`, opacity: 0.36, offset: 0.65 },
              { transform: 'scaleX(1)', opacity: 0.26, offset: 1 },
            ],
            { duration: targetDuration, easing: 'ease-in-out', fill: 'both' },
          ),
        );
      }

      // Follow-through & overlapping action: lagged seeds + garnish tag
      const overlapLag = targetId === 'follow-through' ? 130 : 70;
      const seedSpan = 26 * targetExaggeration;

      if (seedLeftRef.current) {
        created.push(
          seedLeftRef.current.animate(
            [
              { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 0 },
              {
                transform: `translate3d(${(-seedSpan).toFixed(1)}px, ${(-seedSpan * 1.4).toFixed(1)}px, 0) rotate(${(-32 * targetExaggeration).toFixed(1)}deg)`,
                offset: 0.42,
              },
              {
                transform: `translate3d(${(seedSpan * 0.3).toFixed(1)}px, ${(10 * targetExaggeration).toFixed(1)}px, 0) rotate(12deg)`,
                offset: 0.76,
              },
              { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 1 },
            ],
            {
              duration: targetDuration + overlapLag,
              delay: targetId === 'follow-through' ? 85 : 30,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'both',
            },
          ),
        );
      }

      if (seedRightRef.current) {
        created.push(
          seedRightRef.current.animate(
            [
              { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 0 },
              {
                transform: `translate3d(${(seedSpan).toFixed(1)}px, ${(-seedSpan * 1.6).toFixed(1)}px, 0) rotate(${(38 * targetExaggeration).toFixed(1)}deg)`,
                offset: 0.48,
              },
              {
                transform: `translate3d(${(-seedSpan * 0.25).toFixed(1)}px, ${(8 * targetExaggeration).toFixed(1)}px, 0) rotate(-10deg)`,
                offset: 0.8,
              },
              { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 1 },
            ],
            {
              duration: targetDuration + overlapLag + 70,
              delay: targetId === 'follow-through' ? 150 : 55,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'both',
            },
          ),
        );
      }

      if (tagRef.current) {
        created.push(
          tagRef.current.animate(
            [
              { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 0 },
              {
                transform: `translate3d(0, ${(-18 * targetExaggeration).toFixed(1)}px, 0) rotate(${(-7 * targetExaggeration).toFixed(1)}deg)`,
                offset: 0.46,
              },
              {
                transform: `translate3d(0, ${(6 * targetExaggeration).toFixed(1)}px, 0) rotate(${(4 * targetExaggeration).toFixed(1)}deg)`,
                offset: 0.78,
              },
              { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 1 },
            ],
            {
              duration: targetDuration + 180,
              delay: targetId === 'follow-through' ? 165 : 65,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'both',
            },
          ),
        );
      }

      // Secondary action impact ripple
      if (rippleRef.current) {
        const showRipple =
          targetId === 'secondary-action' ||
          targetId === 'squash-stretch' ||
          targetId === 'exaggeration';
        if (showRipple) {
          created.push(
            rippleRef.current.animate(
              [
                { transform: 'scale(0.55)', opacity: 0, offset: 0 },
                { transform: 'scale(0.65)', opacity: 0, offset: 0.48 },
                { transform: 'scale(1.05)', opacity: 0.65, offset: 0.62 },
                {
                  transform: `scale(${(1.45 * Math.min(1.4, targetExaggeration)).toFixed(2)})`,
                  opacity: 0,
                  offset: 1,
                },
              ],
              { duration: targetDuration + 120, easing: 'ease-out', fill: 'both' },
            ),
          );
        }
      }

      // Staging spotlight focus
      if (spotlightRef.current && targetId === 'staging') {
        created.push(
          spotlightRef.current.animate(
            [
              { opacity: 0.2, transform: 'scale(0.75)' },
              { opacity: 0.95, transform: 'scale(1.08)' },
              { opacity: 0.8, transform: 'scale(1)' },
            ],
            { duration: targetDuration, easing: 'ease-out', fill: 'both' },
          ),
        );
      }

      activeAnimsRef.current = created;
      setPlayCount((c) => c + 1);
    },
    [activeId, cancelRunningAnimations, durationMs, exaggeration, mode],
  );

  // Trigger whenever principle changes
  const selectPrinciple = (spec: (typeof MOTION_PRINCIPLES)[number]) => {
    setActiveId(spec.id);
    setDurationMs(spec.defaultDurationMs);
    setExaggeration(spec.defaultExaggeration);
    setMode(spec.defaultMode);
    window.requestAnimationFrame(() => {
      triggerAnimation(
        spec.id,
        spec.defaultDurationMs,
        spec.defaultExaggeration,
        spec.defaultMode,
      );
    });
  };

  useEffect(() => {
    if (!autoCycle) return;
    const id = window.setInterval(() => {
      const idx = MOTION_PRINCIPLES.findIndex((p) => p.id === activeId);
      const next = MOTION_PRINCIPLES[(idx + 1) % MOTION_PRINCIPLES.length];
      setActiveId(next.id);
      setDurationMs(next.defaultDurationMs);
      setExaggeration(next.defaultExaggeration);
      setMode(next.defaultMode);
      triggerAnimation(
        next.id,
        next.defaultDurationMs,
        next.defaultExaggeration,
        next.defaultMode,
      );
    }, 2400);
    return () => window.clearInterval(id);
  }, [activeId, autoCycle, triggerAnimation]);

  // SVG guide points for Arcs and Slow-In/Slow-Out spacing preview
  const arcPathD = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 20; i++) {
      const p = i / 20;
      const pt = computeParabolicArcPoint(p, 180, 84 * exaggeration);
      const sx = 160 + pt.x;
      const sy = 152 + pt.y;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [exaggeration]);

  const spacingDots = useMemo(() => {
    const dots: Array<{ x: number; index: number }> = [];
    for (let i = 0; i <= 12; i++) {
      const p = i / 12;
      const eased = activeId === 'slow-in-out' ? slowInSlowOut(p) : p;
      dots.push({ x: 36 + eased * 248, index: i });
    }
    return dots;
  }, [activeId]);

  const squashPreview = computeVolumePreservingScale(1.22, exaggeration);

  return (
    <section
      id="motion-lab"
      data-testid="motion-principles-lab"
      aria-label="10 Principles of Animation Studio"
      className="border-t border-[var(--te-border)] bg-[var(--te-paper)] py-16 text-[var(--te-ink)] transition-colors duration-300 md:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        {/* Header Row */}
        <div className="flex flex-col gap-5 border-b border-[var(--te-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[600px]">
            <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.14em] text-[var(--te-berry)]">
              Motion Craft · 10 Animation Principles
            </p>
            <h2
              className="mt-2 text-[32px] font-bold leading-[1.08] tracking-[-0.02em] md:text-[40px]"
              style={{ textWrap: 'balance' }}
            >
              Interactive Protein Bowl Motion Engine
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--te-muted-ink)]">
              Inspect and tune all 10 classic principles of motion directly on True Elements bowls, seeds, and curves.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="motion-hero-sync-toggle"
              onClick={() =>
                onChangeHeroMotion({
                  ...heroMotion,
                  enhancedPrinciples: !heroMotion.enhancedPrinciples,
                })
              }
              aria-pressed={heroMotion.enhancedPrinciples}
              className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                heroMotion.enhancedPrinciples
                  ? 'border-[var(--te-berry)] bg-[var(--te-berry)] text-[var(--te-accent-contrast)]'
                  : 'border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-ink)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {heroMotion.enhancedPrinciples
                ? 'Applied to Hero Bowls'
                : 'Apply to Hero Bowls'}
            </button>

            <button
              type="button"
              data-testid="motion-autocycle-btn"
              onClick={() => setAutoCycle((v) => !v)}
              aria-pressed={autoCycle}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--te-border)] bg-[var(--te-surface)] px-4 text-[13px] font-semibold text-[var(--te-ink)] hover:opacity-85 whitespace-nowrap cursor-pointer"
            >
              {autoCycle ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoCycle ? 'Stop Cycle' : 'Auto-Cycle All 10'}
            </button>
          </div>
        </div>

        {/* Two-Zone Sandbox Split */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Zone: Interactive WAAPI Stage & Tuning Deck */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-6">
              {/* Stage Top Readout */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--te-muted-ink)]">
                <div className="flex items-center gap-2 font-mono-tech">
                  <span className="font-semibold text-[var(--te-berry)]">
                    {activeSpec.index}.
                  </span>
                  <span className="font-semibold text-[var(--te-ink)]">
                    {activeSpec.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSpec.physicalCue}</span>
                </div>
                <span className="font-mono-tech tabular-nums">
                  {durationMs}ms · {exaggeration.toFixed(2)}× · Runs {playCount}
                </span>
              </div>

              {/* Interactive Bowl Animation Canvas */}
              <div
                data-testid="motion-stage-canvas"
                className="relative mt-4 flex h-[320px] items-center justify-center overflow-hidden rounded-xl border border-[var(--te-border)] bg-[var(--te-alt-section)]"
              >
                {/* Staging Dimmer + Radial Spotlight */}
                <div
                  ref={spotlightRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    opacity: activeId === 'staging' ? 0.95 : 0.32,
                    background:
                      activeId === 'staging'
                        ? 'radial-gradient(circle at 50% 48%, rgba(255,211,223,0.42) 0%, rgba(168,58,90,0.12) 38%, rgba(12,8,10,0.58) 82%)'
                        : 'radial-gradient(circle at 50% 50%, rgba(168,58,90,0.09) 0%, transparent 65%)',
                  }}
                />

                {/* Supporting SVG Guide Layer (Arc Trajectory + Timing Spacing Dots) */}
                <svg
                  viewBox="0 0 320 220"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {(activeId === 'arcs' || activeId === 'straight-pose') && (
                    <path
                      d={arcPathD}
                      fill="none"
                      stroke="var(--te-berry)"
                      strokeWidth="2"
                      strokeDasharray="5 5"
                      opacity="0.7"
                    />
                  )}
                  {(activeId === 'slow-in-out' || activeId === 'timing') && (
                    <g opacity="0.75">
                      <line
                        x1="36"
                        y1="196"
                        x2="284"
                        y2="196"
                        stroke="var(--te-border)"
                        strokeWidth="1.5"
                      />
                      {spacingDots.map((dot) => (
                        <circle
                          key={dot.index}
                          cx={dot.x}
                          cy="196"
                          r="3.2"
                          fill="var(--te-berry)"
                        />
                      ))}
                    </g>
                  )}
                </svg>

                {/* Secondary Action Impact Ripple */}
                <div
                  ref={rippleRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[48px] h-12 w-44 rounded-full border-2 border-[var(--te-berry)] opacity-0"
                />

                {/* Dynamic Ground Shadow */}
                <div
                  ref={shadowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[58px] h-5 w-36 rounded-full bg-black/25 blur-[6px]"
                />

                {/* Orbiting Seed Left (Follow-Through + Secondary Action) */}
                <div
                  ref={seedLeftRef}
                  aria-hidden="true"
                  className="pointer-events-none relative -mr-4 -mt-20 z-10 h-5 w-3.5 rounded-full bg-[#4e7a51] shadow-sm"
                  style={{ transform: 'rotate(-24deg)' }}
                />

                {/* Hero Protein Bowl Rig */}
                <div
                  ref={bowlRef}
                  data-testid="motion-bowl-actor"
                  onClick={() => triggerAnimation()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerAnimation();
                    }
                  }}
                  aria-label="Play current motion principle on protein bowl"
                  className="relative z-20 flex h-36 w-36 cursor-pointer items-center justify-center rounded-full border-[5px] border-white bg-[#a83a5a] shadow-xl select-none"
                  style={{
                    backgroundImage: 'radial-gradient(circle at 38% 34%, #d66889 0%, #8e2846 78%)',
                  }}
                >
                  {/* Granola & Berry Bowl Top-Down Illustration */}
                  <svg viewBox="0 0 120 120" className="h-28 w-28" aria-hidden="true">
                    <circle cx="60" cy="60" r="52" fill="#f7e7eb" />
                    <circle cx="60" cy="60" r="44" fill="#d8a27c" opacity="0.55" />
                    <circle cx="44" cy="46" r="9" fill="#9b1c3f" />
                    <circle cx="72" cy="42" r="8" fill="#c83760" />
                    <circle cx="79" cy="68" r="9.5" fill="#7c1936" />
                    <circle cx="48" cy="75" r="8.5" fill="#b32a52" />
                    <ellipse cx="60" cy="58" rx="6" ry="3.2" fill="#4e7a51" transform="rotate(-22 60 58)" />
                    <ellipse cx="36" cy="61" rx="5.5" ry="3" fill="#4e7a51" transform="rotate(35 36 61)" />
                    <ellipse cx="65" cy="78" rx="5.5" ry="3" fill="#4e7a51" transform="rotate(-48 65 78)" />
                    <circle cx="59" cy="42" r="3" fill="#fff4ea" />
                    <circle cx="68" cy="56" r="3.2" fill="#fff4ea" />
                  </svg>

                  {/* Lagged Garnish Tag for Overlapping Action */}
                  <div
                    ref={tagRef}
                    className="font-mono-tech absolute -bottom-3 rounded-lg border border-[var(--te-border)] bg-[var(--te-surface)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--te-ink)] shadow-sm whitespace-nowrap"
                  >
                    28g Protein
                  </div>
                </div>

                {/* Orbiting Seed Right */}
                <div
                  ref={seedRightRef}
                  aria-hidden="true"
                  className="pointer-events-none relative -ml-4 -mt-16 z-10 h-5 w-3.5 rounded-full bg-[#e6a64d] shadow-sm"
                  style={{ transform: 'rotate(28deg)' }}
                />
              </div>

              {/* Action Bar + Mode Segmented Toggle */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="motion-play-btn"
                    onClick={() => triggerAnimation()}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--te-berry)] px-4 text-[13px] font-semibold text-[var(--te-accent-contrast)] hover:opacity-90 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Play Principle
                  </button>
                  <button
                    type="button"
                    data-testid="motion-reset-btn"
                    onClick={() => {
                      cancelRunningAnimations();
                      setDurationMs(activeSpec.defaultDurationMs);
                      setExaggeration(activeSpec.defaultExaggeration);
                      setMode(activeSpec.defaultMode);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-3.5 text-[13px] font-semibold text-[var(--te-ink)] hover:opacity-85 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>

                <div
                  role="group"
                  aria-label="Interpolation mode"
                  className="inline-flex rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-1"
                >
                  <button
                    type="button"
                    data-testid="mode-pose-to-pose"
                    onClick={() => {
                      setMode('pose-to-pose');
                      triggerAnimation(activeId, durationMs, exaggeration, 'pose-to-pose');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'pose-to-pose'
                        ? 'bg-[var(--te-ink)] text-[var(--te-paper)]'
                        : 'text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
                    }`}
                  >
                    Pose-to-Pose
                  </button>
                  <button
                    type="button"
                    data-testid="mode-straight-ahead"
                    onClick={() => {
                      setMode('straight-ahead');
                      triggerAnimation(activeId, durationMs, exaggeration, 'straight-ahead');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'straight-ahead'
                        ? 'bg-[var(--te-ink)] text-[var(--te-paper)]'
                        : 'text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
                    }`}
                  >
                    Straight-Ahead
                  </button>
                </div>
              </div>

              {/* Parameter Sliders (Labeled with Units) */}
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--te-border)] pt-5 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <label htmlFor="motion-timing-slider" className="font-semibold text-[var(--te-ink)]">
                      Timing Duration
                    </label>
                    <span className="font-mono-tech tabular-nums text-[var(--te-berry)]">
                      {durationMs} ms
                    </span>
                  </div>
                  <input
                    id="motion-timing-slider"
                    data-testid="motion-timing-slider"
                    type="range"
                    min={260}
                    max={1400}
                    step={20}
                    value={durationMs}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setDurationMs(next);
                      onChangeHeroMotion({
                        ...heroMotion,
                        timingScale: Number((next / 780).toFixed(2)),
                      });
                    }}
                    onMouseUp={() => triggerAnimation()}
                    onTouchEnd={() => triggerAnimation()}
                    className="mt-2 w-full accent-[var(--te-berry)] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <label htmlFor="motion-exaggeration-slider" className="font-semibold text-[var(--te-ink)]">
                      Exaggeration Gain
                    </label>
                    <span className="font-mono-tech tabular-nums text-[var(--te-berry)]">
                      {exaggeration.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="motion-exaggeration-slider"
                    data-testid="motion-exaggeration-slider"
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    value={exaggeration}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setExaggeration(next);
                      onChangeHeroMotion({
                        ...heroMotion,
                        exaggeration: next,
                      });
                    }}
                    onMouseUp={() => triggerAnimation()}
                    onTouchEnd={() => triggerAnimation()}
                    className="mt-2 w-full accent-[var(--te-berry)] cursor-pointer"
                  />
                </div>
              </div>

              {/* Active Principle Physical Note */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--te-border)] pt-4 text-[13px] text-[var(--te-muted-ink)]">
                <p className="max-w-[540px] leading-relaxed">{activeSpec.summary}</p>
                <span className="font-mono-tech text-[11.5px] tabular-nums text-[var(--te-ink)]">
                  Stretch ratio {squashPreview.scaleX} × {squashPreview.scaleY}
                </span>
              </div>
            </div>
          </div>

          {/* Right Zone: All 10 Interactive Principle Selectors */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-4">
              <div className="flex items-center justify-between px-2 pb-3 text-[12px] text-[var(--te-muted-ink)]">
                <span className="font-semibold text-[var(--te-ink)]">
                  All 10 Motion Principles
                </span>
                <span className="font-mono-tech">Select to animate</span>
              </div>

              <div className="space-y-1.5" role="listbox" aria-label="10 animation principles">
                {MOTION_PRINCIPLES.map((spec) => {
                  const selected = spec.id === activeId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      data-testid={`principle-btn-${spec.id}`}
                      onClick={() => selectPrinciple(spec)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--te-berry)] bg-[var(--te-alt-section)] text-[var(--te-ink)]'
                          : 'border-transparent hover:bg-[var(--te-paper)] text-[var(--te-ink)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-baseline gap-2.5">
                        <span
                          className={`font-mono-tech shrink-0 text-[12px] font-semibold tabular-nums ${
                            selected ? 'text-[var(--te-berry)]' : 'text-[var(--te-muted-ink)]'
                          }`}
                        >
                          {spec.index}.
                        </span>
                        <span className="text-[13.5px] font-semibold leading-snug">
                          {spec.name}
                        </span>
                      </span>
                      <span className="font-mono-tech hidden shrink-0 pt-0.5 text-[10.5px] text-[var(--te-muted-ink)] xl:inline whitespace-nowrap">
                        {spec.physicalCue}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
