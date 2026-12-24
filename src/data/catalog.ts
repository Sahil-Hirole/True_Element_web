export type ProductCategory =
  | 'All'
  | 'High Protein Muesli'
  | 'Oats'
  | 'Super Seeds'
  | 'Granola';

export interface Product {
  id: string;
  name: string;
  shortName: string;
  category: Exclude<ProductCategory, 'All'>;
  packSize: string;
  proteinHighlight: string;
  price: number;
  mrp?: number;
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
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_020356_0c1f1f62-b6fd-48a9-9a0b-ac9d3fa08718.png&w=2600&q=85';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'All',
  'High Protein Muesli',
  'Oats',
  'Super Seeds',
  'Granola',
];

export const PRODUCTS: Product[] = [
  {
    id: 'te-hp-muesli-dark-choco',
    name: 'High Protein Muesli - Dark Chocolate',
    shortName: 'HP Muesli Dark Choco',
    category: 'High Protein Muesli',
    packSize: '400g',
    proteinHighlight: 'Plant-based protein',
    price: 370,
    officialUrl: 'https://true-elements.com/',
    imageUrl: '/src/assets/images/prod_muesli_choco_1797923497053.jpg',
    artworkVariant: 'photo',
    accentHex: '#4b2d23',
    description:
      'Whole-grain rolled oats tossed with rich dark cocoa, roasted almonds, and clean plant protein clusters.',
  },
  {
    id: 'te-hp-muesli-fruits',
    name: 'High Protein Muesli - Fruits, Nut & Seeds',
    shortName: 'HP Muesli Fruits & Nuts',
    category: 'High Protein Muesli',
    packSize: '400g',
    proteinHighlight: 'Highest protein muesli',
    price: 370,
    officialUrl: 'https://true-elements.com/',
    imageUrl: '/src/assets/images/prod_muesli_fruits_1797923497685.jpg',
    artworkVariant: 'photo',
    accentHex: '#9e2e4f',
    description:
      'Crunchy muesli blended with dried cranberries, toasted pumpkin seeds, almonds, and zero refined sugar.',
  },
  {
    id: 'te-7-in-1-super-seeds',
    name: '7 in 1 Super Seeds Mix',
    shortName: '7 in 1 Super Seeds',
    category: 'Super Seeds',
    packSize: '500g',
    proteinHighlight: '28.1g Protein',
    price: 581,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_super_seeds_1797923499112.jpg',
    imageCropClass: 'object-[86%_62%] scale-[1.88] origin-[86%_62%]',
    artworkVariant: 'photo',
    accentHex: '#6c5a99',
    description:
      'Seven nutrient-dense seeds—chia, flax, pumpkin, sunflower, watermelon, sesame, and muskmelon—lightly roasted for daily crunch.',
  },
  {
    id: 'te-raw-watermelon-seeds',
    name: 'Raw Watermelon Seeds',
    shortName: 'Watermelon Seeds',
    category: 'Super Seeds',
    packSize: '250g',
    proteinHighlight: '32.9g Protein',
    price: 400,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_watermelon_seeds_1797925059017.jpg',
    artworkVariant: 'photo',
    accentHex: '#b83f4f',
    description:
      'Single-ingredient raw watermelon kernels delivering magnesium, zinc, and 32.9g plant protein per 100g.',
  },
  {
    id: 'te-super-oats-dark-choco',
    name: 'Super Oats Dark Chocolate',
    shortName: 'Super Oats Choco',
    category: 'Oats',
    packSize: '400g',
    proteinHighlight: 'Protein-rich breakfast',
    price: 310,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_super_oats_1797923497869.jpg',
    artworkVariant: 'photo',
    accentHex: '#b86c43',
    description:
      'Creamy whole-grain oats enriched with cocoa powder, super seeds, and slow-release carbs for morning energy.',
  },
  {
    id: 'te-savoury-oats-asia',
    name: 'High Protein Savoury Oats - Flavours of Asia',
    shortName: 'Savoury Oats Asia',
    category: 'Oats',
    packSize: '380g',
    proteinHighlight: 'Savoury protein meal',
    price: 349,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_savoury_oats_1797925059579.jpg',
    artworkVariant: 'photo',
    accentHex: '#8d5b34',
    description:
      'Ready-in-minutes spiced savoury oats with dehydrated vegetables, toasted sesame, and balanced plant protein.',
  },
  {
    id: 'te-raw-pumpkin-seeds',
    name: 'Raw Pumpkin Seeds',
    shortName: 'Pumpkin Seeds',
    category: 'Super Seeds',
    packSize: '250g',
    proteinHighlight: 'Save vs MRP ₹363',
    price: 325,
    mrp: 363,
    officialUrl: 'https://true-elements.com/',
    imageUrl: '/src/assets/images/prod_pumpkin_seeds_1797925059429.jpg',
    artworkVariant: 'photo',
    accentHex: '#3f6a4d',
    description:
      'AAA-grade green raw pepitas packed with iron, healthy fats, and natural crunch for shakes, salads, and bowls.',
  },
  {
    id: 'te-choco-granola',
    name: 'Chocolate Granola',
    shortName: 'Chocolate Granola',
    category: 'Granola',
    packSize: '400g',
    proteinHighlight: 'Rolled oats, nuts & cocoa',
    price: 260,
    officialUrl: 'https://true-elements.com/collections/granola',
    imageUrl: '/src/assets/images/prod_granola_choco_1797923496355.jpg',
    artworkVariant: 'photo',
    accentHex: '#5a3a2c',
    description:
      'Slow-baked rolled oat clusters coated in real cocoa and crunchy roasted nuts—ideal for topping yogurt parfaits.',
  },
  {
    id: 'te-rolled-oats',
    name: 'Rolled Oats (100% Dust Free)',
    shortName: 'Rolled Oats',
    category: 'Oats',
    packSize: '500g',
    proteinHighlight: 'Shake & bowl base',
    price: 200,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_rolled_oats_1797923497883.jpg',
    artworkVariant: 'photo',
    accentHex: '#8d7b5e',
    description:
      'Triple-cleaned, 100% wholegrain jumbo rolled oats designed to blend silky-smooth into shakes or overnight bowls.',
  },
  {
    id: 'te-steel-cut-oats',
    name: 'Steel Cut Oats',
    shortName: 'Steel Cut Oats',
    category: 'Oats',
    packSize: '500g',
    proteinHighlight: 'High fibre whole grain',
    price: 200,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_steel_cut_oats_1797925060085.jpg',
    artworkVariant: 'photo',
    accentHex: '#7d6847',
    description:
      'Minimally processed Irish-style cut groats offering a hearty nutty chew and sustained glycemic release.',
  },
  {
    id: 'te-raw-flax-seeds',
    name: 'Raw Flax Seeds',
    shortName: 'Raw Flax Seeds',
    category: 'Super Seeds',
    packSize: '500g',
    proteinHighlight: 'Omega-3 & fibre',
    price: 250,
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
    imageUrl: '/src/assets/images/prod_flax_seeds_1797925061185.jpg',
    imageCropClass: 'object-[28%_56%] scale-[1.82] origin-[28%_56%]',
    artworkVariant: 'photo',
    accentHex: '#7c4d32',
    description:
      'Whole golden-brown flax seeds rich in plant Omega-3 ALA fatty acids and soluble dietary fibre.',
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
    bigImageUrl: '/src/assets/images/hero_overhead_bowl_1797925059995.jpg',
    bigImagePos: '50% 48%',
    bigImageSize: '146%',
    smallImageUrl: '/src/assets/images/prod_muesli_fruits_1797923497685.jpg',
    smallImagePos: '72% 70%',
    smallImageSize: '235%',
    productName: 'High Protein Muesli — Fruits, Nut & Seeds',
    packSize: '400g',
    price: 370,
    macroLine: '400g · Wholegrain oats, cranberries & super seeds',
    description:
      'Clean-label Indian protein bowls built from 100% whole grains, roasted seeds, and zero artificial sweeteners.',
    attributes: ['High Protein', 'No Added Sugar'],
    officialUrl: 'https://true-elements.com/',
  },
  {
    id: 's1',
    productId: 'te-super-oats-dark-choco',
    bgHex: '#E8A07A',
    accentHex: '#FFF4EA',
    glowHex: '#F3C1A3',
    textHex: '#2B160C',
    subTextHex: 'rgba(43, 22, 12, 0.82)',
    bigCrop: '49.62% 13.32%',
    smallCrop: '49.46% 87.50%',
    bigImageUrl: '/src/assets/images/prod_super_oats_1797923497869.jpg',
    bigImagePos: '73% 68%',
    bigImageSize: '220%',
    smallImageUrl: '/src/assets/images/prod_rolled_oats_1797923497883.jpg',
    smallImagePos: '48% 62%',
    smallImageSize: '225%',
    productName: 'Super Oats — Dark Chocolate',
    packSize: '400g',
    price: 310,
    macroLine: '400g · Real cocoa, wholegrain oats & chia',
    description:
      'Velvety dark chocolate morning oats formulated for steady energy, crisp texture, and everyday protein.',
    attributes: ['High Protein', 'No Added Sugar'],
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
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
    bigImageUrl: '/src/assets/images/prod_super_seeds_1797923499112.jpg',
    bigImagePos: '79% 60%',
    bigImageSize: '240%',
    smallImageUrl: '/src/assets/images/prod_muesli_choco_1797923497053.jpg',
    smallImagePos: '72% 72%',
    smallImageSize: '235%',
    productName: '7 in 1 Super Seeds Mix',
    packSize: '500g',
    price: 581,
    macroLine: '500g · 28.1g Protein per 100g · Roasted crunch',
    description:
      'A mineral-rich blend of seven whole seeds crafted to top shakes, Greek yogurt parfaits, and protein bowls.',
    attributes: ['High Protein', 'No Added Sugar'],
    officialUrl: 'https://true-elements.com/collections/high-in-protein',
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
    note: '10g protein strained curd',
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
    note: 'Hand-picked antioxidant crown',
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
