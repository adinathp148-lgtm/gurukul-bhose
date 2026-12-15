import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Phone, ShieldCheck } from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../contexts/LanguageContext';

export const CTASection = ({
  title,
  subtitle,
  brochureUrl = "https://bit.ly/3mUeaH6",
  phone = "9850449800"
}) => {
  const { isMarathi } = useLanguage();

  const defaultTitle = isMarathi 
    ? "चालू शैक्षणिक वर्षासाठी प्रवेश सुरू!" 
    : "Admissions Open for Current Academic Session!";
  const defaultSubtitle = isMarathi 
    ? "प्री-प्रायमरी (Nursery, LKG, UKG) व इ. १ ली ते १२ वी सैनिक पॅटर्न निवासी स्कूल व कॉलेज • थेट प्रवेश, नो डोनेशन" 
    : "Pre-Primary (Nursery, LKG, UKG) & 1st to 12th Std. Sainik Pattern Residential School & College • Direct Admission, No Donation";

  const displayTitle = title || defaultTitle;
  const displaySubtitle = subtitle || defaultSubtitle;

  return (
    <section className="bg-gradient-to-br from-gurukul-saffron-700 via-gurukul-saffron-600 to-orange-600 text-white rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden border border-orange-400/30">
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:18px_18px] pointer-events-none" />
      <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-white/15 blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-gurukul-gold-400/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/20 text-yellow-300 text-xs font-bold uppercase tracking-wider backdrop-blur-sm border border-white/15">
          <ShieldCheck className="w-4 h-4" />
          <span>{isMarathi ? 'मर्यादित जागा शिल्लक' : 'Limited Seats Available - Apply Today'}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight">
          {displayTitle}
        </h2>

        <p className="text-sm sm:text-base text-orange-100 font-medium max-w-2xl mx-auto">
          {displaySubtitle}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
          <Button
            to="/admission-enquiry"
            variant="secondary"
            size="lg"
            className="btn-shimmer w-full sm:w-auto bg-gurukul-navy-950 hover:bg-black text-white shadow-xl hover:-translate-y-0.5 transition-all"
          >
            <span>{isMarathi ? 'ऑनलाईन प्रवेश नोंदणी' : 'Apply Online for Admission'}</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>

          <Button
            href={brochureUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="outline"
            size="lg"
            className="w-full sm:w-auto bg-white text-slate-900 border-white hover:bg-slate-100 hover:-translate-y-0.5 transition-all shadow-lg"
          >
            <Download className="w-4 h-4 mr-1.5 text-gurukul-saffron-600" />
            <span>{isMarathi ? 'माहिती पत्रक' : 'Download Brochure'}</span>
          </Button>

          <a
            href={`tel:${phone}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 rounded-xl px-4 py-3 transition-all"
          >
            <Phone className="w-4 h-4 text-yellow-300" />
            <span>{phone}</span>
          </a>
        </div>
      </div>
    </section>
  );
};
