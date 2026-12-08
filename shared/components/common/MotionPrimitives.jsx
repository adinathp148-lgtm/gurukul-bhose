import React, { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ScrollReveal = ({ children, className = '', delay = 0 }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return true;
    }
    return prefersReducedMotion();
  });

  useEffect(() => {
    if (visible) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
      className={`${visible ? 'reveal-visible' : 'reveal-hidden'} ${className}`}
    >
      {children}
    </div>
  );
};

export const AnimatedCounter = ({ value = 0, suffix = '+', duration = 1200 }) => {
  const target = Number(value) || 0;
  const ref = useRef(null);
  const [started, setStarted] = useState(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return true;
    }
    return prefersReducedMotion();
  });
  const [displayValue, setDisplayValue] = useState(() => (started ? target : 0));

  useEffect(() => {
    if (started) {
      setDisplayValue(target);
      return undefined;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setStarted(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setStarted(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [started, target]);

  useEffect(() => {
    if (!started) return undefined;
    if (prefersReducedMotion() || target <= 0) {
      setDisplayValue(target);
      return undefined;
    }

    let frameId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [started, target, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {displayValue}
      {suffix}
    </span>
  );
};

export const SectionHeading = ({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  dark = false,
  className = ''
}) => {
  const isLeft = align === 'left';

  return (
    <div className={`${isLeft ? 'text-left' : 'text-center mx-auto max-w-3xl'} ${className}`}>
      {eyebrow && (
        <span
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider border mb-3 ${
            dark
              ? 'bg-gurukul-saffron-500/15 border-gurukul-saffron-400/30 text-gurukul-saffron-300'
              : 'bg-orange-50 border-orange-200/80 text-gurukul-saffron-700'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-gurukul-saffron-500 shrink-0" aria-hidden="true" />
          <span>{eyebrow}</span>
        </span>
      )}

      <h2
        className={`text-2xl sm:text-3xl font-black tracking-tight leading-tight ${
          dark ? 'text-white' : 'text-gurukul-navy-900'
        }`}
      >
        {title}
      </h2>

      <div
        className={`w-16 h-1 rounded-full bg-gradient-to-r from-gurukul-saffron-500 to-gurukul-gold-400 mt-3 ${
          isLeft ? '' : 'mx-auto'
        }`}
        aria-hidden="true"
      />

      {subtitle && (
        <p
          className={`text-xs sm:text-sm mt-3 leading-relaxed ${
            dark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default ScrollReveal;
