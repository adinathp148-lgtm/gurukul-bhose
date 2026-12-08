import React from 'react';
import { Breadcrumbs } from './Breadcrumbs';

export const PageHeader = ({
  badge,
  title,
  subtitle,
  breadcrumbs = [],
  className = ''
}) => {
  return (
    <section className={`relative bg-gradient-to-br from-gurukul-navy-950 via-slate-900 to-gurukul-navy-900 text-white py-14 sm:py-16 px-4 overflow-hidden ${className}`}>
      {/* Multi-layer radial glows & subtle geometric dot pattern */}
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gurukul-saffron-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-40 rounded-full bg-gurukul-gold-400/5 blur-3xl pointer-events-none" />
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:18px_18px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10 space-y-4">
        {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <div className="space-y-2.5 animate-slideUpFade">
          {badge && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-gurukul-saffron-500/20 text-gurukul-saffron-300 border border-gurukul-saffron-500/30 backdrop-blur-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-gurukul-gold-400 shrink-0" aria-hidden="true" />
              <span>{badge}</span>
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            {title}
          </h1>
          <div className="w-16 h-1 rounded-full bg-gradient-to-r from-gurukul-saffron-500 to-gurukul-gold-400" aria-hidden="true" />
          {subtitle && (
            <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-3xl leading-relaxed pt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Bottom accent hairline */}
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-gurukul-saffron-500/50 to-transparent pointer-events-none" />
    </section>
  );
};
