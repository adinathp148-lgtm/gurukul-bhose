import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  Download, 
  ChevronRight, 
  ArrowUp, 
  Shield,
  ShieldCheck,
  Headset,
  LogIn,
  ExternalLink,
  ChevronUp,
  X
} from 'lucide-react';
import { useCMS } from '../../contexts/CMSContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getAdminPanelUrl, getTelecallerPanelUrl } from '../../services/navigation/navigationUrls';

export const Footer = ({ showStaffLink = true }) => {
  const { institution, websiteSettings } = useCMS();
  const { isMarathi } = useLanguage();
  const adminBaseUrl = getAdminPanelUrl();
  const telecallerBaseUrl = getTelecallerPanelUrl();

  const [crmMenuOpen, setCrmMenuOpen] = useState(false);
  const crmMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (crmMenuRef.current && !crmMenuRef.current.contains(event.target)) {
        setCrmMenuOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setCrmMenuOpen(false);
      }
    }
    if (crmMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [crmMenuOpen]);

  const crmUrls = {
    admin: `${adminBaseUrl}/admin/register`,
    adminLogin: `${adminBaseUrl}/admin/login`,
    adminDashboard: `${adminBaseUrl}/admin/dashboard`,
    adminProfile: `${adminBaseUrl}/admin/profile`,
    telecaller: `${telecallerBaseUrl}/login`,
    telecallerDashboard: `${telecallerBaseUrl}/dashboard`,
    login: `${adminBaseUrl}/admin/register`,
    telecallerRegister: `${telecallerBaseUrl}/register`,
    adminRegister: `${adminBaseUrl}/admin/register`
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasDevanagari = (str) => typeof str === 'string' && /[\u0900-\u097F]/.test(str);

  const defaultAddressMr = 'दंडोबा डोंगर पायथ्याला, यल्लामा मंदिर जवळ, मिरज-पंढरपूर हायवे लगत, नायरा पेट्रोल पंपाच्या मागे, भोसे, तालुका- मिरज, जिल्हा-सांगली.';
  const defaultAddressEn = 'Foothills of Dandoba, Near Yallamma Temple, Adjacent to Miraj-Pandharpur Highway, Behind Nayara Petrol Pump, Bhose, Tal. Miraj, Dist. Sangli.';

  const rawAddress = typeof institution?.address === 'object' && institution?.address !== null
    ? `${institution.address.line1 || ''}${institution.address.landmark ? ', ' + institution.address.landmark : ''}${institution.address.taluka ? (isMarathi ? ', ता. ' : ', Tal. ') + institution.address.taluka : ''}${institution.address.district ? (isMarathi ? ', जि. ' : ', Dist. ') + institution.address.district : ''}${institution.address.pincode ? ' - ' + institution.address.pincode : ''}`.replace(/^,\s*/, '')
    : (institution?.address || '');

  const formattedAddress = isMarathi
    ? (rawAddress || defaultAddressMr)
    : (institution?.addressEn || (rawAddress && !hasDevanagari(rawAddress) ? rawAddress : defaultAddressEn));

  const formattedPhones = Array.isArray(institution?.phones) && institution.phones.length > 0
    ? institution.phones.join(' / ')
    : (isMarathi ? '९८५०४४९८०० / ९८५०४४९८०८ / ७०२०२६०९६८' : '9850449800 / 9850449808 / 7020260968');

  const footerEmail = institution?.email || 'contact@gurukulbhose.com';
  const rawHours = institution?.workingHours || institution?.officeHours || '';
  const workingHours = isMarathi
    ? (rawHours ? rawHours.replace(/\s*\(Opened All 7 Days\)/i, ' (७ दिवस सुरू)') : 'सोमवार ते रविवार: सकाळी ९:०० ते संध्याकाळी ५:०० (७ दिवस सुरू)')
    : (institution?.workingHoursEn || (rawHours && !hasDevanagari(rawHours) ? rawHours : 'Monday - Sunday: 9:00 AM - 5:00 PM (Open All 7 Days)'));

  const taglineText = isMarathi
    ? (institution?.tagline || 'विद्यामंदिर व ज्युनिअर कॉलेज')
    : (institution?.taglineEn || (institution?.tagline && !hasDevanagari(institution.tagline) ? institution.tagline : 'Vidyamandir & Junior College'));

  const rawCopyright = websiteSettings?.footerCopyright;
  const copyrightText = isMarathi
    ? (rawCopyright || `© ${new Date().getFullYear()} गुरुकुल विद्यामंदिर व गुरुकुल जुनियर कॉलेज, भोसे. सर्व हक्क राखीव.`)
    : (websiteSettings?.footerCopyrightEn || (rawCopyright && !hasDevanagari(rawCopyright)
      ? rawCopyright
      : `© ${new Date().getFullYear()} Gurukul Vidya Mandir And Jr.College Bhose. All rights reserved.`));

  return (
    <footer className="bg-gurukul-navy-950 text-slate-300 relative border-t-4 border-gurukul-saffron-500">
      {/* Wave decorative top divider */}
      <div className="absolute top-0 left-0 right-0 -translate-y-full overflow-hidden leading-none pointer-events-none text-gurukul-navy-950">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-8 fill-current">
          <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.08,130.83,121.31,191.68,103.58Z"></path>
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* Column 1: School Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img 
                src="/gurukul-logo.png" 
                alt="Gurukul Vidya Mandir And Jr.College Bhose Logo" 
                width="48"
                height="48"
                loading="lazy"
                className="w-12 h-12 object-contain bg-white/10 backdrop-blur-sm rounded-xl p-1 shadow-lg shrink-0" 
              />
              <div>
                <h2 className="font-bold text-white text-sm sm:text-base leading-snug">{isMarathi ? 'गुरुकुल विद्यामंदिर व ज्युनिअर कॉलेज, भोसे' : 'Gurukul Vidya Mandir And Jr.College Bhose'}</h2>
                <p className="text-xs text-gurukul-saffron-400 font-medium">
                  {taglineText}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              {isMarathi
                ? 'गुरुकुल विद्यामंदिर व गुरुकुल जुनियर कॉलेज, भोसे (ता. मिरज, जि. सांगली). प्री-प्रायमरी (Nursery, LKG, UKG) व इ. १ ली ते १२ वी सैनिक पॅटर्न निवासी स्कूल व कॉलेज. १५ वर्षे अविरत सेवेत, शेकडो विद्यार्थी सरकारी नोकरीत कार्यरत.'
                : 'Gurukul Vidya Mandir And Jr.College Bhose (Miraj, Sangli). Pre-Primary (Nursery, LKG, UKG) & 1st to 12th Std. Sainik Pattern Residential School & College. 15 years in dedicated service with hundreds of successful alumni in civil & defence jobs.'}
            </p>

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-semibold text-yellow-400">
                <Shield className="w-3.5 h-3.5 text-gurukul-saffron-400" />
                <span>{isMarathi ? 'सैनिक पॅटर्न निवासी शिक्षण' : 'Sainik Pattern Residential Education'}</span>
              </span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h2 className="font-bold text-white text-sm mb-4 border-l-2 border-gurukul-saffron-500 pl-2.5">
              {isMarathi ? 'महत्त्वाचे दुवे' : 'Quick Links'}
            </h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'मुख्यपृष्ठ' : 'Home'}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'आमच्याबद्दल' : 'About Us'}
                </Link>
              </li>
              <li>
                <Link to="/staff" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'शिक्षक व कर्मचारी' : 'Faculty & Staff'}
                </Link>
              </li>
              <li>
                <Link to="/vidyamandir" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'गुरुकुल प्री-प्रायमरी' : 'Gurukul Pre-Primary'}
                </Link>
              </li>
              <li>
                <Link to="/gurukul-vidyamandir" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'गुरुकुल विद्यामंदिर (१ ली ते १० वी)' : 'Gurukul Vidyamandir (1st–10th)'}
                </Link>
              </li>
              <li>
                <Link to="/gurukul-junior-college" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'गुरुकुल जुनियर कॉलेज (११ वी १२ वी)' : 'Gurukul Junior College (11th & 12th)'}
                </Link>
              </li>
              <li>
                <Link to="/talent-search-academy" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'टॅलेंट सर्च अकॅडमी' : 'Talent Search Academy'}
                </Link>
              </li>
              <li>
                <Link to="/science-academy" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'सायन्स अकॅडमी' : 'Science Academy'}
                </Link>
              </li>
              <li>
                <Link to="/computer-institute" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'कम्प्युटर इन्स्टिट्यूट' : 'Computer Institute'}
                </Link>
              </li>
              <li>
                <Link to="/notices" className="hover:text-gurukul-saffron-400 transition-colors flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3 text-gurukul-saffron-500" /> {isMarathi ? 'सूचना पत्रक' : 'Notices & Bulletins'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact Details */}
          <div>
            <h2 className="font-bold text-white text-sm mb-4 border-l-2 border-gurukul-saffron-500 pl-2.5">
              {isMarathi ? 'कॅम्पस संपर्क' : 'Campus Contact'}
            </h2>
            <ul className="space-y-3 text-xs">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gurukul-saffron-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  {formattedAddress}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gurukul-saffron-400 shrink-0" />
                <span>{formattedPhones}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gurukul-saffron-400 shrink-0" />
                <a href={`mailto:${footerEmail}`} className="hover:underline">
                  {footerEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-gurukul-saffron-400 shrink-0" />
                <span>{workingHours}</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Admissions & Downloads */}
          <div className="space-y-4">
            <h2 className="font-bold text-white text-sm border-l-2 border-gurukul-saffron-500 pl-2.5">
              {isMarathi ? 'प्रवेश व माहिती पत्रक' : 'Admissions & Downloads'}
            </h2>
            <p className="text-xs text-slate-400">
              {isMarathi 
                ? 'चालू शैक्षणिक वर्षामध्ये प्री-प्रायमरी (Nursery, LKG, UKG), इ. १ ली ते १० वी मराठी व सेमी-इंग्रजी तसेच ११ वी व १२ वी सायन्स व आर्टस् प्रवेश सुरू आहेत.'
                : 'Admissions are open for Pre-Primary (Nursery, LKG, UKG), 1st to 10th Std. (Marathi & Semi-English Medium), and 11th & 12th Science and Arts.'}
            </p>

            <a 
              href={institution.brochureUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-colors"
            >
              <Download className="w-4 h-4 text-gurukul-saffron-400" />
              <span>{isMarathi ? 'माहिती पत्रक डाऊनलोड करा' : 'Download Information Brochure'}</span>
            </a>

            <Link 
              to="/admission-enquiry"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gurukul-saffron-600 hover:bg-gurukul-saffron-700 text-white text-xs font-bold shadow-md transition-colors"
            >
              <span>{isMarathi ? 'ऑनलाईन प्रवेश अर्ज' : 'Online Admission Enquiry'}</span>
            </Link>
          </div>

        </div>

        {/* Bottom copyright & back to top */}
        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 gap-4 text-center md:text-left">
          <p>{copyrightText}</p>
          
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 sm:gap-4 relative md:pr-16 2xl:pr-0">
            {/* Backdrop overlay when Admin Menu is open to prevent background buttons/text bleed */}
            {crmMenuOpen && (
              <div 
                className="fixed inset-0 bg-slate-950/70 backdrop-blur-[2px] z-[60] sm:z-40 transition-opacity animate-in fade-in duration-200"
                onClick={() => setCrmMenuOpen(false)}
                aria-hidden="true"
              />
            )}

            {/* Admin Profile & CRM Hub Popover Button */}
            <div className={`relative ${crmMenuOpen ? 'z-[70] sm:z-50' : ''}`} ref={crmMenuRef}>
              <button
                type="button"
                onClick={() => setCrmMenuOpen(!crmMenuOpen)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-all shadow-sm ${
                  crmMenuOpen 
                    ? 'bg-slate-800 border-yellow-400 text-yellow-300 ring-2 ring-yellow-400/20 shadow-lg' 
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 hover:border-yellow-400 text-yellow-400 hover:text-yellow-300'
                }`}
                title={isMarathi ? 'अ‍ॅडमिन व CRM प्रवेश पोर्टल' : 'Admin & CRM Portals'}
                aria-expanded={crmMenuOpen}
                aria-haspopup="true"
              >
                <Shield className="w-3.5 h-3.5 text-gurukul-saffron-400 shrink-0" />
                <span>{isMarathi ? 'अ‍ॅडमिन पॅनेल व CRM' : 'Admin Panel & CRM'}</span>
                <ChevronUp className={`w-3.5 h-3.5 text-yellow-400/80 transition-transform duration-200 shrink-0 ${crmMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* CRM & Admin Profile Popover Menu (centered in viewport on mobile, opens upward on desktop) */}
              {crmMenuOpen && (
                <div 
                  className="fixed inset-x-4 bottom-24 mx-auto max-w-sm z-[70] sm:absolute sm:inset-x-auto sm:bottom-full sm:right-0 sm:mb-3 sm:mx-0 sm:w-96 sm:max-w-[calc(100vw-2rem)] sm:z-50 bg-slate-900 rounded-2xl shadow-2xl shadow-black/95 border border-slate-700/90 py-3 animate-in fade-in slide-in-from-bottom-2 text-left ring-1 ring-white/10 overflow-hidden"
                  style={{ backgroundColor: '#0f172a' }}
                  role="menu"
                >
                  {/* Popover Header */}
                  <div 
                    className="px-4 py-2 border-b border-slate-800 flex items-center justify-between bg-slate-900"
                    style={{ backgroundColor: '#0f172a' }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-yellow-400/10 flex items-center justify-center">
                        <Shield className="w-3.5 h-3.5 text-yellow-400" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        {isMarathi ? 'अ‍ॅडमिन व CRM प्रवेश पोर्टल' : 'Admin & CRM Portals'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCrmMenuOpen(false)}
                      className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors"
                      aria-label="Close"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 1. Admin & Lead CRM (Unified Admin Panel) */}
                  <a
                    href={crmUrls.admin}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    onClick={() => setCrmMenuOpen(false)}
                    className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-800 transition-colors group bg-slate-900"
                    style={{ backgroundColor: '#0f172a' }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-orange-500/15 text-gurukul-saffron-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-gurukul-saffron-500 group-hover:text-white transition-colors">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-white group-hover:text-gurukul-saffron-400 transition-colors">
                          {isMarathi ? 'अ‍ॅडमिन CRM (Admin Panel)' : 'Admin CRM (Admin Panel)'}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-gurukul-saffron-400 shrink-0" />
                      </div>
                      <span className="block text-xs text-slate-400 mt-0.5">
                        {isMarathi ? 'सर्व लीड्स, प्रवेश अर्ज, CMS, प्रोफाईल व अहवाल' : 'All Leads, Enquiries, CMS, Profile & Reports'}
                      </span>
                    </div>
                  </a>

                  {/* 2. Telecaller CRM */}
                  <a
                    href={crmUrls.telecaller}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    onClick={() => setCrmMenuOpen(false)}
                    className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-800 border-t border-slate-800/80 transition-colors group bg-slate-900"
                    style={{ backgroundColor: '#0f172a' }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                      <Headset className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">
                          {isMarathi ? 'टेलिकॉलर पोर्टल (Telecaller CRM)' : 'Telecaller Portal (CRM)'}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-blue-400 shrink-0" />
                      </div>
                      <span className="block text-xs text-slate-400 mt-0.5">
                        {isMarathi ? 'असाइन केलेल्या लीड्स, कॉलिंग व फॉलो-अप' : 'Assigned Leads & Follow-ups'}
                      </span>
                    </div>
                  </a>

                  {/* 4. Direct Staff Login & Registration Links (100% solid footer) */}
                  <div 
                    className="mt-1 pt-2.5 border-t border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between text-xs bg-slate-950 rounded-b-xl gap-2"
                    style={{ backgroundColor: '#020617' }}
                  >
                    <a
                      href={crmUrls.login}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      onClick={() => setCrmMenuOpen(false)}
                      className="font-bold text-slate-200 hover:text-yellow-400 flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <LogIn className="w-3.5 h-3.5 text-gurukul-saffron-400 shrink-0" />
                      <span>{isMarathi ? 'थेट स्टाफ लॉगिन' : 'Staff Login'}</span>
                    </a>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={crmUrls.telecallerRegister}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        onClick={() => setCrmMenuOpen(false)}
                        className="font-bold text-emerald-400 hover:text-emerald-300 text-[11px] transition-colors"
                        title={isMarathi ? 'समुपदेशक नोंदणी' : 'Telecaller Register'}
                      >
                        {isMarathi ? '+ समुपदेशक नोंदणी' : '+ Register'}
                      </a>
                      <span className="text-slate-600">|</span>
                      <a
                        href={crmUrls.adminRegister}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        onClick={() => setCrmMenuOpen(false)}
                        className="font-bold text-blue-400 hover:text-blue-300 text-[11px] transition-colors"
                        title={isMarathi ? 'अ‍ॅडमिन नोंदणी' : 'Admin Register'}
                      >
                        {isMarathi ? '+ अ‍ॅडमिन नोंदणी' : '+ Admin'}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <span className="text-slate-700">•</span>
            <a 
              href={`${adminBaseUrl}/admin/register`} 
              target="_blank" 
              rel="noopener noreferrer nofollow" 
              className="hover:text-gurukul-saffron-400 transition-colors text-slate-400 hover:text-white"
            >
              {isMarathi ? 'अ‍ॅडमिन पोर्टल' : 'Admin Portal'}
            </a>
            <span className="text-slate-700">•</span>
            <button
              onClick={scrollToTop}
              className="flex items-center gap-1 hover:text-white transition-colors p-1.5 rounded-md hover:bg-slate-800"
              title="Back to Top"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Top</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
