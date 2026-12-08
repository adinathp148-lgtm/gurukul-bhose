import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, ArrowRight } from 'lucide-react';
import { useCMS } from '../../contexts/CMSContext';
import { useLanguage } from '../../contexts/LanguageContext';

const DEFAULT_MR_NOTICE = 'चालू शैक्षणिक वर्षामधील इयत्ता 5 वी ते 12 वी निवासी वर्गासाठी प्रवेश सुरु';
const DEFAULT_EN_NOTICE = 'Admissions Open for 5th to 12th Std. Sainik Pattern Residential School & Junior College';
const DEFAULT_NOTICE_LINK = '/admission-enquiry';

const cleanNoticeText = (text) => {
  const trimmed = String(text || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^(notice|सूचना)\s*[:\-–—]\s*/i, '').trim();
};

export const NoticeTicker = () => {
  const { websiteSettings, notices } = useCMS();
  const { isMarathi } = useLanguage();

  const tickerItems = useMemo(() => {
    const items = [];
    const seenTexts = new Set();

    const addItem = (id, rawText, link) => {
      const cleaned = cleanNoticeText(rawText);
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (seenTexts.has(key)) return;
      seenTexts.add(key);
      items.push({
        id,
        text: cleaned,
        link: link || DEFAULT_NOTICE_LINK,
      });
    };

    const customBar = websiteSettings?.announcementBar;
    const hasCustomAnnouncement = Boolean(customBar?.enabled && customBar?.text?.trim());

    if (hasCustomAnnouncement) {
      addItem(
        'primary-notice',
        customBar.text,
        customBar.linkUrl || customBar.link || DEFAULT_NOTICE_LINK
      );
    } else {
      addItem('primary-notice-mr', DEFAULT_MR_NOTICE, DEFAULT_NOTICE_LINK);
      if (!isMarathi) {
        addItem('primary-notice-en', DEFAULT_EN_NOTICE, DEFAULT_NOTICE_LINK);
      }
    }

    if (Array.isArray(notices)) {
      notices.forEach((notice, idx) => {
        if (
          notice &&
          notice.status !== 'draft' &&
          notice.isUrgent === true &&
          typeof notice.title === 'string' &&
          notice.title.trim()
        ) {
          addItem(
            notice.noticeId || notice.id || `urgent-notice-${idx}`,
            notice.title,
            '/notices'
          );
        }
      });
    }

    return items;
  }, [websiteSettings, notices, isMarathi]);

  if (tickerItems.length === 0) return null;

  const primaryLink = tickerItems[0]?.link || DEFAULT_NOTICE_LINK;
  const isPrimaryExternal = /^https?:\/\//i.test(primaryLink);

  const renderGroup = (isDuplicate = false) => (
    <div
      className={
        isDuplicate
          ? 'notice-marquee-duplicate min-w-full shrink-0 flex items-center justify-around gap-14 sm:gap-20 px-8 sm:px-12'
          : 'min-w-full shrink-0 flex items-center justify-around gap-14 sm:gap-20 px-8 sm:px-12'
      }
      aria-hidden={isDuplicate ? 'true' : undefined}
    >
      {tickerItems.map((item) => {
        const isExternal = /^https?:\/\//i.test(item.link);
        const linkClass =
          'inline-flex items-center gap-2.5 text-slate-100 hover:text-gurukul-gold-400 transition-colors font-semibold text-xs sm:text-[13px] tracking-normal whitespace-nowrap focus:outline-none focus:text-gurukul-gold-400';

        const content = (
          <>
            <span className="w-1.5 h-1.5 rounded-full bg-gurukul-gold-400 shrink-0" aria-hidden="true" />
            <span>{item.text}</span>
          </>
        );

        if (isExternal) {
          return (
            <a
              key={`${isDuplicate ? 'dup' : 'main'}-${item.id}`}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={isDuplicate ? -1 : undefined}
              className={linkClass}
            >
              {content}
            </a>
          );
        }

        return (
          <Link
            key={`${isDuplicate ? 'dup' : 'main'}-${item.id}`}
            to={item.link || DEFAULT_NOTICE_LINK}
            tabIndex={isDuplicate ? -1 : undefined}
            className={linkClass}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );

  const ctaClass =
    'hidden sm:inline-flex shrink-0 items-center gap-1 px-2.5 py-1 rounded-full bg-gurukul-saffron-500/20 hover:bg-gurukul-saffron-500 text-gurukul-saffron-300 hover:text-white border border-gurukul-saffron-400/35 text-[11px] font-bold transition-colors whitespace-nowrap';

  return (
    <div
      role="region"
      aria-label={isMarathi ? 'महत्त्वाची सूचना' : 'Important Notice'}
      className="w-full bg-gradient-to-r from-gurukul-navy-950 via-gurukul-navy-900 to-gurukul-navy-950 border-b border-gurukul-saffron-500/25 relative z-30"
    >
      <div className="w-full px-3 sm:px-4 lg:px-5 2xl:px-8 h-10 flex items-center gap-2.5 sm:gap-3">
        {/* Left Pinned Badge */}
        <div className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-gurukul-saffron-600 to-gurukul-saffron-500 text-white text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-gurukul-gold-400 animate-pulse" aria-hidden="true" />
          <Megaphone className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{isMarathi ? 'सूचना' : 'Notice'}</span>
        </div>

        {/* Center Auto-Scrolling Viewport with Smooth Edge Fade Masks */}
        <div className="flex-1 min-w-0 overflow-hidden relative">
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-10 bg-gradient-to-r from-gurukul-navy-950 via-gurukul-navy-900/80 to-transparent z-10"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-10 bg-gradient-to-l from-gurukul-navy-950 via-gurukul-navy-900/80 to-transparent z-10"
            aria-hidden="true"
          />
          <div className="notice-marquee-track">
            {renderGroup(false)}
            {renderGroup(true)}
          </div>
        </div>

        {/* Right Quick CTA Chip */}
        {isPrimaryExternal ? (
          <a
            href={primaryLink}
            target="_blank"
            rel="noopener noreferrer"
            className={ctaClass}
          >
            <span>{isMarathi ? 'प्रवेश अर्ज' : 'Apply Now'}</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </a>
        ) : (
          <Link to={primaryLink} className={ctaClass}>
            <span>{isMarathi ? 'प्रवेश अर्ज' : 'Apply Now'}</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
};

export default NoticeTicker;
