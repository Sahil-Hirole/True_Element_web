import { useEffect, useRef, useState, type ReactNode } from 'react';

const css = `
.m-load{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:#1e1619;color:#fff;font-size:clamp(2.5rem,10vw,7rem);font-weight:800;border:0;animation:m-up .4s 1.1s forwards}
.m-load span,.m-word{display:inline-block;animation:m-in .4s both}
@keyframes m-up{to{transform:translateY(-100%);visibility:hidden}}
@keyframes m-in{from{opacity:0;transform:translateY(40px)}}
.m-tick{overflow:hidden;background:#1e1619;color:#fff;padding:16px 0;white-space:nowrap}
.m-tick div{display:inline-flex;animation:m-run 25s linear infinite}
.m-tick.paused div,.m-tick:hover div{animation-play-state:paused}
@keyframes m-run{to{transform:translateX(-50%)}}
.m-reveal{opacity:0;transform:translateY(60px);transition:opacity .7s,transform .7s cubic-bezier(.2,.8,.2,1)}
.m-reveal.in{opacity:1;transform:none}
.m-doors{display:flex;gap:16px;min-height:360px}
.m-door{flex:1;transition:flex .5s cubic-bezier(.2,.8,.2,1)}
.m-door:hover,.m-door:focus-visible{flex:2.2}
.m-stack{position:sticky;min-height:320px;margin-bottom:24px}
@media(max-width:700px){.m-doors{flex-direction:column}.m-stack{position:static}}
@media(prefers-reduced-motion:reduce){.m-load{display:none}.m-tick div,.m-word{animation:none}.m-tick{white-space:normal}.m-reveal{opacity:1;transform:none;transition:none}.m-door{transition:none}.m-stack{position:static}}
`;

function seen() {
  try {
    if (sessionStorage.getItem('te-intro')) return true;
    sessionStorage.setItem('te-intro', '1');
  } catch { /* storage blocked: just show the intro */ }
  return false;
}

export function Intro() {
  const [show, setShow] = useState(false);
  useEffect(() => { if (!seen()) setShow(true); }, []);
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => setShow(false), 1600);
    return () => clearTimeout(t);
  }, [show]);
  return (
    <>
      <style>{css}</style>
      {show && (
        <button type="button" className="m-load" onClick={() => setShow(false)} aria-label="Skip intro">
          <div>{['Fuel.', 'Build.', 'Repeat.'].map((w, i) => (
            <span key={w} style={{ animationDelay: `${i * 0.25}s`, marginRight: '.3em' }}>{w}</span>
          ))}</div>
        </button>
      )}
    </>
  );
}

export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`m-reveal ${inView ? 'in' : ''}`}>{children}</div>;
}

export function Ticker() {
  const [paused, setPaused] = useState(false);
  const items = ['High Protein Muesli', 'Super Seeds', 'Oats', 'Build your own jar'];
  return (
    <div className={`m-tick relative ${paused ? 'paused' : ''}`}>
      <div>{[...items, ...items, ...items, ...items].map((t, i) => <span key={i} className="px-8 font-bold uppercase">{t} ✦</span>)}</div>
      <button type="button" onClick={() => setPaused(!paused)} className="absolute right-2 top-2 min-h-10 rounded-full bg-white px-4 text-sm font-semibold text-black">
        {paused ? 'Play' : 'Pause'}
      </button>
    </div>
  );
}

export function Doorways() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % 3), 2200);
    return () => clearInterval(t);
  }, []);
  const doors = [
    {
      title: 'Breakfast',
      text: 'Muesli and oats for your morning bowl.',
      bg: '#a83a5a',
      image: '/images/breakfast-fuel.png',
      alt: 'True Elements Protein Oats breakfast bowl with sliced banana, blueberries, and almonds',
    },
    {
      title: 'Gym fuel',
      text: 'Find picks for before and after training.',
      bg: '#1e1619',
      image: '/images/gym-fuel.png',
      alt: 'True Elements Whey Protein shaker bottle and pouch with gym dumbbells',
    },
  ];
  return (
    <section className="px-5 py-20 md:px-10">
      <h2 className="mb-8 text-5xl font-extrabold md:text-7xl">
        Eat to <span key={i} className="m-word text-[#a83a5a]">{['fuel.', 'train.', 'snack.'][i]}</span>
      </h2>
      <div className="m-doors">
        {doors.map((d) => (
          <a
            key={d.title}
            href="#fitness"
            data-testid={`doorway-card-${d.title.toLowerCase().replace(/\s+/g, '-')}`}
            className="m-door group relative flex aspect-[16/9] min-h-[260px] flex-col justify-end overflow-hidden rounded-3xl p-6 text-white shadow-lg md:min-h-[376px] md:p-8"
            style={{ background: d.bg }}
          >
            <img
              src={d.image}
              alt={d.alt}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, rgba(30,22,25,0.98) 0%, rgba(30,22,25,0.92) 26%, rgba(30,22,25,0.28) 52%, rgba(30,22,25,0) 72%)',
              }}
            />
            <div className="relative z-10">
              <h3 className="text-3xl font-bold drop-shadow-sm">{d.title}</h3>
              <p className="mt-1 text-white/95 drop-shadow-sm">{d.text}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

const GUIDE_STEPS = [
  {
    step: '01 / 04',
    title: 'Pick your base',
    text: 'Start with muesli or oats.',
    bg: '#f6d7df',
    image: '/images/step-1-base.jpg',
    alt: 'Stoneware bowl of crunchy muesli clusters, rolled oats, sliced almonds, and dried berries',
  },
  {
    step: '02 / 04',
    title: 'Add your protein',
    text: 'Try yogurt, curd or milk.',
    bg: '#f9e3b8',
    image: '/images/step-2-protein.jpg',
    alt: 'Glass pitcher pouring creamy yogurt and cold milk into a bowl of crunchy muesli',
  },
  {
    step: '03 / 04',
    title: 'Top it with seeds',
    text: 'Scatter your seed mix for crunch.',
    bg: '#dcead2',
    image: '/images/step-3-seeds.jpg',
    alt: 'Wooden spoon scattering pumpkin, chia, flax, and sunflower seeds onto yogurt and muesli',
  },
  {
    step: '04 / 04',
    title: 'Read the label',
    text: 'Check protein, sugar, ingredients and allergens on the pack.',
    bg: '#e2d9f3',
    image: '/images/step-4-label.jpg',
    alt: 'Close-up of a pouch back label displaying Nutrition Facts, Ingredients, and Allergy Information',
  },
] as const;

export function Stack() {
  return (
    <section
      id="bowl-guide"
      aria-label="4-step breakfast bowl guide"
      className="mx-auto max-w-[1280px] px-5 py-16 md:px-10"
    >
      {GUIDE_STEPS.map((item, i) => (
        <article
          key={item.title}
          data-testid={`guide-step-0${i + 1}`}
          className="m-stack grid grid-cols-1 items-center gap-6 overflow-hidden rounded-3xl p-6 text-[#1e1619] shadow-lg md:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] md:gap-10 md:p-10"
          style={{ top: 80 + i * 24, background: item.bg }}
        >
          <div className="min-w-0">
            <p className="font-mono-tech text-[13px] font-medium tracking-[0.08em] text-[#1e1619]/75">
              {item.step}
            </p>
            <h3 className="mt-2 text-3xl font-extrabold tracking-tight md:text-5xl lg:text-6xl">
              {item.title}
            </h3>
            <p className="mt-3 max-w-[42ch] text-base leading-relaxed text-[#1e1619]/85 md:text-lg">
              {item.text}
            </p>
          </div>
          <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-black/10 bg-black/5 shadow-sm md:max-h-[290px]">
            <img
              src={item.image}
              alt={item.alt}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
          </div>
        </article>
      ))}
    </section>
  );
}

export function Finale() {
  const faqs = [
    ['How do I build a jar?', 'Scroll to the builder and add one layer at a time.'],
    ['How can I pay?', 'Checkout offers cash or UPI on delivery.'],
    ['Where are allergens listed?', 'Check the label on each product pack before eating.'],
  ];
  return (
    <section id="faq" className="px-5 py-20 text-center md:px-10">
      <div className="mx-auto max-w-2xl text-left">
        {faqs.map(([q, a]) => (
          <details key={q} className="border-b border-current/20 py-4"><summary className="cursor-pointer text-lg font-semibold">{q}</summary><p className="pt-2">{a}</p></details>
        ))}
      </div>
      <Reveal>
        <h2 className="mt-16 text-6xl font-extrabold md:text-9xl">Start your bowl.</h2>
        <a href="#fitness" className="mt-6 inline-block rounded-full bg-[#a83a5a] px-8 py-4 font-semibold text-white">Shop now</a>
      </Reveal>
    </section>
  );
}
