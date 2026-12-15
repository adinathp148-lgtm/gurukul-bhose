import React from 'react';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage, translations } from '../../contexts/LanguageContext';

export const WhyChooseUsSection = ({ features = [], brochureUrl = 'https://bit.ly/3mUeaH6' }) => {
  const { isMarathi } = useLanguage();
  const dualFeatures = translations.whyChooseUs?.features || [];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-gurukul-navy-900 via-slate-900 to-gurukul-navy-950 text-white rounded-3xl p-8 sm:p-12 shadow-2xl border border-white/10">
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-gurukul-saffron-500 to-transparent pointer-events-none" />
      <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gurukul-saffron-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-gurukul-gold-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 text-center max-w-3xl mx-auto mb-10">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gurukul-saffron-500/15 border border-gurukul-saffron-400/30 text-xs font-bold uppercase tracking-wider text-gurukul-saffron-300">
          <span className="w-1.5 h-1.5 rounded-full bg-gurukul-gold-400 shrink-0" aria-hidden="true" />
          <span>{isMarathi ? 'आमची वैशिष्ट्ये' : 'Why Choose Gurukul Vidya Mandir And Jr.College Bhose'}</span>
        </span>
        <h2 className="text-2xl sm:text-3xl font-black mt-3">
          {isMarathi ? 'सैनिक पॅटर्न निवासी शिक्षणाची प्रमुख वैशिष्ट्ये' : 'Key Pillars of Sainik Pattern Residential Education'}
        </h2>
        <div className="w-16 h-1 rounded-full bg-gradient-to-r from-gurukul-saffron-500 to-gurukul-gold-400 mx-auto mt-3" aria-hidden="true" />
        <p className="text-xs sm:text-sm text-slate-300 mt-3">
          {isMarathi 
            ? 'नो डोनेशन • थेट प्रवेश • रोज सकाळ-संध्याकाळ ग्राऊंड • बारावी नंतर हमखास सरकारी नोकरी'
            : 'No Donation • Direct Admission • Daily Ground Drills • Assured Government Jobs After 12th'}
        </p>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-200">
        {dualFeatures.map((item, idx) => (
          <div 
            key={idx} 
            className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.11] hover:border-gurukul-saffron-400/40 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200"
          >
            <div className="w-7 h-7 rounded-lg bg-gurukul-saffron-500/20 border border-gurukul-saffron-400/30 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-4 h-4 text-gurukul-saffron-400" />
            </div>
            <span className="leading-relaxed">
              {isMarathi ? item.mr : item.en}
            </span>
          </div>
        ))}
      </div>

      <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="w-5 h-5 text-gurukul-saffron-400" />
          <span>{isMarathi ? '१५ वर्षांची गौरवशाली शैक्षणिक व क्रीडा परंपरा' : '15 Years of Glorious Academic & Sports Heritage'}</span>
        </div>

        <Button
          href={brochureUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="primary"
          size="md"
          className="btn-shimmer w-full sm:w-auto shadow-lg shadow-orange-600/25 hover:-translate-y-0.5 transition-all text-center"
        >
          <Download className="w-4 h-4 mr-2" />
          <span>{isMarathi ? 'अधिकृत माहिती पत्रक डाऊनलोड करा' : 'Download Official Information Brochure (PDF)'}</span>
        </Button>
      </div>
    </section>
  );
};

