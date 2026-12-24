import { ExternalLink } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';

export function Footer() {
  return (
    <footer className="border-t border-[var(--te-border)] bg-[var(--te-strip-bg)] text-[var(--te-strip-text)] transition-colors duration-300">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-10">
        <div className="max-w-[420px]">
          <BrandLogo color="#ffffff" />
          <p className="mt-3 text-[13.5px] leading-relaxed opacity-75">
            Clean-label Indian breakfast and plant-protein nutrition crafted from whole grains, nuts, and roasted super seeds. Free shipping on all orders over ₹399.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-6 text-[13.5px] font-medium">
          <a href="#hero" className="hover:opacity-100 opacity-85 transition-opacity">
            Bowls
          </a>
          <a href="#shake-builder" className="hover:opacity-100 opacity-85 transition-opacity">
            Shake Builder
          </a>
          <a href="#protein-shop" className="hover:opacity-100 opacity-85 transition-opacity">
            Protein Shop
          </a>
          <a href="#motion-lab" className="hover:opacity-100 opacity-85 transition-opacity">
            Motion Lab
          </a>
          <a href="#studio-lab" className="hover:opacity-100 opacity-85 transition-opacity">
            Studio Lab
          </a>
          <a
            href="https://true-elements.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--te-berry)] hover:underline transition-colors"
          >
            true-elements.com
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </nav>
      </div>
    </footer>
  );
}
