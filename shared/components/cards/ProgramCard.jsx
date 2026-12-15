import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../contexts/LanguageContext';

export const ProgramCard = ({ program }) => {
  const { isMarathi } = useLanguage();

  const progMap = {
    vidyamandir: {
      title: 'Gurukul Vidyamandir (Pre-Primary & 1st to 10th)',
      shortDesc: 'Pre-Primary (Nursery, LKG, UKG) & Sainik Pattern Residential Marathi & Semi-English School',
      category: 'Pre-Primary & School'
    },
    'junior-college': {
      title: 'Gurukul Junior College (11th & 12th)',
      shortDesc: 'Sainik Pattern Residential Arts & Science Junior College',
      category: 'Junior College'
    },
    'talent-search': {
      title: 'Gurukul Residential Talent Search Academy',
      shortDesc: 'Specialized Competitive Exam & Scholarship Academy',
      category: 'Special Academy'
    },
    'science-academy': {
      title: 'Gurukul Residential Science Academy',
      shortDesc: 'NEET, JEE, PCMB, NDA & MHT-CET Foundation Academy',
      category: 'Science Academy'
    },
    'computer-institute': {
      title: 'Gurukul Computer Institute',
      shortDesc: 'MS-CIT, Tally Prime ERP & Typing Training',
      category: 'Computer Training'
    },
    'sports-academy': {
      title: 'Gurukul Sports & Defence Academy',
      shortDesc: 'Running Track, Obstacle Training, Karate & Rifle Shooting',
      category: 'Sports & Defence'
    }
  };

  const enInfo = progMap[program.id];
  const displayTitle = isMarathi ? program.title : (enInfo?.title || program.title);
  const displayShortDesc = isMarathi ? program.shortDesc : (enInfo?.shortDesc || program.shortDesc);
  const displayCategory = isMarathi ? program.category : (enInfo?.category || program.category);

  const rawImage = program.image || program.imageUrl || '';
  const displayImage = (!rawImage || rawImage.includes('photo-1544717305-2782549b5136'))
    ? '/images/gallery/campus-slide-1.jpg'
    : rawImage;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-gurukul-saffron-300/80 overflow-hidden shadow-soft hover:shadow-elevated hover:-translate-y-1.5 transition-all duration-300 flex flex-col group relative">
      <div className="h-0.5 w-full bg-gradient-to-r from-gurukul-saffron-500 via-gurukul-gold-400 to-gurukul-saffron-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="h-48 sm:h-52 overflow-hidden relative bg-slate-100">
        <img
          src={displayImage}
          alt={displayTitle}
          loading="lazy"
          onError={(e) => { e.currentTarget.src = '/images/gallery/campus-slide-1.jpg'; }}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gurukul-navy-950/80 via-black/20 to-transparent"></div>
        {displayCategory && (
          <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 text-[11px] font-bold bg-gurukul-navy-950/80 backdrop-blur-md border border-white/20 text-gurukul-gold-400 px-2.5 py-1 rounded-full shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-gurukul-saffron-500 shrink-0" aria-hidden="true" />
            <span>{displayCategory}</span>
          </span>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-lg font-bold text-gurukul-navy-900 group-hover:text-gurukul-saffron-600 transition-colors">
            {displayTitle}
          </h3>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {displayShortDesc}
          </p>

          <p className="text-xs text-slate-600 mt-3 leading-relaxed line-clamp-3">
            {program.fullDesc}
          </p>

          {program.highlights && (
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-1.5">
              {program.highlights.slice(0, 3).map((h, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="line-clamp-1">{h}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-6 mt-4 border-t border-slate-100 flex items-center justify-between">
          <Link
            to={program.slug}
            className="text-xs font-bold text-gurukul-navy-900 hover:text-gurukul-saffron-600 flex items-center gap-1 group/link"
          >
            <span>{isMarathi ? 'सविस्तर वाचा' : 'Read More'}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover/link:translate-x-1 transition-transform" />
          </Link>

          <Button to="/admission-enquiry" variant="primary" size="sm" className="btn-shimmer">
            {isMarathi ? 'प्रवेश चौकशी' : 'Apply'}
          </Button>
        </div>
      </div>
    </div>
  );
};
