import type { Product } from '../data/catalog.ts';

export type RecipeCategory = 'shake' | 'juice';
export type LiquidBaseId =
  | 'pomegranate-juice'
  | 'valencia-orange-juice'
  | 'green-apple-mint'
  | 'almond-milk'
  | 'soy-milk'
  | 'coconut-water';

export type ProteinBoosterId =
  | 'none'
  | 'watermelon-seeds'
  | 'pumpkin-seeds'
  | 'flax-seeds'
  | 'super-seeds-7';

export type SweetenerOptionId =
  | 'unsweetened'
  | 'raw-honey'
  | 'medjool-dates'
  | 'cocoa-cinnamon';

export type TextureStyleId = 'light-juice' | 'thick-shake';

export interface RecipeIngredientRow {
  item: string;
  amount: string;
  isTrueElements?: boolean;
}

export interface ShakeOrJuiceRecipe {
  id: string;
  title: string;
  category: RecipeCategory;
  tagline: string;
  prepTime: string;
  yield: string;
  baseProteinGrams: number;
  baseCalories: number;
  accentHex: string;
  defaultLiquidId: LiquidBaseId;
  defaultBoosterId: ProteinBoosterId;
  defaultSweetenerId: SweetenerOptionId;
  defaultTextureId: TextureStyleId;
  bundleProductIds: string[];
  coreIngredients: RecipeIngredientRow[];
  baseSteps: string[];
}

export interface LiquidBaseOption {
  id: LiquidBaseId;
  label: string;
  amount: string;
  extraProteinGrams: number;
  extraCalories: number;
  blendNote: string;
}

export interface ProteinBoosterOption {
  id: ProteinBoosterId;
  label: string;
  amount: string;
  productId?: string;
  extraProteinGrams: number;
  extraCalories: number;
}

export interface SweetenerOption {
  id: SweetenerOptionId;
  label: string;
  amount: string;
  extraCalories: number;
}

export const LIQUID_BASE_OPTIONS: LiquidBaseOption[] = [
  {
    id: 'pomegranate-juice',
    label: 'Cold-Pressed Pomegranate Juice',
    amount: '240 ml',
    extraProteinGrams: 1,
    extraCalories: 120,
    blendNote: 'Rich polyphenol juice base for antioxidant recovery.',
  },
  {
    id: 'valencia-orange-juice',
    label: 'Fresh Valencia Orange Juice',
    amount: '240 ml',
    extraProteinGrams: 2,
    extraCalories: 110,
    blendNote: 'Bright vitamin-C citrus base that pairs cleanly with soaked oats.',
  },
  {
    id: 'green-apple-mint',
    label: 'Green Apple & Mint Cold Juice',
    amount: '240 ml',
    extraProteinGrams: 1,
    extraCalories: 95,
    blendNote: 'Crisp orchard juice with garden mint cooling finish.',
  },
  {
    id: 'almond-milk',
    label: 'Unsweetened Almond Milk',
    amount: '250 ml',
    extraProteinGrams: 2,
    extraCalories: 40,
    blendNote: 'Light nutty creaminess for everyday shakes.',
  },
  {
    id: 'soy-milk',
    label: 'Unsweetened High-Protein Soy Milk',
    amount: '250 ml',
    extraProteinGrams: 8,
    extraCalories: 95,
    blendNote: 'Boosts complete plant protein by +8g per tall glass.',
  },
  {
    id: 'coconut-water',
    label: 'Chilled Tender Coconut Water',
    amount: '250 ml',
    extraProteinGrams: 0,
    extraCalories: 45,
    blendNote: 'Electrolyte hydration base for post-workout juices.',
  },
];

export const PROTEIN_BOOSTER_OPTIONS: ProteinBoosterOption[] = [
  {
    id: 'none',
    label: 'Recipe Standard Only',
    amount: '0 g',
    extraProteinGrams: 0,
    extraCalories: 0,
  },
  {
    id: 'watermelon-seeds',
    label: 'True Elements Raw Watermelon Seeds',
    amount: '20 g (2 tbsp)',
    productId: 'te-raw-watermelon-seeds',
    extraProteinGrams: 7,
    extraCalories: 112,
  },
  {
    id: 'pumpkin-seeds',
    label: 'True Elements Raw Pumpkin Seeds',
    amount: '20 g (2 tbsp)',
    productId: 'te-raw-pumpkin-seeds',
    extraProteinGrams: 6,
    extraCalories: 110,
  },
  {
    id: 'flax-seeds',
    label: 'True Elements Raw Flax Seeds',
    amount: '15 g (1.5 tbsp)',
    productId: 'te-raw-flax-seeds',
    extraProteinGrams: 3,
    extraCalories: 80,
  },
  {
    id: 'super-seeds-7',
    label: 'True Elements 7-in-1 Super Seeds Mix',
    amount: '20 g (2 tbsp)',
    productId: 'te-7-in-1-super-seeds',
    extraProteinGrams: 6,
    extraCalories: 108,
  },
];

export const SWEETENER_OPTIONS: SweetenerOption[] = [
  {
    id: 'unsweetened',
    label: 'No Added Sugar (Natural Fruit)',
    amount: '0 g',
    extraCalories: 0,
  },
  {
    id: 'raw-honey',
    label: 'Raw Unfiltered Honey',
    amount: '1 tsp (7 g)',
    extraCalories: 22,
  },
  {
    id: 'medjool-dates',
    label: 'Pitted Medjool Dates',
    amount: '2 dates',
    extraCalories: 110,
  },
  {
    id: 'cocoa-cinnamon',
    label: 'Ceylon Cinnamon + Dark Cocoa',
    amount: '½ tsp',
    extraCalories: 6,
  },
];

export const SHAKE_AND_JUICE_RECIPES: ShakeOrJuiceRecipe[] = [
  {
    id: 'rolled-oats-banana-shake',
    title: 'Rolled Oats Protein Shake',
    category: 'shake',
    tagline: 'Creamy zero-refined-sugar morning protein shake with dust-free rolled oats and crunch.',
    prepTime: '3 min',
    yield: '350 ml tall glass',
    baseProteinGrams: 14,
    baseCalories: 295,
    accentHex: '#8d7b5e',
    defaultLiquidId: 'almond-milk',
    defaultBoosterId: 'super-seeds-7',
    defaultSweetenerId: 'cocoa-cinnamon',
    defaultTextureId: 'thick-shake',
    bundleProductIds: ['te-rolled-oats', 'te-7-in-1-super-seeds'],
    coreIngredients: [
      { item: 'True Elements Rolled Oats (100% Dust Free)', amount: '45 g (½ cup)', isTrueElements: true },
      { item: 'Ripe Banana (sliced & chilled)', amount: '1 medium' },
      { item: 'Vanilla Extract', amount: '¼ tsp' },
    ],
    baseSteps: [
      'Dry-pulse True Elements Rolled Oats for 5 seconds until fine oat flour forms.',
      'Pour in your selected liquid base, sliced banana, and sweetener option.',
      'Blend on high for 40 seconds until silky and naturally frothy.',
      'Stir or sprinkle your True Elements seed booster over top before serving.',
    ],
  },
  {
    id: 'berry-beet-watermelon-juice',
    title: 'Ruby Berry & Watermelon Seed Juice',
    category: 'juice',
    tagline: 'Pressed pomegranate-berry juice fortified with ultra-protein raw watermelon seed milk.',
    prepTime: '4 min',
    yield: '360 ml chilled jar',
    baseProteinGrams: 15,
    baseCalories: 210,
    accentHex: '#a83a5a',
    defaultLiquidId: 'pomegranate-juice',
    defaultBoosterId: 'watermelon-seeds',
    defaultSweetenerId: 'unsweetened',
    defaultTextureId: 'light-juice',
    bundleProductIds: ['te-raw-watermelon-seeds', 'te-raw-flax-seeds'],
    coreIngredients: [
      { item: 'True Elements Raw Watermelon Seeds (15 min soaked)', amount: '30 g', isTrueElements: true },
      { item: 'Fresh Strawberries & Raspberries', amount: '80 g' },
      { item: 'Grated Beetroot + Ginger Slice', amount: '25 g' },
      { item: 'True Elements Raw Flax Seeds', amount: '1 tbsp (10 g)', isTrueElements: true },
    ],
    baseSteps: [
      'Soak True Elements Raw Watermelon Seeds for 15 minutes so they blend ultra-smooth without grit.',
      'Combine soaked watermelon seeds, berries, ginger, and your chosen juice base.',
      'Blitz 45 seconds on high until luminous ruby-red, adding ice if thick-shake texture is chosen.',
      'Finish with True Elements Raw Flax Seeds or chosen protein booster and serve cold.',
    ],
  },
  {
    id: 'dark-choco-super-oats-shake',
    title: 'Dark Choco Super Oats Recovery Shake',
    category: 'shake',
    tagline: 'Velvety cocoa & roasted seed post-workout shake using True Elements Super Oats.',
    prepTime: '4 min',
    yield: '380 ml shaker',
    baseProteinGrams: 16,
    baseCalories: 315,
    accentHex: '#5a3829',
    defaultLiquidId: 'soy-milk',
    defaultBoosterId: 'pumpkin-seeds',
    defaultSweetenerId: 'medjool-dates',
    defaultTextureId: 'thick-shake',
    bundleProductIds: ['te-super-oats-dark-choco', 'te-raw-pumpkin-seeds'],
    coreIngredients: [
      { item: 'True Elements Super Oats Dark Chocolate', amount: '50 g', isTrueElements: true },
      { item: 'Roasted Almond Butter', amount: '1 tbsp' },
      { item: 'Espresso Shot or Chilled Coffee (optional)', amount: '30 ml' },
    ],
    baseSteps: [
      'Pulse True Elements Super Oats Dark Chocolate dry into a coarse cocoa crumble.',
      'Pour in soy or almond milk, almond butter, and your sweetener option.',
      'Blend for 35 seconds with ice cubes for a cafe-thick dark chocolate shake.',
      'Top with crisp True Elements Raw Pumpkin Seeds for magnesium and crunch.',
    ],
  },
  {
    id: 'green-kiwi-pumpkin-juice',
    title: 'Green Kiwi & Pepita Protein Juice',
    category: 'juice',
    tagline: 'Refreshing emerald cold juice blended with spinach, kiwi, and AAA-grade green pumpkin seeds.',
    prepTime: '3 min',
    yield: '350 ml glass',
    baseProteinGrams: 13,
    baseCalories: 185,
    accentHex: '#3f6a4d',
    defaultLiquidId: 'green-apple-mint',
    defaultBoosterId: 'pumpkin-seeds',
    defaultSweetenerId: 'unsweetened',
    defaultTextureId: 'light-juice',
    bundleProductIds: ['te-raw-pumpkin-seeds', 'te-7-in-1-super-seeds'],
    coreIngredients: [
      { item: 'True Elements Raw Pumpkin Seeds', amount: '25 g', isTrueElements: true },
      { item: 'Ripe Green Kiwi (peeled)', amount: '2 small' },
      { item: 'Baby Spinach + Fresh Lime Juice', amount: '1 cup + ½ lime' },
    ],
    baseSteps: [
      'Add peeled kiwi, baby spinach, lime juice, and your cold juice base to the blender.',
      'Add True Elements Raw Pumpkin Seeds directly for natural creaminess and plant protein.',
      'Blend 30–40 seconds until vibrant green and velvety smooth.',
      'Pour over chilled ice and scatter True Elements seeds on the foam.',
    ],
  },
  {
    id: 'citrus-mango-muesli-smoothie',
    title: 'Citrus Mango & Fruit Muesli Protein Smoothie',
    category: 'juice',
    tagline: 'Sun-bright orange-mango smoothie layered with crunchy Fruit, Nut & Seeds High Protein Muesli.',
    prepTime: '4 min',
    yield: '380 ml jar',
    baseProteinGrams: 14,
    baseCalories: 265,
    accentHex: '#c87347',
    defaultLiquidId: 'valencia-orange-juice',
    defaultBoosterId: 'watermelon-seeds',
    defaultSweetenerId: 'raw-honey',
    defaultTextureId: 'thick-shake',
    bundleProductIds: ['te-hp-muesli-fruits', 'te-raw-watermelon-seeds'],
    coreIngredients: [
      { item: 'True Elements High Protein Muesli - Fruits, Nut & Seeds', amount: '45 g', isTrueElements: true },
      { item: 'Ripe Alphonso Mango Cubes', amount: '100 g' },
      { item: 'Greek Yogurt or Coconut Curd', amount: '60 g' },
    ],
    baseSteps: [
      'Blend mango cubes, yogurt, chosen orange/coconut juice base, and half the muesli until smooth.',
      'Pour into a clear tall glass jar so golden mango swirls coat the inner wall.',
      'Crown with remaining True Elements High Protein Muesli for crunchy cranberries and seeds.',
      'Sprinkle your selected True Elements seed booster and enjoy with a wide spoon-straw.',
    ],
  },
];

export interface CustomShakePlan {
  recipe: ShakeOrJuiceRecipe;
  liquid: LiquidBaseOption;
  booster: ProteinBoosterOption;
  sweetener: SweetenerOption;
  texture: TextureStyleId;
  totalProteinGrams: number;
  totalCalories: number;
  ingredients: RecipeIngredientRow[];
  steps: string[];
  bundleProducts: Product[];
  bundleTotalINR: number;
}

export function buildCustomShakePlan(
  recipe: ShakeOrJuiceRecipe,
  allProducts: Product[],
  options: {
    liquidId: LiquidBaseId;
    boosterId: ProteinBoosterId;
    sweetenerId: SweetenerOptionId;
    textureId: TextureStyleId;
  },
): CustomShakePlan {
  const liquid =
    LIQUID_BASE_OPTIONS.find((l) => l.id === options.liquidId) ?? LIQUID_BASE_OPTIONS[0];
  const booster =
    PROTEIN_BOOSTER_OPTIONS.find((b) => b.id === options.boosterId) ??
    PROTEIN_BOOSTER_OPTIONS[0];
  const sweetener =
    SWEETENER_OPTIONS.find((s) => s.id === options.sweetenerId) ?? SWEETENER_OPTIONS[0];

  const totalProteinGrams =
    recipe.baseProteinGrams + liquid.extraProteinGrams + booster.extraProteinGrams;
  const totalCalories =
    recipe.baseCalories +
    liquid.extraCalories +
    booster.extraCalories +
    sweetener.extraCalories;

  const productIds = new Set<string>(recipe.bundleProductIds);
  if (booster.productId) {
    productIds.add(booster.productId);
  }
  const bundleProducts = allProducts.filter(
    (p) => productIds.has(p.id) && typeof p.price === 'number',
  );
  const bundleTotalINR = bundleProducts.reduce(
    (sum, p) => sum + (p.price ?? 0),
    0,
  );

  const ingredients: RecipeIngredientRow[] = [
    ...recipe.coreIngredients,
    { item: liquid.label, amount: liquid.amount },
  ];

  if (booster.id !== 'none') {
    ingredients.push({
      item: `${booster.label} (Booster)`,
      amount: booster.amount,
      isTrueElements: true,
    });
  }

  if (sweetener.id !== 'unsweetened') {
    ingredients.push({
      item: sweetener.label,
      amount: sweetener.amount,
    });
  }

  const textureNote =
    options.textureId === 'thick-shake'
      ? 'Blend with 4–5 ice cubes for a thick, spoonable shake body.'
      : 'Strain or serve over 2 ice cubes for a light, crisp cold-pressed protein juice.';

  const steps = [...recipe.baseSteps, textureNote];

  return {
    recipe,
    liquid,
    booster,
    sweetener,
    texture: options.textureId,
    totalProteinGrams,
    totalCalories,
    ingredients,
    steps,
    bundleProducts,
    bundleTotalINR,
  };
}
