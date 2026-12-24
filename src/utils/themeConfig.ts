export type StoreThemeId = 'ruby-berry' | 'dark-choco' | 'peach-oats' | 'super-seeds';

export interface StoreThemePreset {
  id: StoreThemeId;
  label: string;
  swatchHex: string;
  isDark: boolean;
  paperHex: string;
  surfaceHex: string;
  altSectionHex: string;
  inkHex: string;
  mutedInkHex: string;
  accentHex: string;
  accentContrastHex: string;
  blushBgHex: string;
  stripBgHex: string;
  stripTextHex: string;
  borderHex: string;
  heroSlideIndex?: number;
}

export const STORE_THEMES: Record<StoreThemeId, StoreThemePreset> = {
  'ruby-berry': {
    id: 'ruby-berry',
    label: 'Ruby Berry',
    swatchHex: '#a83a5a',
    isDark: false,
    paperHex: '#faf8f6',
    surfaceHex: '#ffffff',
    altSectionHex: '#f4efe9',
    inkHex: '#1e1619',
    mutedInkHex: 'rgba(30, 22, 25, 0.68)',
    accentHex: '#a83a5a',
    accentContrastHex: '#ffffff',
    blushBgHex: '#e4c3c8',
    stripBgHex: '#2d1720',
    stripTextHex: '#fff4f7',
    borderHex: 'rgba(30, 22, 25, 0.12)',
    heroSlideIndex: 0,
  },
  'dark-choco': {
    id: 'dark-choco',
    label: 'Dark Choco',
    swatchHex: '#5a3829',
    isDark: true,
    paperHex: '#16110f',
    surfaceHex: '#221a17',
    altSectionHex: '#1b1412',
    inkHex: '#f5ece5',
    mutedInkHex: 'rgba(245, 236, 229, 0.72)',
    accentHex: '#d99152',
    accentContrastHex: '#16110f',
    blushBgHex: '#2a1d19',
    stripBgHex: '#0d0908',
    stripTextHex: '#f3d8bf',
    borderHex: 'rgba(245, 236, 229, 0.14)',
    heroSlideIndex: 1,
  },
  'peach-oats': {
    id: 'peach-oats',
    label: 'Peach Oats',
    swatchHex: '#c87347',
    isDark: false,
    paperHex: '#fdf8f3',
    surfaceHex: '#ffffff',
    altSectionHex: '#f6ede3',
    inkHex: '#2b160c',
    mutedInkHex: 'rgba(43, 22, 12, 0.7)',
    accentHex: '#b85c34',
    accentContrastHex: '#ffffff',
    blushBgHex: '#f0d6c3',
    stripBgHex: '#3c2114',
    stripTextHex: '#fff4ea',
    borderHex: 'rgba(43, 22, 12, 0.12)',
    heroSlideIndex: 1,
  },
  'super-seeds': {
    id: 'super-seeds',
    label: 'Super Seeds',
    swatchHex: '#6c5a99',
    isDark: false,
    paperHex: '#f7f5fb',
    surfaceHex: '#ffffff',
    altSectionHex: '#eeebf6',
    inkHex: '#1c1728',
    mutedInkHex: 'rgba(28, 23, 40, 0.68)',
    accentHex: '#6c5a99',
    accentContrastHex: '#ffffff',
    blushBgHex: '#dfd7f0',
    stripBgHex: '#281f3d',
    stripTextHex: '#f3ecff',
    borderHex: 'rgba(28, 23, 40, 0.12)',
    heroSlideIndex: 2,
  },
};

export const STORE_THEME_LIST: StoreThemePreset[] = Object.values(STORE_THEMES);

export function sanitizeStoreThemeId(raw: unknown): StoreThemeId {
  if (typeof raw === 'string' && raw in STORE_THEMES) {
    return raw as StoreThemeId;
  }
  return 'ruby-berry';
}
