import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { PRODUCTS, type Product } from '../data/catalog.ts';
import type { MediaManifest } from '../utils/mediaStatus.ts';
import { formatINR } from '../utils/storeLogic.ts';
import { ProductArtwork } from './ProductArtwork.tsx';

const GOALS = [
  { label: 'Before the gym', tip: 'Oats make an easy carbohydrate base.', cats: ['Oats'] },
  { label: 'After the gym', tip: 'Build a bowl around muesli and add curd, yogurt or milk.', cats: ['High Protein Muesli'] },
  { label: 'Add more protein', tip: 'Sprinkle seeds on bowls, oats or smoothies.', cats: ['Super Seeds'] },
];

export function FitnessFuel({
  manifest,
  onAdd,
  onSelectProduct,
}: {
  manifest: MediaManifest;
  onAdd: (p: Product) => void;
  onSelectProduct: (p: Product) => void;
}) {
  const [goal, setGoal] = useState(1);
  const picks = PRODUCTS.filter((p) => GOALS[goal].cats.includes(p.category)).slice(0, 3);

  return (
    <section id="fitness" className="bg-[#1e1619] px-5 py-16 text-white md:px-10">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-3xl font-bold md:text-5xl">Fuel your training</h2>
        <p className="mt-2 text-white/80">Choose your moment and add your pick to the bag.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {GOALS.map((g, i) => (
            <button
              key={g.label}
              type="button"
              aria-pressed={i === goal}
              onClick={() => setGoal(i)}
              className={`cursor-pointer rounded-full border px-5 py-3 font-semibold ${
                i === goal ? 'bg-white text-[#1e1619]' : 'border-white/40'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <p className="mt-4">{GOALS[goal].tip}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((p) => {
            const hasPhoto = Boolean(p.imageUrl) || manifest.photos.has(p.id);
            const hasPrice = typeof p.price === 'number';
            return (
              <article
                key={p.id}
                className="flex flex-col overflow-hidden rounded-3xl bg-white text-[#1e1619]"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(p)}
                  className="flex flex-1 flex-col text-left cursor-pointer"
                >
                  {hasPhoto && (
                    <div className="aspect-[4/3] w-full border-b border-[#1e1619]/10 bg-[#faf7f4]">
                      <ProductArtwork product={p} hasPhoto={hasPhoto} />
                    </div>
                  )}
                  <div className="p-5 pb-2">
                    <h3 className="font-bold">{p.name}</h3>
                    <p className="mt-1 text-sm text-[#1e1619]/75">{p.oneLiner}</p>
                    <p className="mt-2 text-sm font-medium">
                      {p.packSize}
                      {p.proteinPer100g ? ` · ${p.proteinPer100g}` : ''}
                    </p>
                  </div>
                </button>
                <div className="mt-auto p-5 pt-3">
                  {hasPrice ? (
                    <button
                      type="button"
                      onClick={() => onAdd(p)}
                      className="w-full cursor-pointer rounded-full bg-[#a83a5a] py-3 font-semibold text-white"
                    >
                      Add to bag · {formatINR(p.price!)}
                    </button>
                  ) : (
                    <a
                      href={p.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#1e1619]/25 py-3 text-[13.5px] font-semibold text-[#1e1619] hover:bg-[#1e1619]/5"
                    >
                      See price on True Elements
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
