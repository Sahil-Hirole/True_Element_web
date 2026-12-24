import { useEffect, useRef } from 'react';

interface CustomCursorProps {
  activeColor: string | null;
}

export function CustomCursor({ activeColor }: CustomCursorProps) {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const colorRef = useRef<string | null>(activeColor);
  colorRef.current = activeColor;

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || reduced) return;

    const ring = ringRef.current;
    if (!ring) return;

    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let visible = false;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        cx = tx;
        cy = ty;
        ring.style.opacity = '1';
      }
    };

    const onLeave = () => {
      visible = false;
      ring.style.opacity = '0';
    };

    const tick = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      const expanded = Boolean(colorRef.current);
      const size = expanded ? 58 : 34;
      ring.style.width = `${size}px`;
      ring.style.height = `${size}px`;
      ring.style.transform = `translate3d(${cx - size / 2}px, ${cy - size / 2}px, 0)`;
      if (expanded && colorRef.current) {
        ring.style.borderColor = colorRef.current;
        ring.style.backgroundColor = `${colorRef.current}22`;
      } else {
        ring.style.borderColor = 'rgba(30, 22, 25, 0.42)';
        ring.style.backgroundColor = 'transparent';
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden rounded-full border-[1.5px] opacity-0 transition-[width,height,border-color,background-color] duration-200 md:block"
      style={{ width: 34, height: 34 }}
    />
  );
}
