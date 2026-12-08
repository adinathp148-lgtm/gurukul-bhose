import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Save,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Gauge
} from 'lucide-react';
import { useCMS } from '../../contexts/CMSContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  DEFAULT_ANNOUNCEMENT_BAR,
  normalizeAnnouncementBar
} from '../../services/firestore/cmsService';
import { NoticeTicker } from '../common/NoticeTicker';

const LINK_PRESETS = [
  { value: '/admission-enquiry', label: 'Admission Enquiry (/admission-enquiry)' },
  { value: '/notices', label: 'Notices Page (/notices)' },
  { value: '/campus-visit', label: 'Book Campus Visit (/campus-visit)' },
  { value: '/courses', label: 'Courses (/courses)' },
  { value: '/contact', label: 'Contact Us (/contact)' }
];

export const NoticeBarEditorCard = ({ value = null, onChange = null }) => {
  const { websiteSettings, updateSettings } = useCMS();
  const { isMarathi } = useLanguage();

  const isControlled = value !== null && typeof onChange === 'function';

  const [localDraft, setLocalDraft] = useState(() =>
    normalizeAnnouncementBar(websiteSettings?.announcementBar)
  );
  const [previewLang, setPreviewLang] = useState(isMarathi ? 'mr' : 'en');
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!isControlled && websiteSettings?.announcementBar) {
      setLocalDraft(normalizeAnnouncementBar(websiteSettings.announcementBar));
    }
  }, [isControlled, websiteSettings]);

  const data = isControlled ? normalizeAnnouncementBar(value) : localDraft;

  const updateField = (patch) => {
    const next = normalizeAnnouncementBar({ ...data, ...patch });
    if (isControlled) {
      onChange(next);
    } else {
      setLocalDraft(next);
    }
    if (feedback) setFeedback(null);
  };

  const handleToggleEnabled = async () => {
    if (toggling || saving) return;
    const prev = data;
    const nextEnabled = !prev.enabled;
    const next = normalizeAnnouncementBar({ ...prev, enabled: nextEnabled });

    if (isControlled) {
      onChange(next);
    } else {
      setLocalDraft(next);
    }

    setToggling(true);
    setFeedback(null);
    try {
      await updateSettings({ announcementBar: next });
      setFeedback({
        type: 'success',
        text: nextEnabled
          ? (isMarathi ? 'नोटीस बार आता वेबसाईटवर सक्रिय आहे!' : 'Notice Bar is now visible on the website!')
          : (isMarathi ? 'नोटीस बार वेबसाईटवरून तात्पुरता बंद केला आहे.' : 'Notice Bar has been hidden from the website.')
      });
    } catch (err) {
      if (isControlled) {
        onChange(prev);
      } else {
        setLocalDraft(prev);
      }
      setFeedback({
        type: 'error',
        text: err.message || (isMarathi ? 'स्थिती बदलताना त्रुटी आली.' : 'Failed to update Notice Bar visibility.')
      });
    } finally {
      setToggling(false);
    }
  };

  const handleReset = () => {
    const resetVal = { ...DEFAULT_ANNOUNCEMENT_BAR };
    if (isControlled) {
      onChange(resetVal);
    } else {
      setLocalDraft(resetVal);
    }
    setFeedback({
      type: 'success',
      text: isMarathi
        ? 'मूळ डिफॉल्ट नोटीस बार मजकूर लोड केला (जतन करण्यासाठी सेव्ह करा).'
        : 'Default notice bar values loaded (click Save to publish).'
    });
  };

  const handleSaveStandalone = async () => {
    if (data.enabled && !data.text.trim() && !data.textEn.trim()) {
      setFeedback({
        type: 'error',
        text: isMarathi
          ? 'कृपया मराठी किंवा इंग्रजीमध्ये किमान एक नोटीस मजकूर भरा.'
          : 'Please enter notice text in Marathi or English.'
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await updateSettings({ announcementBar: data });
      setFeedback({
        type: 'success',
        text: isMarathi
          ? 'स्क्रोलिंग नोटीस बार यशस्वीरीत्या अद्यतनित केला!'
          : 'Scrolling notice bar updated and published!'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || (isMarathi ? 'नोटीस बार जतन करताना त्रुटी आली.' : 'Failed to save notice bar.')
      });
    } finally {
      setSaving(false);
    }
  };

  const speedOptions = [
    { id: 'slow', label: isMarathi ? 'धीमा (Slow)' : 'Slow' },
    { id: 'normal', label: isMarathi ? 'मध्यम (Normal)' : 'Normal' },
    { id: 'fast', label: isMarathi ? 'वेगवान (Fast)' : 'Fast' }
  ];

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-gurukul-saffron-600 border border-orange-200/70 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-gurukul-navy-900">
                {isMarathi
                  ? 'शीर्ष स्क्रोलिंग नोटीस बार (Scrolling Notice Bar)'
                  : 'Top Scrolling Notice Bar'}
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  data.enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {data.enabled ? (
                  <>
                    <Eye className="w-3 h-3" />
                    <span>{isMarathi ? 'सक्रिय (Active)' : 'Active'}</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" />
                    <span>{isMarathi ? 'लपवलेले (Hidden)' : 'Hidden'}</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isMarathi
                ? 'वेबसाईटच्या सर्व हिरो बॅनरवर दिसणारी स्क्रोलिंग सूचना पट्टी संपादित करा.'
                : 'Customize the auto-scrolling notice bar displayed above every public hero banner.'}
            </p>
          </div>
        </div>

        {/* Enable/Disable Toggle */}
        <div className="inline-flex items-center gap-2.5 self-start sm:self-center shrink-0 select-none">
          <span className="text-xs font-bold text-slate-600">
            {toggling
              ? (isMarathi ? 'जतन होत आहे...' : 'Saving...')
              : data.enabled
                ? (isMarathi ? 'दाखवा' : 'Visible')
                : (isMarathi ? 'बंद' : 'Off')}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={data.enabled}
            aria-label={isMarathi ? 'नोटीस बार दाखवा किंवा लपवा' : 'Toggle Notice Bar visibility'}
            disabled={toggling || saving}
            onClick={handleToggleEnabled}
            className={`relative inline-flex items-center w-11 h-6 p-0.5 rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-gurukul-saffron-500 focus-visible:ring-offset-2 ${
              data.enabled ? 'bg-gurukul-saffron-600' : 'bg-slate-300'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                data.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Live 1:1 Preview Box */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {isMarathi ? 'लाईव्ह प्रिव्ह्यू (Live Preview)' : 'Live Preview'}
          </span>
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setPreviewLang('mr')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                previewLang === 'mr'
                  ? 'bg-white text-gurukul-navy-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              मराठी
            </button>
            <button
              type="button"
              onClick={() => setPreviewLang('en')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                previewLang === 'en'
                  ? 'bg-white text-gurukul-navy-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="rounded-xl overflow-hidden border border-slate-200 shadow-xs bg-slate-900">
          {data.enabled ? (
            <NoticeTicker previewConfig={data} previewLanguage={previewLang} />
          ) : (
            <div className="h-10 px-4 flex items-center justify-center text-xs font-semibold text-slate-400 bg-slate-900">
              {isMarathi
                ? 'नोटीस बार सध्या बंद आहे (वेबसाईटवर दिसणार नाही)'
                : 'Notice Bar is currently hidden on the public website'}
            </div>
          )}
        </div>
      </div>

      {/* Inline Feedback (Standalone Mode) */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Text Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            {isMarathi ? 'मराठी सूचना मजकूर (Marathi Notice Text)' : 'Marathi Notice Text'}
          </label>
          <textarea
            rows={2}
            value={data.text}
            onChange={(e) => updateField({ text: e.target.value })}
            placeholder="उदा. चालू शैक्षणिक वर्षामधील इयत्ता 5 वी ते 12 वी निवासी वर्गासाठी प्रवेश सुरु"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-gurukul-saffron-400 outline-none resize-y"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            {isMarathi
              ? 'एकापेक्षा जास्त सूचना स्क्रोल करण्यासाठी प्रत्येक सूचना नवीन ओळीवर (Enter दाबून) लिहा.'
              : 'Tip: Put multiple notices on separate lines to scroll several announcements in sequence.'}
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            {isMarathi ? 'इंग्रजी सूचना मजकूर (English Notice Text)' : 'English Notice Text (Optional)'}
          </label>
          <textarea
            rows={2}
            value={data.textEn}
            onChange={(e) => updateField({ textEn: e.target.value })}
            placeholder="e.g. Admissions Open for 5th to 12th Std. Sainik Pattern Residential School & Junior College"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-gurukul-saffron-400 outline-none resize-y"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            {isMarathi
              ? 'रिकामे ठेवल्यास इंग्रजी मोडमध्येही मराठी मजकूर दिसेल.'
              : 'If left blank, Marathi text will be displayed in English mode as well.'}
          </p>
        </div>
      </div>

      {/* Badge Labels & Scroll Speed */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            {isMarathi ? 'बॅज लेबल (मराठी)' : 'Badge Label (Marathi)'}
          </label>
          <input
            type="text"
            value={data.badgeText}
            onChange={(e) => updateField({ badgeText: e.target.value })}
            placeholder="सूचना"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            {isMarathi ? 'बॅज लेबल (English)' : 'Badge Label (English)'}
          </label>
          <input
            type="text"
            value={data.badgeTextEn}
            onChange={(e) => updateField({ badgeTextEn: e.target.value })}
            placeholder="Notice"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-gurukul-saffron-600" />
            <span>{isMarathi ? 'स्क्रोल गती (Speed)' : 'Scroll Speed'}</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
            {speedOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateField({ speed: opt.id })}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  data.speed === opt.id
                    ? 'bg-gurukul-navy-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Action Button Settings */}
      <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.showButton}
              onChange={(e) => updateField({ showButton: e.target.checked })}
              className="w-4 h-4 rounded text-gurukul-saffron-600 focus:ring-gurukul-saffron-500"
            />
            <span className="text-xs sm:text-sm font-bold text-slate-800">
              {isMarathi ? 'उजवीकडे कृती बटन दाखवा (Show Action Button)' : 'Show Right Action Button'}
            </span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.includeUrgentNotices}
              onChange={(e) => updateField({ includeUrgentNotices: e.target.checked })}
              className="w-4 h-4 rounded text-gurukul-saffron-600 focus:ring-gurukul-saffron-500"
            />
            <span className="text-xs font-semibold text-slate-700">
              {isMarathi
                ? 'प्रकाशित Urgent सूचना आपोआप जोडा'
                : 'Auto-include published Urgent notices'}
            </span>
          </label>
        </div>

        {data.showButton && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                {isMarathi ? 'बटन मजकूर (मराठी)' : 'Button Text (Marathi)'}
              </label>
              <input
                type="text"
                value={data.buttonText}
                onChange={(e) => updateField({ buttonText: e.target.value, linkText: e.target.value })}
                placeholder="प्रवेश अर्ज"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-gurukul-saffron-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                {isMarathi ? 'बटन मजकूर (English)' : 'Button Text (English)'}
              </label>
              <input
                type="text"
                value={data.buttonTextEn}
                onChange={(e) => updateField({ buttonTextEn: e.target.value })}
                placeholder="Apply Now"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-gurukul-saffron-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                {isMarathi ? 'टार्गेट लिंक (Target Link)' : 'Target Link'}
              </label>
              <input
                type="text"
                list="notice-bar-link-presets"
                value={data.link}
                onChange={(e) => updateField({ link: e.target.value, linkUrl: e.target.value })}
                placeholder="/admission-enquiry"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-gurukul-saffron-400"
              />
              <datalist id="notice-bar-link-presets">
                {LINK_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </datalist>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions (Standalone mode in Notices CMS) */}
      {!isControlled && (
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isMarathi ? 'मूळ नोटीस रीसेट करा' : 'Reset to Default Notice'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveStandalone}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gurukul-saffron-600 hover:bg-gurukul-saffron-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow hover:shadow-md transition-all cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>
              {saving
                ? (isMarathi ? 'जतन होत आहे...' : 'Saving...')
                : (isMarathi ? 'नोटीस बार जतन करा' : 'Save Notice Bar')}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default NoticeBarEditorCard;
