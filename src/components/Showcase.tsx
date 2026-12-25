import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';

const VERBS = ['Fuel', 'Train', 'Recover'] as const;

export function Showcase() {
  const [verb, setVerb] = useState(0);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setVerb((v) => (v + 1) % VERBS.length), 2200);
    return () => clearInterval(t);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="bowls"
        aria-label="Fuel Train Recover editorial band"
        className="bg-[#e9b9a0] px-5 py-14 text-[#1e1619] md:px-10 md:py-16"
      >
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="text-6xl font-extrabold uppercase tracking-tight md:text-8xl lg:text-9xl">
            <AnimatePresence mode="wait">
              <motion.span
                key={VERBS[verb]}
                className="inline-block"
                initial={{ y: 28, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -28, opacity: 0 }}
              >
                {VERBS[verb]}.
              </motion.span>
            </AnimatePresence>
          </h2>
          <p className="font-mono-tech text-[12px] uppercase tracking-[0.14em] text-[#1e1619]/75 md:pb-3">
            Fuel · Train · Recover — Clean pantry nutrition
          </p>
        </div>
      </section>
    </MotionConfig>
  );
}
