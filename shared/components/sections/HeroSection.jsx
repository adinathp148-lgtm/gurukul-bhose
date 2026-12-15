import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Download, ArrowRight, ChevronLeft, ChevronRight, Phone, ShieldCheck, Award, Users, Compass, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../contexts/LanguageContext';

const LOCAL_FALLBACK_SLIDES = [
  '/images/gallery/campus-slide-1.jpg',
  '/images/gallery/campus-slide-2.jpg',
  '/images/gallery/campus-slide-3.jpg'
];

export const HeroSection = ({ slides = [], institution = {} }) => {
  const { isMarathi } = useLanguage();
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [failedImages, setFailedImages] = useState({});

  const activeSlides = (slides || [])
    .filter(s => s.active !== false)
    .sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0));
  const effectiveSlides = activeSlides.length > 0 ? activeSlides : (slides || []);

  useEffect(() => {
    if (effectiveSlides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % effectiveSlides.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [effectiveSlides.length]);

  const slide = effectiveSlides[currentSlideIndex] || effectiveSlides[0] || {};

  // Resolve reliable hero image (prefer local fallback if external image fails or is blocked)
  const rawImg = slide.imageUrl || slide.image || '';
  const fallbackImg = LOCAL_FALLBACK_SLIDES[currentSlideIndex % LOCAL_FALLBACK_SLIDES.length];
  const resolvedImage = (!rawImg || failedImages[rawImg] || rawImg.includes('photo-1523050854058'))
    ? fallbackImg
    : rawImg;

  const DEFAULT_EN_SLIDES = {
    'slide-1': {
      badge: 'Admissions Open - 2026–2027',
      title: 'Gurukul Vidyamandir & Junior College, Bhose',
      subtitle: '1st to 12th Std. Sainik Pattern Residential School & College',
      description: '4-acre scenic safe campus, military discipline, quality education and assured career success.',
      ctaPrimaryText: 'Apply for Admission',
      ctaSecondaryText: 'Download Brochure'
    },
    'slide-2': {
      badge: 'Sainik Pattern Residential Training',
      title: 'Assured Government Jobs & Careers After 12th',
      subtitle: 'NDA, Army, Navy, Airforce, Police, MPSC, UPSC',
      description: 'Daily morning & evening physical training, rifle shooting and competitive exam coaching alongside regular schooling.',
      ctaPrimaryText: 'Explore Courses',
      ctaSecondaryText: 'Campus Contact'
    },
    'slide-3': {
      badge: 'Proven Tradition of Academic Excellence',
      title: 'Gurukul Residential Science & Talent Academy',
      subtitle: 'NEET, JEE, MHT-CET, Scholarship, Navodaya School',
      description: 'Personalized mentorship, only 30 students per class, modern digital labs and expert coaching faculty.',
      ctaPrimaryText: 'About Gurukul Vidya Mandir And Jr.College Bhose',
      ctaSecondaryText: 'Watch Videos'
    }
  };

  // Bilingual resolution helper
  const getSlideText = () => {
    if (isMarathi) {
      return {
        badge: slide.badge,
        title: slide.title,
        subtitle: slide.subtitle,
        description: slide.description,
        ctaPrimaryText: (slide.ctaText || slide.ctaPrimary?.text || 'प्रवेश अर्ज करा').replace(/\s*\/\s*Apply$/i, ''),
        ctaSecondaryText: (slide.ctaSecondary?.text || 'माहिती पत्रक').replace(/\s*[\(\/]\s*Brochure\)?$/i, '')
      };
    }

    const enDefaults = DEFAULT_EN_SLIDES[slide.id] || null;
    const fallbackEn = enDefaults || DEFAULT_EN_SLIDES[`slide-${currentSlideIndex + 1}`] || DEFAULT_EN_SLIDES['slide-1'];
    const hasMarathiScript = (val) => typeof val === 'string' && /[\u0900-\u097F]/.test(val);

    const resolveEn = (enVal, rawVal, defaultVal) => {
      if (enVal && !hasMarathiScript(enVal)) return enVal;
      if (enDefaults) return defaultVal;
      if (rawVal && !hasMarathiScript(rawVal)) return rawVal;
      return defaultVal || rawVal;
    };

    const rawPrimaryCta = slide.ctaText || slide.ctaPrimary?.text;
    const rawSecondaryCta = slide.ctaSecondary?.text;

    return {
      badge: resolveEn(slide.badgeEn, slide.badge, fallbackEn.badge),
      title: resolveEn(slide.titleEn, slide.title, fallbackEn.title),
      subtitle: resolveEn(slide.subtitleEn, slide.subtitle, fallbackEn.subtitle),
      description: resolveEn(slide.descriptionEn, slide.description, fallbackEn.description),
      ctaPrimaryText: resolveEn(slide.ctaTextEn || slide.ctaPrimary?.textEn, rawPrimaryCta, fallbackEn.ctaPrimaryText),
      ctaSecondaryText: resolveEn(slide.ctaSecondaryTextEn || slide.ctaSecondary?.textEn, rawSecondaryCta, fallbackEn.ctaSecondaryText)
    };
  };

  const currentText = getSlideText();

  // Resolve target link for the primary CTA button
  const getPrimaryLink = () => {
    let link = slide.ctaLink || slide.ctaPrimary?.link;
    if (!link || link === '#' || link === '/') {
      if (currentSlideIndex === 1 || slide.id === 'slide-2') return '/courses';
      if (currentSlideIndex === 2 || slide.id === 'slide-3') return '/about';
      return '/admission-enquiry';
    }
    return link;
  };
  const primaryLink = getPrimaryLink();
  const primaryPhone = institution?.phones?.[0] || '9850449800';

  return (
    <section className="relative bg-gurukul-navy-950 text-white min-h-[450px] sm:min-h-[490px] lg:min-h-[505px] xl:min-h-[540px] flex flex-col justify-center overflow-hidden border-b border-gurukul-saffron-500/20">
      {/* Background slide image with cinematic overlay */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          key={resolvedImage}
          src={resolvedImage}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          onError={() => {
            if (rawImg && !failedImages[rawImg]) {
              setFailedImages(prev => ({ ...prev, [rawImg]: true }));
            }
          }}
          className="w-full h-full object-cover object-center animate-subtleZoom"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gurukul-navy-950/95 via-gurukul-navy-950/80 to-gurukul-navy-900/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-gurukul-navy-950/90 via-gurukul-navy-950/20 to-gurukul-navy-950/45" />
      </div>

      {/* Subtle decorative glow accents */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-gurukul-saffron-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-gurukul-gold-500/10 blur-3xl pointer-events-none" />
      <div className="absolute inset-0 opacity-[0.07] bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:22px_22px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 sm:py-10 lg:py-12 relative z-10 w-full flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center w-full">
          
          {/* Left Column: Primary Hero Narrative & CTAs */}
          <div key={currentSlideIndex} className="lg:col-span-7 space-y-3.5 sm:space-y-4 animate-slideUpFade">
            {currentText.badge && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gurukul-saffron-500/20 border border-gurukul-saffron-400/40 text-gurukul-saffron-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-gurukul-gold-400" />
                <span>{currentText.badge}</span>
              </div>
            )}

            <h1 className="text-2xl sm:text-4xl lg:text-[2.45rem] xl:text-[2.85rem] font-black tracking-tight leading-[1.18] text-white text-shadow">
              {currentText.title}
            </h1>

            <p className="text-sm sm:text-lg xl:text-xl text-gurukul-gold-400 font-extrabold tracking-tight">
              {currentText.subtitle}
            </p>

            <p className="text-xs sm:text-sm xl:text-base text-slate-200 leading-relaxed font-medium max-w-2xl">
              {currentText.description}
            </p>

            {/* Quick highlights badges */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/15 rounded-full text-[11px] sm:text-xs font-semibold backdrop-blur-md border border-white/15 transition-colors">
                <CheckCircle2 className="w-3.5 h-3.5 text-gurukul-saffron-400 shrink-0" />
                {isMarathi ? 'नो डोनेशन, थेट प्रवेश' : 'No Donation, Direct Admission'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/15 rounded-full text-[11px] sm:text-xs font-semibold backdrop-blur-md border border-white/15 transition-colors">
                <CheckCircle2 className="w-3.5 h-3.5 text-gurukul-saffron-400 shrink-0" />
                {isMarathi ? 'रोज सकाळ-संध्याकाळ मैदानी सराव' : 'Daily Morning & Evening Ground Drills'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/15 rounded-full text-[11px] sm:text-xs font-semibold backdrop-blur-md border border-white/15 transition-colors">
                <CheckCircle2 className="w-3.5 h-3.5 text-gurukul-saffron-400 shrink-0" />
                {isMarathi ? 'NDA, Army, Police भरती पूर्वतयारी' : 'NDA, Army & Police Recruitment Prep'}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2">
              <Button 
                to={primaryLink}
                variant="primary" 
                size="md" 
                className="btn-shimmer w-full sm:w-auto shadow-lg shadow-orange-600/35 hover:shadow-orange-500/50 hover:-translate-y-0.5 transition-all !py-3 !px-5 sm:!px-6 text-xs sm:text-sm font-bold"
              >
                <span>{currentText.ctaPrimaryText}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 shrink-0" />
              </Button>

              <Button 
                href={slide.ctaSecondary?.link || institution.brochureUrl || "https://bit.ly/3mUeaH6"} 
                target="_blank" 
                rel="noopener noreferrer"
                variant="outline" 
                size="md" 
                className="w-full sm:w-auto bg-white/10 text-white border-white/25 hover:bg-white/20 hover:text-white backdrop-blur-md !py-3 !px-5 text-xs sm:text-sm font-bold"
              >
                <Download className="w-4 h-4 mr-1.5 text-gurukul-saffron-400 shrink-0" />
                <span>{currentText.ctaSecondaryText}</span>
              </Button>
            </div>

            {/* Compact Mobile & Tablet Trust Strip (visible below lg) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 lg:hidden">
              <div className="px-3 py-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
                <p className="text-base sm:text-lg font-black text-gurukul-gold-400 leading-none">
                  {institution?.counters?.yearsOfExcellence || 15}+
                </p>
                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-200 mt-1 leading-tight">
                  {isMarathi ? 'वर्षे परंपरा' : 'Years Legacy'}
                </p>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
                <p className="text-base sm:text-lg font-black text-gurukul-saffron-400 leading-none">
                  {institution?.counters?.happyStudents || 5000}+
                </p>
                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-200 mt-1 leading-tight">
                  {isMarathi ? 'यशस्वी विद्यार्थी' : 'Alumni'}
                </p>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
                <p className="text-base sm:text-lg font-black text-emerald-400 leading-none">
                  {institution?.counters?.campusAcres || 4} {isMarathi ? 'एकर' : 'Ac.'}
                </p>
                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-200 mt-1 leading-tight">
                  {isMarathi ? 'CCTV कॅम्पस' : 'Safe Campus'}
                </p>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
                <p className="text-base sm:text-lg font-black text-sky-400 leading-none">1 : 30</p>
                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-200 mt-1 leading-tight">
                  {isMarathi ? 'वैयक्तिक लक्ष' : 'Class Ratio'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Glassmorphic Institutional Trust Card (Desktop) */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 hover:border-white/30 transition-colors rounded-3xl p-6 shadow-2xl space-y-5 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-gurukul-saffron-500 via-gurukul-gold-400 to-gurukul-saffron-500" />
              <div className="absolute -right-12 -top-12 w-36 h-36 rounded-full bg-gurukul-gold-400/10 blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gurukul-gold-400">
                    {isMarathi ? 'गुरुकुल विद्यामंदिर व ज्युनिअर कॉलेज, भोसे वैशिष्ट्ये' : 'Gurukul Vidya Mandir And Jr.College Bhose At a Glance'}
                  </span>
                  <h2 className="text-lg font-black text-white mt-0.5">
                    {isMarathi ? 'सैनिक पॅटर्न निवासी परंपरा' : 'Sainik Pattern Residential Legacy'}
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gurukul-saffron-500/20 border border-gurukul-saffron-400/40 flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/20 ring-1 ring-gurukul-gold-400/30">
                  <ShieldCheck className="w-6 h-6 text-gurukul-saffron-400" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/45 hover:bg-slate-950/65 border border-white/10 hover:border-gurukul-gold-400/35 hover:-translate-y-0.5 transition-all duration-200">
                  <p className="text-2xl font-black text-gurukul-gold-400 leading-none">
                    {institution?.counters?.yearsOfExcellence || 15}+
                  </p>
                  <p className="text-[11px] font-semibold text-slate-200 mt-1.5">
                    {isMarathi ? 'वर्षे शैक्षणिक परंपरा' : 'Years of Excellence'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/45 hover:bg-slate-950/65 border border-white/10 hover:border-gurukul-saffron-400/35 hover:-translate-y-0.5 transition-all duration-200">
                  <p className="text-2xl font-black text-gurukul-saffron-400 leading-none">
                    {institution?.counters?.happyStudents || 5000}+
                  </p>
                  <p className="text-[11px] font-semibold text-slate-200 mt-1.5">
                    {isMarathi ? 'यशस्वी विद्यार्थी व माजी सैनिक' : 'Successful Alumni'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/45 hover:bg-slate-950/65 border border-white/10 hover:border-emerald-400/35 hover:-translate-y-0.5 transition-all duration-200">
                  <p className="text-2xl font-black text-emerald-400 leading-none">
                    {institution?.counters?.campusAcres || 4} {isMarathi ? 'एकर' : 'Acres'}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-200 mt-1.5">
                    {isMarathi ? 'सुरक्षित CCTV कॅम्पस' : 'Safe CCTV Campus'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/45 hover:bg-slate-950/65 border border-white/10 hover:border-sky-400/35 hover:-translate-y-0.5 transition-all duration-200">
                  <p className="text-2xl font-black text-sky-400 leading-none">1 : 30</p>
                  <p className="text-[11px] font-semibold text-slate-200 mt-1.5">
                    {isMarathi ? 'वर्गात वैयक्तिक लक्ष' : 'Personal Attention'}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-3">
                <Link
                  to="/campus-visit"
                  className="inline-flex items-center gap-2 text-xs font-bold text-white hover:text-gurukul-gold-400 transition-colors"
                >
                  <Compass className="w-4 h-4 text-gurukul-saffron-400" />
                  <span>{isMarathi ? 'प्रत्यक्ष कॅम्पस भेट बुक करा' : 'Book a Campus Visit'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href={`tel:${primaryPhone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-gurukul-gold-400" />
                  <span>{primaryPhone}</span>
                </a>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Mobile Slide Dots (24x24px accessible touch targets) */}
      {effectiveSlides.length > 1 && (
        <div className="sm:hidden flex items-center justify-center gap-1 pb-4 relative z-20">
          {effectiveSlides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentSlideIndex(idx)}
              className="min-w-[24px] min-h-[24px] p-1 flex items-center justify-center rounded-full"
              title={`Slide ${idx + 1}`}
              aria-label={`Slide ${idx + 1}`}
            >
              <span
                className={`block h-2 rounded-full transition-all duration-300 ${
                  idx === currentSlideIndex ? 'w-7 bg-gurukul-saffron-500' : 'w-2 bg-white/50'
                }`}
              />
            </button>
          ))}
        </div>
      )}

      {/* Slide Navigation Controls */}
      {effectiveSlides.length > 1 && (
        <div className="absolute bottom-4 sm:bottom-5 left-4 sm:left-6 lg:left-8 z-20 hidden sm:flex items-center gap-2 bg-slate-950/40 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/15">
          <button
            type="button"
            onClick={() => setCurrentSlideIndex((prev) => (prev - 1 + effectiveSlides.length) % effectiveSlides.length)}
            className="p-1.5 rounded-full bg-white/10 hover:bg-gurukul-saffron-500 text-white transition-colors"
            title="Previous slide"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-0.5 px-1">
            {effectiveSlides.map((_, idx) => {
              const isCurrent = idx === currentSlideIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentSlideIndex(idx)}
                  className="min-w-[24px] min-h-[24px] p-1 flex items-center justify-center rounded-full"
                  title={`Slide ${idx + 1}`}
                  aria-label={`Slide ${idx + 1}`}
                >
                  {isCurrent ? (
                    <span className="relative block w-10 h-1.5 sm:h-2 rounded-full bg-white/25 overflow-hidden">
                      <span
                        key={currentSlideIndex}
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-gurukul-saffron-500 to-gurukul-gold-400 animate-hero-progress"
                      />
                    </span>
                  ) : (
                    <span className="block w-2 h-1.5 sm:h-2 rounded-full bg-white/50 hover:bg-white/80 transition-all duration-300" />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setCurrentSlideIndex((prev) => (prev + 1) % effectiveSlides.length)}
            className="p-1.5 rounded-full bg-white/10 hover:bg-gurukul-saffron-500 text-white transition-colors"
            title="Next slide"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
};
