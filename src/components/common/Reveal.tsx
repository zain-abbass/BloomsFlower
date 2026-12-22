import { useEffect, useRef, useState, type ReactNode } from 'react';

type RevealVariant = 'up' | 'fade' | 'scale';
type RevealDelay = 0 | 1 | 2 | 3 | 4;

interface RevealProps {
  children: ReactNode;
  className?: string;
  variant?: RevealVariant;
  delay?: RevealDelay;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Lightweight, once-only IntersectionObserver scroll reveal.
 * Animates strictly GPU-friendly opacity and transform properties,
 * honors prefers-reduced-motion, and never replays on slight scroll adjustments.
 */
export function Reveal({
  children,
  className = '',
  variant = 'up',
  delay = 0,
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || typeof IntersectionObserver === 'undefined' || prefersReducedMotion()
  );

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.04,
        rootMargin: '0px 0px -16px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const variantClass =
    variant === 'scale'
      ? 'bf-reveal-scale'
      : variant === 'fade'
        ? 'bf-reveal-fade'
        : 'bf-reveal-up';

  return (
    <div
      ref={ref}
      className={`bf-reveal ${variantClass} bf-delay-${delay} ${
        visible ? 'bf-reveal-visible' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
