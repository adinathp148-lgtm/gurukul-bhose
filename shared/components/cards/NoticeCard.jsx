import React from 'react';
import { Calendar, Download, AlertCircle, FileText } from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../contexts/LanguageContext';

export const NoticeCard = ({ notice, onOpenModal }) => {
  const { isMarathi } = useLanguage();

  return (
    <div
      className={`p-6 rounded-2xl border border-l-4 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between ${
        notice.isImportant
          ? 'bg-gradient-to-br from-amber-50/80 via-white to-orange-50/40 border-amber-300 border-l-red-600 shadow-md hover:shadow-elevated ring-1 ring-amber-300/40'
          : 'bg-white border-slate-200/90 border-l-gurukul-saffron-500 shadow-soft hover:shadow-card'
      }`}
    >
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            {notice.isImportant && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-700 text-white tracking-wider shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-pulse" aria-hidden="true" />
                <AlertCircle className="w-3 h-3" />
                <span>{isMarathi ? 'महत्त्वाचे' : 'Important'}</span>
              </span>
            )}
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/60">
              {notice.category}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{isMarathi ? 'तारीख:' : 'Date:'} {notice.date || notice.publishedAt}</span>
          </div>
        </div>

        <h3 className="text-base font-bold text-gurukul-navy-900 leading-snug">
          {notice.title}
        </h3>

        <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-3">
          {notice.description}
        </p>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200/60 flex items-center justify-between gap-3 flex-wrap">
        {onOpenModal ? (
          <button
            onClick={() => onOpenModal(notice)}
            className="text-xs font-bold text-gurukul-navy-900 hover:text-gurukul-saffron-600 flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-gurukul-saffron-500" />
            <span>{isMarathi ? 'संपूर्ण सूचना वाचा' : 'Read Full Notice'}</span>
          </button>
        ) : (
          <div></div>
        )}

        {(notice.downloadLink || notice.attachmentUrl || notice.fileUrl) && (
          <a
            href={notice.downloadLink || notice.attachmentUrl || notice.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gurukul-saffron-700 hover:text-gurukul-saffron-800 bg-orange-50 hover:bg-orange-100 border border-orange-200/70 px-3 py-1 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="truncate max-w-[180px]">{notice.pdfName || notice.fileName || (isMarathi ? 'परिपत्रक डाऊनलोड करा' : 'Download Circular (PDF)')}</span>
          </a>
        )}
      </div>
    </div>
  );
};
