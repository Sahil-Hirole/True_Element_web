import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import FlexCarouselRaw from './FlexCarousel.jsx';
import type { FlexCarouselProps } from '../types/flex-carousel.d.ts';
import {
  REVIEW_MEDIA_ITEMS,
  buildPosterSvgFallback,
  getReviewMediaCounts,
  shouldOpenVideoModal,
  type ReviewMediaItem,
} from '../utils/reviewMedia.ts';

const FlexCarousel = FlexCarouselRaw as ComponentType<FlexCarouselProps>;

export const REVIEW_ITEMS = REVIEW_MEDIA_ITEMS;

function checkWebGL2(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class CarouselErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function PlayIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 2.75a.75.75 0 0 1 1.14-.64l8.25 5a.75.75 0 0 1 0 1.28l-8.25 5A.75.75 0 0 1 4 12.75V2.75Z" />
    </svg>
  );
}

function PhotoIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="3" width="12" height="10" rx="2" />
      <circle cx="5.75" cy="6.5" r="1.15" fill="currentColor" stroke="none" />
      <path d="m3.5 11.2 3-3 2.3 2.3 1.7-1.7 2 2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
    </svg>
  );
}

function MediaTypeBadge({ mediaType }: { mediaType: ReviewMediaItem['mediaType'] }) {
  const isVideo = mediaType === 'video';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${
        isVideo
          ? 'bg-[#a83a5a] text-white'
          : 'border border-current/20 bg-black/5 text-current'
      }`}
    >
      {isVideo ? <PlayIcon className="h-3 w-3" /> : <PhotoIcon className="h-3 w-3" />}
      {isVideo ? 'Video' : 'Photo'}
    </span>
  );
}

function ReviewsFallbackGrid({
  onSelectMedia,
}: {
  onSelectMedia: (item: ReviewMediaItem) => void;
}) {
  return (
    <div
      data-testid="reviews-fallback-grid"
      className="mx-auto grid max-w-[1280px] grid-cols-1 gap-4 px-5 py-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {REVIEW_MEDIA_ITEMS.map((item) => {
        const isVideo = item.mediaType === 'video';
        return (
          <article
            key={item.id}
            className="flex flex-col overflow-hidden rounded-2xl border p-4 shadow-sm"
            style={{
              backgroundColor: 'var(--te-surface)',
              borderColor: 'var(--te-border)',
            }}
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-black/5">
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.dataset.fallbackApplied) return;
                  target.dataset.fallbackApplied = '1';
                  target.src = buildPosterSvgFallback(item.title, item.subtitle);
                }}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-3 top-3">
                <MediaTypeBadge mediaType={item.mediaType} />
              </div>
            </div>
            <p
              className="mt-4 text-[15px] font-medium leading-snug"
              style={{ color: 'var(--te-ink)' }}
            >
              {item.title}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[13px]" style={{ color: 'var(--te-muted-ink)' }}>
                {item.subtitle}
              </p>
              <button
                type="button"
                onClick={() => onSelectMedia(item)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: isVideo ? '#a83a5a' : 'rgba(30, 22, 25, 0.08)',
                  color: isVideo ? '#ffffff' : 'var(--te-ink)',
                }}
              >
                {isVideo ? (
                  <>
                    <PlayIcon className="h-3 w-3" />
                    Watch Reel
                  </>
                ) : (
                  'View Post'
                )}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function CustomerReviews() {
  const [webgl2Supported, setWebgl2Supported] = useState<boolean>(false);
  const [checked, setChecked] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeVideo, setActiveVideo] = useState<ReviewMediaItem | null>(null);
  const [activePhoto, setActivePhoto] = useState<ReviewMediaItem | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const counts = getReviewMediaCounts(REVIEW_MEDIA_ITEMS);

  useEffect(() => {
    setWebgl2Supported(checkWebGL2());
    setChecked(true);
  }, []);

  const stopVideoElement = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.pause();
    vid.removeAttribute('src');
    vid.load();
  }, []);

  const closeModal = useCallback(() => {
    stopVideoElement();
    setActiveVideo(null);
    setActivePhoto(null);
  }, [stopVideoElement]);

  useEffect(() => {
    if (!activeVideo && !activePhoto) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeVideo, activePhoto, closeModal]);

  useEffect(() => {
    return () => {
      stopVideoElement();
    };
  }, [stopVideoElement]);

  const openMediaItem = useCallback((item: ReviewMediaItem) => {
    if (shouldOpenVideoModal(item)) {
      setActivePhoto(null);
      setActiveVideo(item);
      return;
    }
    setActiveVideo(null);
    setActivePhoto(item);
  }, []);

  const activeItem = REVIEW_MEDIA_ITEMS[activeIndex] ?? REVIEW_MEDIA_ITEMS[0];
  const modalItem = activeVideo ?? activePhoto;
  const isModalOpen = Boolean(modalItem);

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="relative overflow-hidden py-16 md:py-20"
      style={{
        backgroundColor: 'var(--te-alt-section)',
        color: 'var(--te-ink)',
      }}
    >
      <div className="mx-auto max-w-[1280px] px-5 text-center md:px-10">
        <p
          className="font-mono-tech text-[11px] uppercase tracking-[0.16em]"
          style={{ color: 'var(--te-muted-ink)' }}
        >
          Verified Kitchen Stories · {counts.videos} Reels &amp; {counts.photos} Posts
        </p>
        <h2
          id="reviews-heading"
          className="mt-2 text-[32px] font-extrabold tracking-tight md:text-[44px]"
          style={{ textWrap: 'balance' }}
        >
          Loved by our community
        </h2>
        <p
          className="mx-auto mt-2 max-w-[540px] text-[14px] md:text-[15px]"
          style={{ color: 'var(--te-muted-ink)' }}
        >
          Drag, scroll, or click any centered card to watch community reels or inspect
          daily True Elements rituals.
        </p>
      </div>

      <div className="mt-8">
        {!checked || webgl2Supported ? (
          <CarouselErrorBoundary fallback={<ReviewsFallbackGrid onSelectMedia={openMediaItem} />}>
            <div
              data-testid="reviews-carousel-stage"
              style={{ width: '100%', height: '560px', position: 'relative' }}
            >
              {checked && (
                <FlexCarousel
                  items={REVIEW_MEDIA_ITEMS}
                  preset="liquid"
                  intro="rise"
                  fit="portrait"
                  cardHeight={0.5}
                  gap={16}
                  radius={12}
                  squeeze={0.2}
                  focusOnClick={activeItem.mediaType !== 'video'}
                  autoplay={!isModalOpen}
                  interval={4.5}
                  captions
                  onChange={(index) => setActiveIndex(index)}
                  onSelect={(_index, item) => {
                    if (shouldOpenVideoModal(item)) {
                      openMediaItem(item);
                    }
                  }}
                />
              )}
            </div>
          </CarouselErrorBoundary>
        ) : (
          <ReviewsFallbackGrid onSelectMedia={openMediaItem} />
        )}
      </div>

      {/* Active item media indicator & action bar */}
      <div
        data-testid="active-review-bar"
        className="mx-auto mt-2 flex max-w-[780px] flex-wrap items-center justify-center gap-3 px-5 text-center"
      >
        <MediaTypeBadge mediaType={activeItem.mediaType} />
        <span className="text-[13px] font-medium" style={{ color: 'var(--te-ink)' }}>
          {activeItem.subtitle}
        </span>
        <span
          className="font-mono-tech text-[12px]"
          style={{ color: 'var(--te-muted-ink)' }}
        >
          {String(activeIndex + 1).padStart(2, '0')} /{' '}
          {String(REVIEW_MEDIA_ITEMS.length).padStart(2, '0')}
        </span>
        {activeItem.mediaType === 'video' ? (
          <button
            type="button"
            data-testid="active-watch-reel-btn"
            onClick={() => openMediaItem(activeItem)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#a83a5a] px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-sm transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a83a5a]"
          >
            <PlayIcon className="h-3.5 w-3.5" />
            Watch Reel
          </button>
        ) : (
          <button
            type="button"
            data-testid="active-view-photo-btn"
            onClick={() => openMediaItem(activeItem)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors hover:bg-black/5"
            style={{
              borderColor: 'var(--te-border)',
              color: 'var(--te-ink)',
            }}
          >
            <PhotoIcon className="h-3.5 w-3.5" />
            View Full Post
          </button>
        )}
      </div>

      {/* Compact accessible strip of all 5 reels and 4 photos */}
      <div className="mx-auto mt-8 max-w-[1280px] px-5 md:px-10">
        <div
          role="list"
          aria-label="Community reels and review posts"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9"
        >
          {REVIEW_MEDIA_ITEMS.map((item, idx) => {
            const isVideo = item.mediaType === 'video';
            const isCurrent = idx === activeIndex;
            return (
              <div key={item.id} role="listitem">
                <button
                  type="button"
                  data-testid={`review-strip-${item.id}`}
                  onClick={() => openMediaItem(item)}
                  aria-label={`${isVideo ? 'Watch Reel' : 'View Photo'}: ${item.title}`}
                  className={`group flex h-full w-full flex-col overflow-hidden rounded-xl border text-left transition-all hover:-translate-y-0.5 ${
                    isCurrent ? 'ring-2 ring-[#a83a5a]' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--te-surface)',
                    borderColor: 'var(--te-border)',
                  }}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-black/10">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (target.dataset.fallbackApplied) return;
                        target.dataset.fallbackApplied = '1';
                        target.src = buildPosterSvgFallback(item.title, item.subtitle);
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1">
                      <MediaTypeBadge mediaType={item.mediaType} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-2.5">
                    <p
                      className="line-clamp-2 text-[12px] font-semibold leading-snug"
                      style={{ color: 'var(--te-ink)' }}
                    >
                      {item.subtitle}
                    </p>
                    <p
                      className="mt-1 line-clamp-2 text-[11px] leading-tight"
                      style={{ color: 'var(--te-muted-ink)' }}
                    >
                      {item.title}
                    </p>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Video & Photo Lightbox Modal */}
      {modalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          data-testid="review-media-modal"
          onClick={closeModal}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-[460px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#1e1619] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <MediaTypeBadge mediaType={modalItem.mediaType} />
                <span className="truncate text-[13px] font-medium text-white/80">
                  {modalItem.subtitle}
                </span>
              </div>
              <button
                type="button"
                autoFocus
                data-testid="close-review-modal-btn"
                aria-label="Close media modal"
                onClick={closeModal}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="relative flex items-center justify-center bg-black p-2">
              {activeVideo && activeVideo.videoSrc ? (
                <video
                  ref={videoRef}
                  key={activeVideo.id}
                  data-testid="review-modal-video"
                  controls
                  autoPlay
                  playsInline
                  muted={false}
                  poster={activeVideo.src}
                  src={activeVideo.videoSrc}
                  className="max-h-[72vh] w-full rounded-xl bg-black object-contain"
                />
              ) : (
                <img
                  src={modalItem.src}
                  alt={modalItem.alt}
                  className="max-h-[72vh] w-full rounded-xl object-contain"
                />
              )}
            </div>

            <div className="px-4 py-3">
              <h3
                id="review-modal-title"
                className="text-[15px] font-semibold leading-snug text-white"
              >
                {modalItem.title}
              </h3>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
