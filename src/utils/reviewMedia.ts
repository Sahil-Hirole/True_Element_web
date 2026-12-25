import type { FlexCarouselItem } from '../types/flex-carousel.d.ts';

export type ReviewMediaType = 'image' | 'video';

export interface ReviewMediaItem extends FlexCarouselItem {
  id: string;
  mediaType: ReviewMediaType;
  videoSrc?: string;
  title: string;
  subtitle: string;
  alt: string;
}

export function buildPosterSvgFallback(title: string, subtitle: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 46);
  const safeSub = subtitle.replace(/[<>&"']/g, '').slice(0, 28);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><rect width="600" height="800" fill="#1e1619"/><rect x="28" y="28" width="544" height="744" rx="28" fill="none" stroke="#a83a5a" stroke-width="3" opacity="0.55"/><circle cx="300" cy="360" r="52" fill="#a83a5a"/><polygon points="286,336 286,384 328,360" fill="#ffffff"/><text x="300" y="470" text-anchor="middle" fill="#f5ede7" font-family="system-ui,sans-serif" font-size="22" font-weight="700">${safeSub}</text><text x="300" y="512" text-anchor="middle" fill="#d9c6c0" font-family="system-ui,sans-serif" font-size="18">${safeTitle}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const REVIEW_MEDIA_ITEMS: ReviewMediaItem[] = [
  {
    id: 'reel-1',
    mediaType: 'video',
    src: '/media/video_1-poster.jpg',
    videoSrc: '/media/video_1.mp4',
    alt: '28g High Protein Oats Dark Chocolate bowl reel',
    title: 'Baking & morning match',
    subtitle: 'Community Reel',
  },
  {
    id: 'reel-2',
    mediaType: 'video',
    src: '/media/video_2-poster.jpg',
    videoSrc: '/media/video_2.mp4',
    alt: 'Layered glass mug of festive chia pudding with strawberries and True Elements chia seeds',
    title: 'Festive chia pudding with True Elements chia seeds',
    subtitle: 'Creator Recipe',
  },
  {
    id: 'reel-3',
    mediaType: 'video',
    src: '/media/video_3-poster.jpg',
    videoSrc: '/media/video_3.mp4',
    alt: 'Community event taste test for True Elements Millet Namkeen',
    title: '“Bahut chatpata, mazedaar aur behtareen” — Millet Namkeen',
    subtitle: 'Taste Test',
  },
  {
    id: 'reel-4',
    mediaType: 'video',
    src: '/media/video_4-poster.jpg',
    videoSrc: '/media/video_4.mp4',
    alt: 'Protein gift box for gym and daily prep Rakhi Edition',
    title: 'Protein gift box for gym & daily prep',
    subtitle: 'Rakhi Edition',
  },
  {
    id: 'reel-5',
    mediaType: 'video',
    src: '/media/video_5-poster.jpg',
    videoSrc: '/media/video_5.mp4',
    alt: 'Overnight oats prepped for early college mornings',
    title: 'Overnight oats prepped for early college mornings',
    subtitle: 'Night Routine',
  },
  {
    id: 'photo-1',
    mediaType: 'image',
    src: '/media/review-morning-mood.png',
    alt: 'Couple waking up in good spirits for morning breakfast',
    title: '“Waking up next to... they’re in a good mood.”',
    subtitle: 'Morning Mood',
  },
  {
    id: 'photo-2',
    mediaType: 'image',
    src: '/media/review-pumpkin-seeds.png',
    alt: 'Winter hair care feature with True Elements Pumpkin Raw Seeds',
    title: 'Winter hair care with Pumpkin Raw Seeds',
    subtitle: 'Zinc & Protein',
  },
  {
    id: 'photo-3',
    mediaType: 'image',
    src: '/media/review-chia-seeds.png',
    alt: 'True Elements Chia Raw Seeds for gut-friendly mornings',
    title: 'Chia Raw Seeds for gut-friendly mornings',
    subtitle: 'Fibre Support',
  },
  {
    id: 'photo-4',
    mediaType: 'image',
    src: '/media/review-granola-bowl.png',
    alt: 'True Elements Granola morning bowl drizzle',
    title: '“Some mornings are just... on your side”',
    subtitle: 'Granola Bowl',
  },
];

export function shouldOpenVideoModal(item: FlexCarouselItem | undefined): item is ReviewMediaItem {
  return Boolean(item && item.mediaType === 'video' && typeof item.videoSrc === 'string' && item.videoSrc.length > 0);
}

export function getReviewMediaCounts(items: readonly ReviewMediaItem[]): {
  total: number;
  videos: number;
  photos: number;
} {
  let videos = 0;
  let photos = 0;
  for (const item of items) {
    if (item.mediaType === 'video') videos += 1;
    else photos += 1;
  }
  return { total: items.length, videos, photos };
}
