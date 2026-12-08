import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCMS } from '../../contexts/CMSContext';
import { useLanguage } from '../../contexts/LanguageContext';

const DEFAULT_NOTICE_TEXT = 'NOTICE : चालू शैक्षणिक वर्षामधील इयत्ता 5 वी ते 12 वी निवासी वर्गासाठी प्रवेश सुरु';
const DEFAULT_NOTICE_LINK = '/admission-enquiry';

const formatNoticeLabel = (text) => {
  const trimmed = String(text || '').trim();
  if (!trimmed) return '';
  if (/^(notice|सूचना)\s*[:\-–—]/i.test(trimmed)) {
    return trimmed;
  }
  return `NOTICE : ${trimmed}`;
};

export const NoticeTicker = () => {
  const { websiteSettings, notices } = useCMS();
  const { isMarathi } = useLanguage();

  const tickerItems = useMemo(() => {
    const items = [];
    const seenTexts = new Set();

    const customBar = websiteSettings?.announcementBar;
    const hasCustomAnnouncement = Boolean(customBar?.enabled && customBar?.text?.trim());

    const primaryText = formatNoticeLabel(
      hasCustomAnnouncement ? customBar.text : DEFAULT_NOTICE_TEXT
    );
    const primaryLink = hasCustomAnnouncement
      ? (customBar.linkUrl || customBar.link || DEFAULT_NOTICE_LINK)
      : DEFAULT_NOTICE_LINK;

    if (primaryText) {
      items.push({
        id: 'primary-notice',
        text: primaryText,
        link: primaryLink,
      });
      seenTexts.add(primaryText.toLowerCase());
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
          const formatted = formatNoticeLabel(notice.title);
          const key = formatted.toLowerCase();
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            items.push({
              id: notice.noticeId || notice.id || `urgent-notice-${idx}`,
              text: formatted,
              link: '/notices',
            });
          }
        }
      });
    }

    return items;
  }, [websiteSettings, notices]);

  if (tickerItems.length === 0) return null;

  const renderGroup = (isDuplicate = false) => (
    <div
      className={
        isDuplicate
          ? 'notice-marquee-duplicate min-w-full shrink-0 flex items-center justify-around gap-12 sm:gap-20 px-6 sm:px-10'
          : 'notice-marquee-group min-w-full shrink-0 flex items-center justify-around gap-12 sm:gap-20 px-6 sm:px-10'
      }
      aria-hidden={isDuplicate ? 'true' : undefined}
    >
      {tickerItems.map((item) => {
        const isExternal = /^https?:\/\//i.test(item.link);
        const linkClass =
          'text-black font-extrabold text-xs sm:text-sm md:text-[15px] leading-snug tracking-normal whitespace-nowrap hover:underline focus:outline-none focus:underline';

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
              {item.text}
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
            {item.text}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div
      role="region"
      aria-label={isMarathi ? 'महत्त्वाची सूचना' : 'Important Notice'}
      className="w-full bg-[#e31b23] px-1.5 sm:px-2.5 py-1 sm:py-1.5 shadow-xs relative z-30"
    >
      <div className="w-full bg-[#ffff00] rounded-lg sm:rounded-xl overflow-hidden py-1.5 sm:py-2">
        <div className="notice-marquee-track">
          {renderGroup(false)}
          {renderGroup(true)}
        </div>
      </div>
    </div>
  );
};

export default NoticeTicker;
