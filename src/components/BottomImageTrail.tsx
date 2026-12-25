import type { ComponentType } from 'react';
import ImageTrailRaw from './ImageTrail.jsx';
import type { ImageTrailProps } from '../types/image-trail.d.ts';
import { TRAIL_IMAGES } from '../utils/trailMedia.ts';

const ImageTrail = ImageTrailRaw as ComponentType<ImageTrailProps>;

export default function BottomImageTrail() {
  return (
    <section
      id="trail"
      aria-label="Interactive fuel trail"
      className="relative z-0 w-full overflow-hidden border-t border-[var(--te-border)] px-4 py-12"
      style={{ backgroundColor: 'var(--te-alt-section)', color: 'var(--te-ink)' }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Move across the fuel trail</h2>
            <p className="text-sm opacity-75">
              Hover or drag across the canvas to spawn bowls and gym fuel.
            </p>
          </div>
          <a
            href="#reviews"
            className="rounded-full border border-[var(--te-border)] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
          >
            Back to reviews
          </a>
        </div>

        <div
          data-testid="image-trail-stage"
          className="relative h-[480px] w-full overflow-hidden rounded-2xl border border-[var(--te-border)]"
          style={{ backgroundColor: 'var(--te-surface)' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-5 z-[1] select-none opacity-60"
          >
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em]">
              True Elements Fuel Trail · Move cursor or drag
            </p>
          </div>
          <ImageTrail
            items={TRAIL_IMAGES}
            size={190}
            aspectRatio={1.1}
            radius={15}
            threshold={65}
            lifetime={0.65}
            appearScale={0}
            zoom={2.4}
            flash={0.6}
            exitScale={0.2}
            drift={0.25}
            rotation={8}
          />
        </div>
      </div>
    </section>
  );
}
