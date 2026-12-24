export type MotionPrincipleId =
  | 'squash-stretch'
  | 'anticipation'
  | 'staging'
  | 'straight-pose'
  | 'follow-through'
  | 'slow-in-out'
  | 'arcs'
  | 'secondary-action'
  | 'timing'
  | 'exaggeration';

export type InterpolationMode = 'pose-to-pose' | 'straight-ahead';

export interface MotionPrincipleSpec {
  id: MotionPrincipleId;
  index: string;
  name: string;
  summary: string;
  physicalCue: string;
  defaultDurationMs: number;
  defaultExaggeration: number;
  defaultMode: InterpolationMode;
}

export interface MotionRigConfig {
  principle: MotionPrincipleId;
  durationMs: number;
  exaggeration: number;
  mode: InterpolationMode;
}

export const MOTION_PRINCIPLES: MotionPrincipleSpec[] = [
  {
    id: 'squash-stretch',
    index: '01',
    name: 'Squash and stretch',
    summary:
      'Preserves total bowl volume on impact: vertical stretch narrows width on launch, then flattening widens the rim as it lands.',
    physicalCue: 'scaleX × scaleY ≈ 1.00',
    defaultDurationMs: 780,
    defaultExaggeration: 1.15,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'anticipation',
    index: '02',
    name: 'Anticipation',
    summary:
      'Pulls the bowl down into a subtle crouch and counter-tilt before springing upward so the user senses stored weight.',
    physicalCue: 'Coiled pre-launch wind-up',
    defaultDurationMs: 840,
    defaultExaggeration: 1.1,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'staging',
    index: '03',
    name: 'Staging',
    summary:
      'Dims surrounding pantry elements and focuses a warm radial spotlight behind the hero bowl so attention lands cleanly.',
    physicalCue: '1 focal anchor · dimmed backdrop',
    defaultDurationMs: 720,
    defaultExaggeration: 1.0,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'straight-pose',
    index: '04',
    name: 'Straight ahead action and pose to pose',
    summary:
      'Switch between crisp Pose-to-Pose key stances and continuous Straight-Ahead sampled curves across the 20ms timeline.',
    physicalCue: 'Dual timeline solver',
    defaultDurationMs: 920,
    defaultExaggeration: 1.05,
    defaultMode: 'straight-ahead',
  },
  {
    id: 'follow-through',
    index: '05',
    name: 'Follow through and overlapping action',
    summary:
      'Floating pumpkin seeds, berry garnish, and typography trail behind the main bowl by 90–180ms and settle independently.',
    physicalCue: 'Staggered +90ms / +170ms lag',
    defaultDurationMs: 900,
    defaultExaggeration: 1.15,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'slow-in-out',
    index: '06',
    name: 'Slow in and slow out',
    summary:
      'Clusters frames smoothly at departure and arrival while gliding fastest through the middle of the path.',
    physicalCue: 'cubic-bezier(0.22, 1, 0.36, 1)',
    defaultDurationMs: 880,
    defaultExaggeration: 1.0,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'arcs',
    index: '07',
    name: 'Arcs',
    summary:
      'Guides bowl tosses and seed trajectories along natural parabolic curves rather than stiff straight-line translations.',
    physicalCue: 'y = -4h · p · (1 - p)',
    defaultDurationMs: 860,
    defaultExaggeration: 1.15,
    defaultMode: 'straight-ahead',
  },
  {
    id: 'secondary-action',
    index: '08',
    name: 'Secondary action',
    summary:
      'Triggers subtle roasted seed hops and a gentle impact ripple shadow ring to reinforce the main bowl drop without distraction.',
    physicalCue: 'Supporting seed & shadow accent',
    defaultDurationMs: 820,
    defaultExaggeration: 1.1,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'timing',
    index: '09',
    name: 'Timing',
    summary:
      'Controls perceived mass and energy: fast 260ms spacing feels light and crisp; slower 1200ms spacing feels dense and syrupy.',
    physicalCue: '260ms crisp ↔ 1200ms heavy',
    defaultDurationMs: 520,
    defaultExaggeration: 1.0,
    defaultMode: 'pose-to-pose',
  },
  {
    id: 'exaggeration',
    index: '10',
    name: 'Exaggeration',
    summary:
      'Amplifies lean angles, squash ratios, arc height, and rebound overshoot beyond strict realism so motion reads instantaneously.',
    physicalCue: '0.5× subtle → 1.8× bold',
    defaultDurationMs: 780,
    defaultExaggeration: 1.55,
    defaultMode: 'pose-to-pose',
  },
];

/**
 * Volume-preserving squash & stretch ratio: scaleX * scaleY === 1.
 */
export function computeVolumePreservingScale(
  stretchY: number,
  exaggeration = 1,
): { scaleX: number; scaleY: number } {
  const safeEx = Math.max(0.4, Math.min(2, exaggeration));
  const deltaY = (stretchY - 1) * safeEx;
  const scaleY = Math.max(0.55, Math.min(1.65, 1 + deltaY));
  const scaleX = Number((1 / scaleY).toFixed(4));
  return {
    scaleX,
    scaleY: Number(scaleY.toFixed(4)),
  };
}

/**
 * Parabolic arc displacement helper: peaks at p = 0.5 with -arcHeight.
 */
export function computeParabolicArcPoint(
  p: number,
  spanX: number,
  arcHeight: number,
): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, p));
  const x = (clamped - 0.5) * spanX;
  const y = -4 * arcHeight * clamped * (1 - clamped);
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

/**
 * Smooth slow-in / slow-out curve (cubic ease-in-out).
 */
export function slowInSlowOut(p: number): number {
  const t = Math.max(0, Math.min(1, p));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Build primary bowl keyframes (WAAPI-ready) for any of the 10 principles.
 */
export function buildPrincipleBowlKeyframes(config: MotionRigConfig): Keyframe[] {
  const ex = Math.max(0.5, Math.min(1.85, config.exaggeration));
  const { principle, mode } = config;

  if (principle === 'squash-stretch') {
    const stretch = computeVolumePreservingScale(1.22, ex);
    const squash = computeVolumePreservingScale(0.78, ex);
    return [
      { transform: 'translate3d(0, -110px, 0) scale(0.96, 1.04)', offset: 0 },
      {
        transform: `translate3d(0, -34px, 0) scale(${stretch.scaleX}, ${stretch.scaleY})`,
        offset: 0.36,
      },
      {
        transform: `translate3d(0, 10px, 0) scale(${squash.scaleX}, ${squash.scaleY})`,
        offset: 0.58,
      },
      {
        transform: `translate3d(0, -10px, 0) scale(${(1 / (1 + 0.08 * ex)).toFixed(3)}, ${(1 + 0.08 * ex).toFixed(3)})`,
        offset: 0.78,
      },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', offset: 1 },
    ];
  }

  if (principle === 'anticipation') {
    const crouch = computeVolumePreservingScale(0.84, ex);
    return [
      { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1, 1)', offset: 0 },
      {
        transform: `translate3d(${(-12 * ex).toFixed(1)}px, ${(18 * ex).toFixed(1)}px, 0) rotate(${(-9 * ex).toFixed(1)}deg) scale(${crouch.scaleX}, ${crouch.scaleY})`,
        offset: 0.32,
      },
      {
        transform: `translate3d(${(14 * ex).toFixed(1)}px, ${(-68 * ex).toFixed(1)}px, 0) rotate(${(8 * ex).toFixed(1)}deg) scale(0.93, 1.08)`,
        offset: 0.62,
      },
      { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1, 1)', offset: 1 },
    ];
  }

  if (principle === 'staging') {
    return [
      { transform: 'translate3d(0, 14px, 0) scale(0.92)', opacity: 0.75, offset: 0 },
      {
        transform: `translate3d(0, ${(-14 * ex).toFixed(1)}px, 0) scale(${(1 + 0.1 * ex).toFixed(3)})`,
        opacity: 1,
        offset: 0.5,
      },
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, offset: 1 },
    ];
  }

  if (principle === 'straight-pose') {
    if (mode === 'pose-to-pose') {
      return [
        { transform: 'translate3d(-72px, 0, 0) rotate(-10deg)', offset: 0 },
        { transform: 'translate3d(-72px, 0, 0) rotate(-10deg)', offset: 0.25 },
        { transform: `translate3d(0, ${(-32 * ex).toFixed(1)}px, 0) rotate(0deg)`, offset: 0.5 },
        { transform: 'translate3d(72px, 0, 0) rotate(10deg)', offset: 0.75 },
        { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 1 },
      ];
    }
    const steps = 16;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const x = Math.sin(p * Math.PI * 2) * 76;
      const y = -Math.abs(Math.sin(p * Math.PI * 2)) * 28 * ex;
      const rot = Math.cos(p * Math.PI * 2) * 11 * ex;
      frames.push({
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`,
        offset: p,
      });
    }
    return frames;
  }

  if (principle === 'arcs') {
    const steps = mode === 'pose-to-pose' ? 6 : 16;
    const frames: Keyframe[] = [];
    const span = 180;
    const height = 84 * ex;
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const eased = slowInSlowOut(p);
      const pt = computeParabolicArcPoint(eased, span, height);
      const rot = -14 * (1 - eased) + 10 * eased;
      frames.push({
        transform: `translate3d(${pt.x}px, ${pt.y}px, 0) rotate(${rot.toFixed(1)}deg)`,
        offset: p,
      });
    }
    return frames;
  }

  if (principle === 'slow-in-out') {
    const steps = 16;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const eased = slowInSlowOut(p);
      const x = -92 + eased * 184;
      frames.push({
        transform: `translate3d(${x.toFixed(1)}px, 0, 0) rotate(${((-8 + eased * 16) * ex).toFixed(1)}deg)`,
        offset: p,
      });
    }
    return frames;
  }

  if (principle === 'exaggeration') {
    const squash = computeVolumePreservingScale(0.72, ex);
    const stretch = computeVolumePreservingScale(1.26, ex);
    return [
      { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1, 1)', offset: 0 },
      {
        transform: `translate3d(${(-18 * ex).toFixed(1)}px, ${(16 * ex).toFixed(1)}px, 0) rotate(${(-14 * ex).toFixed(1)}deg) scale(${squash.scaleX}, ${squash.scaleY})`,
        offset: 0.25,
      },
      {
        transform: `translate3d(${(16 * ex).toFixed(1)}px, ${(-84 * ex).toFixed(1)}px, 0) rotate(${(16 * ex).toFixed(1)}deg) scale(${stretch.scaleX}, ${stretch.scaleY})`,
        offset: 0.56,
      },
      {
        transform: `translate3d(0, ${(12 * ex).toFixed(1)}px, 0) rotate(${(-5 * ex).toFixed(1)}deg) scale(${squash.scaleX}, ${squash.scaleY})`,
        offset: 0.78,
      },
      { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1, 1)', offset: 1 },
    ];
  }

  // follow-through, secondary-action, timing
  const lift = principle === 'timing' ? 68 * ex : 54 * ex;
  return [
    { transform: 'translate3d(-44px, 0, 0) rotate(-8deg)', offset: 0 },
    {
      transform: `translate3d(18px, ${(-lift).toFixed(1)}px, 0) rotate(${(10 * ex).toFixed(1)}deg)`,
      offset: 0.45,
    },
    {
      transform: `translate3d(6px, ${(8 * ex).toFixed(1)}px, 0) rotate(${(-3 * ex).toFixed(1)}deg)`,
      offset: 0.74,
    },
    { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 1 },
  ];
}
