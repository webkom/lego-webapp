import { gsap } from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import styles from './CalendarDisplay.module.css';
import type { SyntheticEvent } from 'react';

export const CLOSED_LEAF = '0,0 100,0 100,100 0,100';
export const OPEN_LEAF = '0,0 -24,-5 -24,105 0,100';
const AJAR_LEAF = '0,0 70,-5 70,105 0,100';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const tiltLeaf = (link: Element, points: string, opacity: number) => {
  gsap.to(link.querySelector('polygon'), {
    attr: { points },
    opacity,
    duration: prefersReducedMotion() ? 0 : 0.3,
    ease: 'power2.out',
    overwrite: true,
  });
};

const tiltOpen = (event: SyntheticEvent) =>
  tiltLeaf(event.currentTarget, AJAR_LEAF, 1);

const tiltShut = (event: SyntheticEvent) =>
  tiltLeaf(event.currentTarget, CLOSED_LEAF, 0);

export const tiltHandlers = {
  onPointerEnter: tiltOpen,
  onPointerLeave: tiltShut,
  onFocus: tiltOpen,
  onBlur: tiltShut,
};

const useWindowSwing = (completedCount: number) => {
  const overlayRef = useRef<SVGSVGElement | null>(null);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || prefersReducedMotion()) return;

    const tween = gsap.from(
      overlay.querySelectorAll(`.${styles.completed} polygon`),
      {
        attr: { points: CLOSED_LEAF },
        duration: 0.7,
        ease: 'back.out(1.6)',
        stagger: 0.08,
      },
    );

    return () => {
      tween.revert();
    };
  }, [completedCount]);

  return overlayRef;
};

export default useWindowSwing;
