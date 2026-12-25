import type { Product } from '../data/catalog.ts';

export function buildProductPlaceholderSvg(
  title: string,
  packSize?: string,
  accentHex = '#a83a5a',
): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 32);
  const safePack = (packSize ?? '').replace(/[<>&"']/g, '').slice(0, 16);
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(accentHex) ? accentHex : '#a83a5a';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="#faf7f4"/><rect x="195" y="55" width="210" height="310" rx="22" fill="#1e1619"/><rect x="195" y="55" width="210" height="28" rx="12" fill="${safeColor}"/><text x="300" y="138" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="20" font-weight="700">True Elements</text><text x="300" y="218" text-anchor="middle" fill="#f5ede7" font-family="system-ui,sans-serif" font-size="16" font-weight="600">${safeTitle}</text><text x="300" y="255" text-anchor="middle" fill="#d9c6c0" font-family="monospace" font-size="14">${safePack}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function resolveProductImageSrc(
  product: Pick<Product, 'id' | 'imageUrl'>,
  hasManifestPhoto: boolean,
): string | undefined {
  if (typeof product.imageUrl === 'string' && product.imageUrl.trim().length > 0) {
    return product.imageUrl;
  }
  return hasManifestPhoto ? `/products/${product.id}.jpg` : undefined;
}
