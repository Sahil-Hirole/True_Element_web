import { type Product } from '../data/catalog.ts';

export function downsampleFloat32(
  input: Float32Array,
  inputRate: number,
  targetRate = 16000,
): Float32Array {
  if (inputRate <= 0 || targetRate <= 0 || input.length === 0) {
    return new Float32Array(0);
  }
  if (inputRate === targetRate) {
    return input;
  }
  const ratio = inputRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(input.length - 1, low + 1);
    const frac = srcIdx - low;
    output[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return output;
}

export function pcmFloat32ToBase64(float32: Float32Array): string {
  const bytes = new Uint8Array(float32.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(i * 2, int16, true);
  }

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }

  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64PcmToFloat32(base64: string): Float32Array {
  if (!base64) return new Float32Array(0);

  let bytes: Uint8Array;
  if (typeof Buffer !== 'undefined') {
    bytes = new Uint8Array(Buffer.from(base64, 'base64'));
  } else {
    const binary = atob(base64);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
  }

  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

export function keywordSearchProducts(
  products: Product[],
  rawQuery: string,
): Array<{ product: Product; score: number }> {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return products.map((product) => ({ product, score: 1 }));
  }

  const tokens = query.split(/\s+/).filter(Boolean);
  return products
    .map((product) => {
      const haystack = [
        product.name,
        product.shortName,
        product.category,
        product.packSize,
        product.proteinHighlight,
        product.description,
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      if (haystack.includes(query)) score += 3;
      for (const token of tokens) {
        if (product.name.toLowerCase().includes(token)) score += 2.2;
        else if (product.proteinHighlight.toLowerCase().includes(token)) score += 1.6;
        else if (product.category.toLowerCase().includes(token)) score += 1.2;
        else if (haystack.includes(token)) score += 0.8;
      }
      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function decisionChoiceToCategory(
  choice: string,
): Product['category'] | 'All' {
  switch (choice) {
    case 'high_protein_muesli':
      return 'High Protein Muesli';
    case 'oats':
      return 'Oats';
    case 'super_seeds':
      return 'Super Seeds';
    case 'granola':
      return 'Granola';
    default:
      return 'All';
  }
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export const STARTER_PACKAGING_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540" width="800" height="540">
  <g id="backdrop" data-layer-name="Paper Backdrop">
    <rect x="0" y="0" width="800" height="540" rx="28" fill="#F8F3EE"/>
    <circle cx="650" cy="110" r="140" fill="#F2DCE2"/>
    <circle cx="150" cy="440" r="120" fill="#EDE4F5"/>
  </g>
  <g id="pouch-body" data-layer-name="Pouch Silhouette">
    <rect x="200" y="64" width="400" height="412" rx="28" fill="#A83A5A"/>
    <rect x="218" y="84" width="364" height="372" rx="20" fill="#C8577A"/>
    <rect x="218" y="84" width="364" height="54" rx="16" fill="#2D1720"/>
  </g>
  <g id="bowl-graphic" data-layer-name="Berry &amp; Seeds Bowl">
    <ellipse cx="400" cy="348" rx="112" ry="62" fill="#FFFDF9"/>
    <ellipse cx="400" cy="342" rx="94" ry="48" fill="#E4C3C8"/>
    <circle cx="362" cy="332" r="14" fill="#8C1D40"/>
    <circle cx="394" cy="322" r="16" fill="#A83A5A"/>
    <circle cx="430" cy="334" r="14" fill="#6C5A99"/>
    <circle cx="412" cy="348" r="11" fill="#D99838"/>
    <circle cx="378" cy="350" r="10" fill="#3F6A4D"/>
  </g>
  <g id="brand-copy" data-layer-name="Label Typography">
    <text x="400" y="117" text-anchor="middle" fill="#FFD3DF" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="3">TRUE ELEMENTS</text>
    <text x="400" y="204" text-anchor="middle" fill="#FFFFFF" font-family="serif" font-size="30" font-weight="700">High Protein Muesli</text>
    <text x="400" y="238" text-anchor="middle" fill="#FFE8F0" font-family="sans-serif" font-size="16" font-weight="600">Fruits, Nuts &amp; 7-in-1 Super Seeds</text>
    <text x="400" y="440" text-anchor="middle" fill="#FFFFFF" font-family="monospace" font-size="15" font-weight="700">NET WT 400G · NO ADDED SUGAR</text>
  </g>
</svg>`;
