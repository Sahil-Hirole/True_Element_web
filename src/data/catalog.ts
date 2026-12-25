export type ProductCategory =
  | 'All'
  | 'High Protein Muesli'
  | 'Oats'
  | 'Super Seeds'
  | 'Granola';

export type BestForTag = 'Breakfast' | 'Gym' | 'Topping';

export interface Product {
  id: string;
  name: string;
  shortName: string;
  category: Exclude<ProductCategory, 'All'>;
  packSize: string;
  oneLiner: string;
  proteinPer100g?: string;
  proteinHighlight: string;
  price?: number;
  mrp?: number;
  bestFor: BestForTag;
  officialUrl: string;
  imageUrl?: string;
  imageCropClass?: string;
  artworkVariant:
    | 'photo'
    | 'watermelon-seeds'
    | 'savoury-oats'
    | 'pumpkin-seeds'
    | 'steel-cut-oats'
    | 'flax-seeds';
  accentHex: string;
  description: string;
  whatsInside?: string;
  howToEat?: string;
  allergens?: string;
  isCoreShowcase?: boolean;
}

export interface HeroSlide {
  id: 's0' | 's1' | 's2';
  productId: string;
  bgHex: string;
  accentHex: string;
  glowHex: string;
  textHex: string;
  subTextHex: string;
  bigCrop: string;
  smallCrop: string;
  bigImageUrl: string;
  bigImagePos: string;
  bigImageSize: string;
  smallImageUrl: string;
  smallImagePos: string;
  smallImageSize: string;
  productName: string;
  packSize: string;
  price: number;
  macroLine: string;
  description: string;
  attributes: [string, string];
  officialUrl: string;
}

export interface BuilderStep {
  index: number;
  code: string;
  shortLabel: string;
  name: string;
  amount: string;
  actionLabel: string;
  word: string;
  videoUrl: string;
  mlLevel: number;
  price: number;
  optional?: boolean;
  swatchHex: string;
  anatomyTopPct: number;
  anatomySide: 'left' | 'right';
  note: string;
}

export const FREE_SHIPPING_THRESHOLD = 399;
export const STANDARD_SHIPPING_FEE = 49;

export const HERO_SPRITE_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_020356_0c1f1f62-b6fd-48a1-9a0b-ac9d3fa08718.png&w=2600&q=85';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'All',
  'High Protein Muesli',
  'Oats',
  'Super Seeds',
  'Granola',
];

export const PRODUCTS: Product[] = [
  {
    id: 'te-hp-muesli-fruits',
    name: 'High Protein Muesli - Fruits, Nut & Seeds',
    shortName: 'HP Muesli Fruits & Nuts',
    category: 'High Protein Muesli',
    packSize: '400g',
    oneLiner: 'Crunchy breakfast muesli with fruits, nuts, and seeds',
    proteinPer100g: '26g protein per 100g',
    proteinHighlight: '26g protein per 100g',
    price: 370,
    bestFor: 'Breakfast',
    officialUrl: 'https://true-elements.com/products/high-protein-muesli-fruits-nut-seeds-400g',
    imageUrl: '/images/products/te-hp-muesli-fruits.jpg',
    artworkVariant: 'photo',
    accentHex: '#9e2e4f',
    description: 'Crunchy breakfast muesli with fruits, nuts, and seeds.',
    whatsInside:
      'Rolled oats, soy protein, almonds, dried fruits, pumpkin seeds, and chia seeds (no whey).',
    howToEat: 'Serve with cold or warm milk, curd, or Greek yogurt.',
    allergens: 'Contains soy, almonds, and oats (per front pack).',
    isCoreShowcase: true,
  },
  {
    id: 'te-hp-muesli-dark-choco',
    name: 'High Protein Muesli - Dark Chocolate',
    shortName: 'HP Muesli Dark Choco',
    category: 'High Protein Muesli',
    packSize: '400g',
    oneLiner: 'Crunchy dark chocolate breakfast muesli with almonds and pumpkin seeds',
    proteinPer100g: '28g protein per 100g',
    proteinHighlight: '28g protein per 100g',
    price: 370,
    bestFor: 'Breakfast',
    officialUrl: 'https://true-elements.com/products/high-protein-muesli-dark-chocolate-400g',
    imageUrl: '/images/products/te-hp-muesli-dark-choco.jpg',
    artworkVariant: 'photo',
    accentHex: '#4b2d23',
    description: 'Crunchy dark chocolate breakfast muesli with almonds and pumpkin seeds.',
    whatsInside:
      'Rolled oats, dark chocolate, soy protein, pumpkin seeds, and almonds (no whey).',
    howToEat: 'Pour chilled milk or yogurt over a bowl for a crisp cocoa breakfast.',
    allergens: 'Contains soy, almonds, and oats (per front pack).',
    isCoreShowcase: true,
  },
  {
    id: 'te-protein-muesli',
    name: 'Power-packed Protein Muesli',
    shortName: 'Power Protein Muesli',
    category: 'High Protein Muesli',
    packSize: '400g',
    oneLiner: 'Crunchy whole-grain breakfast muesli fortified with soy protein',
    proteinPer100g: '24g protein per 100g',
    proteinHighlight: '24g protein per 100g',
    bestFor: 'Breakfast',
    officialUrl: 'https://true-elements.com/products/super-muesli-400gm',
    imageUrl: '/images/products/te-protein-muesli.png',
    artworkVariant: 'photo',
    accentHex: '#7d2f4b',
    description: 'Crunchy whole-grain breakfast muesli fortified with soy protein.',
    whatsInside: 'Whole-grain cereal blend and soy protein (upload back label for full list).',
    howToEat: 'Enjoy with milk, curd, or yogurt as a morning bowl.',
    allergens: 'Contains soy protein.',
    isCoreShowcase: true,
  },
  {
    id: 'te-hp-oats',
    name: '28g High Protein Oats',
    shortName: '28g High Protein Oats',
    category: 'Oats',
    packSize: '400g',
    oneLiner: 'High-protein rolled oats built for post-workout bowls and smoothies',
    proteinPer100g: '28g protein per 100g',
    proteinHighlight: '28g protein per 100g',
    bestFor: 'Gym',
    officialUrl: 'https://true-elements.com/collections/new-launches',
    imageUrl: '/images/products/te-hp-oats.png',
    artworkVariant: 'photo',
    accentHex: '#8d5b34',
    description: 'High-protein rolled oats built for post-workout bowls and smoothies.',
    howToEat: 'Cook with milk or water, soak overnight, or blend into shakes.',
    isCoreShowcase: true,
  },
  {
    id: 'te-7-in-1-super-seeds',
    name: '7 in 1 Super Seeds Mix',
    shortName: '7 in 1 Super Seeds',
    category: 'Super Seeds',
    packSize: '500g',
    oneLiner: 'Seven-seed topping mix of chia, flax, pumpkin, sunflower, and watermelon seeds',
    proteinPer100g: '28.1g protein per 100g',
    proteinHighlight: '28.1g protein per 100g',
    price: 581,
    bestFor: 'Topping',
    officialUrl: 'https://true-elements.com/collections/high-protein',
    imageUrl: '/images/products/te-7-in-1-super-seeds.jpg',
    artworkVariant: 'photo',
    accentHex: '#6c5a99',
    description:
      'Seven-seed mix of chia, flax, pumpkin, sunflower, watermelon, sesame, and muskmelon seeds.',
    whatsInside:
      'Chia seeds, flax seeds, pumpkin seeds, sunflower seeds, watermelon seeds, sesame seeds, and muskmelon seeds.',
    howToEat: 'Sprinkle 1–2 tbsp onto yogurt parfaits, oats, smoothies, or salads.',
    allergens: 'Contains sesame seeds.',
    isCoreShowcase: true,
  },
  {
    id: 'te-raw-watermelon-seeds',
    name: 'Raw Watermelon Seeds',
    shortName: 'Watermelon Seeds',
    category: 'Super Seeds',
    packSize: '250g',
    oneLiner: 'Unroasted shelled watermelon seed kernels for shakes and bowls',
    proteinPer100g: '32.9g protein per 100g',
    proteinHighlight: '32.9g protein per 100g',
    price: 400,
    bestFor: 'Topping',
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/images/products/te-raw-watermelon-seeds.jpg',
    artworkVariant: 'watermelon-seeds',
    accentHex: '#b83f4f',
    description: 'Single-ingredient raw watermelon kernels delivering 32.9g protein per 100g.',
    whatsInside: '100% raw watermelon seed kernels.',
    howToEat: 'Snack plain, soak before blending into shakes, or scatter over bowls.',
  },
  {
    id: 'te-super-oats-dark-choco',
    name: 'Super Oats Dark Chocolate',
    shortName: 'Super Oats Choco',
    category: 'Oats',
    packSize: '400g',
    oneLiner: 'Whole-grain cocoa oats blended with super seeds for breakfast',
    proteinHighlight: '400g pack',
    price: 310,
    bestFor: 'Breakfast',
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/images/products/te-super-oats-dark-choco.png',
    artworkVariant: 'photo',
    accentHex: '#b86c43',
    description: 'Whole-grain rolled oats with dark cocoa and super seeds.',
    howToEat: 'Simmer in milk or blend into cold chocolate oat shakes.',
  },
  {
    id: 'te-savoury-oats-asia',
    name: 'High Protein Savoury Oats - Flavours of Asia',
    shortName: 'Savoury Oats Asia',
    category: 'Oats',
    packSize: '380g',
    oneLiner: 'Spiced savoury oats with dehydrated vegetables and toasted sesame',
    proteinHighlight: '380g pack',
    price: 349,
    bestFor: 'Gym',
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/images/products/te-savoury-oats-asia.jpg',
    artworkVariant: 'savoury-oats',
    accentHex: '#8d5b34',
    description: 'Quick-cooking spiced savoury oats with vegetables and sesame.',
    howToEat: 'Cook in boiling water for 3 minutes and serve warm.',
    allergens: 'Contains sesame and oats.',
  },
  {
    id: 'te-raw-pumpkin-seeds',
    name: 'Raw Pumpkin Seeds',
    shortName: 'Pumpkin Seeds',
    category: 'Super Seeds',
    packSize: '250g',
    oneLiner: 'Whole green raw pepitas for crunch on shakes, oats, and salads',
    proteinHighlight: '250g pack',
    price: 325,
    mrp: 363,
    bestFor: 'Topping',
    officialUrl: 'https://true-elements.com/',
    imageUrl: '/images/products/te-raw-pumpkin-seeds.png',
    artworkVariant: 'pumpkin-seeds',
    accentHex: '#3f6a4d',
    description: 'Raw green pumpkin seeds for daily toppings and shakes.',
    whatsInside: '100% raw green pumpkin seeds.',
    howToEat: 'Top yogurt bowls, lightly dry-roast, or blend into smoothies.',
  },
  {
    id: 'te-choco-granola',
    name: 'Chocolate Granola',
    shortName: 'Chocolate Granola',
    category: 'Granola',
    packSize: '400g',
    oneLiner: 'Baked rolled oat clusters coated with cocoa and roasted nuts',
    proteinHighlight: '400g pack',
    price: 260,
    bestFor: 'Breakfast',
    officialUrl: 'https://true-elements.com/collections/granola',
    imageUrl: '/images/products/te-choco-granola.png',
    artworkVariant: 'photo',
    accentHex: '#5a3a2c',
    description: 'Slow-baked rolled oat clusters with cocoa and nuts.',
    howToEat: 'Eat dry as a snack or spoon over chilled milk or curd.',
  },
  {
    id: 'te-rolled-oats',
    name: 'Rolled Oats (100% Dust Free)',
    shortName: 'Rolled Oats',
    category: 'Oats',
    packSize: '500g',
    oneLiner: 'Wholegrain jumbo rolled oats for smoothies, porridge, and overnight jars',
    proteinHighlight: '500g pack',
    price: 200,
    bestFor: 'Gym',
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/images/products/te-rolled-oats.png',
    artworkVariant: 'photo',
    accentHex: '#8d7b5e',
    description: 'Triple-cleaned wholegrain jumbo rolled oats for shakes and bowls.',
    whatsInside: '100% wholegrain rolled oats.',
    howToEat: 'Pulse into smoothies, cook with milk, or soak overnight in a jar.',
  },
  {
    id: 'te-steel-cut-oats',
    name: 'Steel Cut Oats',
    shortName: 'Steel Cut Oats',
    category: 'Oats',
    packSize: '500g',
    oneLiner: 'Hearty cut oat groats for slow-simmered warm breakfast bowls',
    proteinHighlight: '500g pack',
    price: 200,
    bestFor: 'Breakfast',
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/images/products/te-steel-cut-oats.jpg',
    artworkVariant: 'steel-cut-oats',
    accentHex: '#7d6847',
    description: 'Minimally processed cut oat groats with a nutty chew.',
    whatsInside: '100% wholegrain steel cut oats.',
    howToEat: 'Simmer in water or milk until tender and top with fruit and seeds.',
  },
  {
    id: 'te-raw-flax-seeds',
    name: 'Raw Flax Seeds',
    shortName: 'Raw Flax Seeds',
    category: 'Super Seeds',
    packSize: '500g',
    oneLiner: 'Whole golden-brown flax seeds for smoothies, curd, and baking',
    proteinHighlight: '500g pack',
    price: 250,
    bestFor: 'Topping',
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/images/products/te-raw-flax-seeds.jpg',
    artworkVariant: 'flax-seeds',
    accentHex: '#7c4d32',
    description: 'Whole raw flax seeds for daily smoothie and bowl toppings.',
    whatsInside: '100% whole raw flax seeds.',
    howToEat: 'Grind or sprinkle 1 tablespoon over oats, curd, or juices.',
  },
];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 's0',
    productId: 'te-hp-muesli-fruits',
    bgHex: '#C8577A',
    accentHex: '#FFD3DF',
    glowHex: '#E07C9C',
    textHex: '#FFFFFF',
    subTextHex: 'rgba(255, 232, 240, 0.92)',
    bigCrop: '6.30% 13.19%',
    smallCrop: '6.68% 87.50%',
    bigImageUrl: HERO_SPRITE_URL,
    bigImagePos: '6.30% 13.19%',
    bigImageSize: '389.33% auto',
    smallImageUrl: HERO_SPRITE_URL,
    smallImagePos: '6.68% 87.50%',
    smallImageSize: '389.33% auto',
    productName: 'High Protein Muesli — Fruits, Nut & Seeds',
    packSize: '400g',
    price: 370,
    macroLine: '400g · 26g protein per 100g',
    description:
      'Crunchy breakfast muesli with fruits, nuts, and seeds built for clean daily nutrition.',
    attributes: ['26g Protein / 100g', 'No Whey'],
    officialUrl:
      'https://true-elements.com/products/high-protein-muesli-fruits-nut-seeds-400g',
  },
  {
    id: 's1',
    productId: 'te-hp-muesli-dark-choco',
    bgHex: '#E8A07A',
    accentHex: '#FFF4EA',
    glowHex: '#F3C1A3',
    textHex: '#2B160C',
    subTextHex: 'rgba(43, 22, 12, 0.82)',
    bigCrop: '49.62% 13.32%',
    smallCrop: '49.46% 87.50%',
    bigImageUrl: HERO_SPRITE_URL,
    bigImagePos: '49.62% 13.32%',
    bigImageSize: '389.33% auto',
    smallImageUrl: HERO_SPRITE_URL,
    smallImagePos: '49.46% 87.50%',
    smallImageSize: '389.33% auto',
    productName: 'High Protein Muesli — Dark Chocolate',
    packSize: '400g',
    price: 370,
    macroLine: '400g · 28g protein per 100g',
    description:
      'Crunchy dark chocolate oat clusters roasted with almonds and pumpkin seeds.',
    attributes: ['28g Protein / 100g', 'No Whey'],
    officialUrl:
      'https://true-elements.com/products/high-protein-muesli-dark-chocolate-400g',
  },
  {
    id: 's2',
    productId: 'te-7-in-1-super-seeds',
    bgHex: '#9C84C8',
    accentHex: '#F3ECFF',
    glowHex: '#BBA7E0',
    textHex: '#FFFFFF',
    subTextHex: 'rgba(243, 236, 255, 0.92)',
    bigCrop: '93.09% 13.32%',
    smallCrop: '93.01% 87.77%',
    bigImageUrl: HERO_SPRITE_URL,
    bigImagePos: '93.09% 13.32%',
    bigImageSize: '389.33% auto',
    smallImageUrl: HERO_SPRITE_URL,
    smallImagePos: '93.01% 87.77%',
    smallImageSize: '389.33% auto',
    productName: '7 in 1 Super Seeds Mix',
    packSize: '500g',
    price: 581,
    macroLine: '500g · 28.1g protein per 100g',
    description:
      'Seven whole seeds roasted for topping Greek yogurt parfaits, oats, and protein bowls.',
    attributes: ['28.1g Protein / 100g', '7 Super Seeds'],
    officialUrl: 'https://true-elements.com/collections/high-protein',
  },
];

export const BUILDER_STEPS: BuilderStep[] = [
  {
    index: 0,
    code: '01',
    shortLabel: 'MUESLI',
    name: 'True Elements Protein Muesli',
    amount: '60 g',
    actionLabel: 'Add muesli base',
    word: 'the base',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115749_1f847817-1bde-439e-9b01-0dbe5eeb4c58.mp4',
    mlLevel: 120,
    price: 65,
    swatchHex: '#a56e4d',
    anatomyTopPct: 79,
    anatomySide: 'right',
    note: 'Wholegrain protein base',
  },
  {
    index: 1,
    code: '02',
    shortLabel: 'YOGURT',
    name: 'Greek Yogurt',
    amount: '100 g',
    actionLabel: 'Spoon in yogurt',
    word: 'greek yogurt',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115758_93bc3c63-90b2-48a9-bf10-7b8ad3052065.mp4',
    mlLevel: 185,
    price: 55,
    swatchHex: '#ede6de',
    anatomyTopPct: 68,
    anatomySide: 'right',
    note: 'Strained yogurt layer',
  },
  {
    index: 2,
    code: '03',
    shortLabel: 'COMPOTE',
    name: 'Berry Compote',
    amount: '80 g',
    actionLabel: 'Swirl in compote',
    word: 'berry swirl',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115802_48abe274-3e87-4fa1-b0d7-8092545c8125.mp4',
    mlLevel: 235,
    price: 45,
    swatchHex: '#a83a5a',
    anatomyTopPct: 58,
    anatomySide: 'right',
    note: 'Crushed berry reduction',
  },
  {
    index: 3,
    code: '04',
    shortLabel: 'HONEY',
    name: 'Raw Honey',
    amount: '15 g',
    actionLabel: 'Drizzle honey',
    word: 'honey',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115806_2939e195-9e24-4ebe-a4ff-70753ed07e07.mp4',
    mlLevel: 260,
    price: 25,
    swatchHex: '#d99838',
    anatomyTopPct: 49,
    anatomySide: 'right',
    note: 'Unfiltered forest nectar',
  },
  {
    index: 4,
    code: '05',
    shortLabel: 'CLOUD',
    name: 'Whipped Yogurt Cloud',
    amount: '100 g',
    actionLabel: 'Top with cloud',
    word: 'cloud',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115810_244334b2-acea-4313-acb1-236a47fb11b5.mp4',
    mlLevel: 315,
    price: 40,
    swatchHex: '#f5efe9',
    anatomyTopPct: 39,
    anatomySide: 'right',
    note: 'Aerated whipped yogurt',
  },
  {
    index: 5,
    code: '06',
    shortLabel: 'BERRIES',
    name: 'Fresh Berries',
    amount: '30 g',
    actionLabel: 'Top with berries',
    word: 'fresh berries',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115814_4623161b-42d6-4902-acc4-abb4d4511d96.mp4',
    mlLevel: 335,
    price: 50,
    swatchHex: '#c83e5d',
    anatomyTopPct: 30,
    anatomySide: 'right',
    note: 'Fresh berry topping',
  },
  {
    index: 6,
    code: '07',
    shortLabel: 'SEEDS',
    name: '7-in-1 Super Seeds Crunch',
    amount: '8 g',
    actionLabel: 'Scatter seeds',
    word: 'the crunch',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_120046_2b0e20af-d1af-47a2-afa7-8a8ad6c3dd66.mp4',
    mlLevel: 350,
    price: 30,
    optional: true,
    swatchHex: '#6c5a99',
    anatomyTopPct: 22,
    anatomySide: 'right',
    note: '28.1g protein / 100g',
  },
];

export const ROLLED_OATS_SHAKE_RECIPE = {
  title: 'Rolled Oats Protein Shake',
  prepTime: '3 min',
  yield: '1 tall glass (350 ml)',
  proteinApprox: '16g Plant Protein',
  bundlePrice: 781,
  bundleProductIds: ['te-rolled-oats', 'te-7-in-1-super-seeds'],
  ingredients: [
    { item: 'True Elements Rolled Oats', amount: '½ cup' },
    { item: 'Ripe banana', amount: '1 medium' },
    { item: 'Unsweetened almond milk', amount: '1 cup' },
    { item: 'True Elements Chia Seeds', amount: '1 tbsp' },
    { item: 'Ground cinnamon', amount: '½ tsp' },
    { item: 'Vanilla extract', amount: '¼ tsp' },
    { item: 'True Elements 7-in-1 Super Seeds Mix (garnish)', amount: '1 tbsp' },
  ],
  steps: [
    'Pulse the True Elements Rolled Oats dry for 5 seconds until fine.',
    'Add banana, almond milk, chia seeds, cinnamon, and vanilla extract.',
    'Blend on high for 40 seconds until thick, velvety, and frothy.',
    'Pour into a chilled glass and finish with 7-in-1 Super Seeds Mix for crunch.',
  ],
};
