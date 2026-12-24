import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MOTION_PRINCIPLES,
  buildPrincipleBowlKeyframes,
  computeParabolicArcPoint,
  computeVolumePreservingScale,
  slowInSlowOut,
} from './animationPrinciples.ts';

test('MOTION_PRINCIPLES defines all 10 required animation principles', () => {
  assert.equal(MOTION_PRINCIPLES.length, 10);
  const names = MOTION_PRINCIPLES.map((p) => p.name);
  assert.deepEqual(names, [
    'Squash and stretch',
    'Anticipation',
    'Staging',
    'Straight ahead action and pose to pose',
    'Follow through and overlapping action',
    'Slow in and slow out',
    'Arcs',
    'Secondary action',
    'Timing',
    'Exaggeration',
  ]);
});

test('computeVolumePreservingScale maintains area conservation scaleX * scaleY ≈ 1', () => {
  const stretched = computeVolumePreservingScale(1.25, 1.2);
  assert.ok(stretched.scaleY > 1);
  assert.ok(stretched.scaleX < 1);
  assert.ok(Math.abs(stretched.scaleX * stretched.scaleY - 1) < 0.01);

  const squashed = computeVolumePreservingScale(0.75, 1.2);
  assert.ok(squashed.scaleY < 1);
  assert.ok(squashed.scaleX > 1);
  assert.ok(Math.abs(squashed.scaleX * squashed.scaleY - 1) < 0.01);
});

test('computeParabolicArcPoint starts at (-span/2, 0), peaks at midpoint, and ends at (+span/2, 0)', () => {
  const start = computeParabolicArcPoint(0, 180, 80);
  const mid = computeParabolicArcPoint(0.5, 180, 80);
  const end = computeParabolicArcPoint(1, 180, 80);

  assert.equal(start.x, -90);
  assert.equal(start.y, 0);
  assert.equal(mid.x, 0);
  assert.equal(mid.y, -80);
  assert.equal(end.x, 90);
  assert.equal(end.y, 0);
});

test('slowInSlowOut is symmetric, bounded in [0, 1], and steeper at midpoint than ends', () => {
  assert.equal(slowInSlowOut(0), 0);
  assert.equal(slowInSlowOut(0.5), 0.5);
  assert.equal(slowInSlowOut(1), 1);

  const startDelta = slowInSlowOut(0.1) - slowInSlowOut(0);
  const midDelta = slowInSlowOut(0.55) - slowInSlowOut(0.45);
  assert.ok(midDelta > startDelta);
});

test('buildPrincipleBowlKeyframes produces valid WAAPI keyframes for every principle and mode', () => {
  for (const spec of MOTION_PRINCIPLES) {
    for (const mode of ['pose-to-pose', 'straight-ahead'] as const) {
      const frames = buildPrincipleBowlKeyframes({
        principle: spec.id,
        durationMs: spec.defaultDurationMs,
        exaggeration: spec.defaultExaggeration,
        mode,
      });
      assert.ok(frames.length >= 3);
      assert.equal(frames[0]?.offset, 0);
      assert.equal(frames[frames.length - 1]?.offset, 1);
    }
  }
});
