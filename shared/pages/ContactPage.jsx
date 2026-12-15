import React, { useState, useEffect } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { SEO } from '../components/common/SEO';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { ContactInfoSection } from '../components/sections/ContactInfoSection';
import { getWebsiteContent } from '../services/firestore/contentService';
import { useLanguage } from '../contexts/LanguageContext';

export const ContactPage = () => {
  const { isMarathi } = useLanguage();
  const [institution, setInstitution] = useState({});
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    subject: '',
    message: ''
  });

  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ loading: false, success: false, error: null });

  useEffect(() => {
    getWebsiteContent().then(res => setInstitution(res.data));
  }, []);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = isMarathi ? 'नाव आवश्यक आहे.' : 'Full name is required.';
    const cleanMobile = form.mobile.replace(/\D/g, '');
    if (!cleanMobile || cleanMobile.length < 10) {
      errs.mobile = isMarathi ? 'वैध १० अंकी मोबाईल नंबर आवश्यक आहे.' : 'Valid 10-digit mobile number is required.';
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = isMarathi ? 'वैध ईमेल पत्ता प्रविष्ट करा.' : 'Please enter a valid email address.';
    }
    if (!form.message.trim()) errs.message = isMarathi ? 'संदेश आवश्यक आहे.' : 'Message is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus({ loading: true, success: false, error: null });

    try {
      const { submitPublicAdmissionEnquiry } = await import('../services/firestore/crmService');
      const res = await submitPublicAdmissionEnquiry({
        parentName: form.name.trim(),
        studentName: form.subject.trim() || form.name.trim(),
        mobileNumber: form.mobile.replace(/\D/g, '').slice(-10),
        email: form.email.trim().toLowerCase(),
        admissionClass: 'संपर्क चौकशी (Contact Enquiry)',
        course: 'सामान्य संपर्क (Contact Page)',
        message: form.subject.trim() ? `[${form.subject.trim()}] ${form.message.trim()}` : form.message.trim(),
        leadSource: 'Website (Contact Page Form)',
        consent: true
      });

      if (res?.success) {
        setStatus({ loading: false, success: true, error: null });
        setForm({ name: '', mobile: '', email: '', subject: '', message: '' });
        setErrors({});
      } else {
        setStatus({
          loading: false,
          success: false,
          error: res?.message || (isMarathi ? 'संदेश पाठवताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.' : 'Unable to send message. Please try again.')
        });
      }
    } catch (err) {
      setStatus({
        loading: false,
        success: false,
        error: err?.message || (isMarathi ? 'सर्व्हरशी संपर्क होऊ शकला नाही. कृपया हेल्पलाइनवर कॉल करा.' : 'Could not reach server. Please call our helpline.')
      });
    }
  };

  return (
    <div className="space-y-16 pb-16">
      <SEO
        title={isMarathi ? 'कॅम्पस संपर्क व पत्ता | गुरुकुल विद्यामंदिर व ज्युनिअर कॉलेज, भोसे' : 'Campus Contact & Address | Gurukul Vidya Mandir And Jr.College Bhose'}
        description={isMarathi
          ? 'गुरुकुल भोसे संपर्क: दंडोबा डोंगर पायथ्याला, यल्लामा मंदिर जवळ, मिरज-पंढरपूर हायवे लगत, भोसे, ता. मिरज, जि. सांगली. फोन: ९८५०४४९८०० / ९८५०४४९८०८.'
          : 'Contact Gurukul Vidya Mandir And Jr.College Bhose: Foothills of Dandoba, Near Yallamma Temple, Miraj-Pandharpur Highway, Bhose, Tal. Miraj, Dist. Sangli. Phone: 9850449800 / 9850449808.'}
      />

      <PageHeader
        badge={isMarathi ? 'थेट संपर्क' : 'Direct Contact'}
        title={isMarathi ? 'आमच्याशी संपर्क साधा' : 'Contact Us'}
        subtitle={isMarathi
          ? 'प्रवेश माहिती, कॅम्पस भेट, वसतिगृह पाहणी व समुपदेशनासाठी थेट संपर्क करा'
          : 'Get in touch for admission details, campus visits, hostel tours, and personal counseling'}
        breadcrumbs={[{ label: isMarathi ? 'संपर्क' : 'Contact Us' }]}
      />

      {/* Main Info Section & Google Maps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ContactInfoSection institution={institution} />
      </section>

      {/* Contact Enquiry Interface */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="text-center max-w-lg mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-gurukul-saffron-600 block">
              {isMarathi ? 'संदेश पाठवा' : 'Send a Message'}
            </span>
            <h2 className="text-2xl font-black text-gurukul-navy-900 mt-1">
              {isMarathi ? 'ऑनलाईन चौकशी संदेश' : 'Online Enquiry Form'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isMarathi
                ? 'खालील फॉर्म भरा, आमचे प्रतिनिधी २४ तासांत आपल्याशी संपर्क साधतील.'
                : 'Fill out the form below and our team will contact you within 24 hours.'}
            </p>
          </div>

          {status.success ? (
            <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="font-bold text-lg text-emerald-950">
                {isMarathi ? 'आपला संदेश यशस्वीपणे प्राप्त झाला आहे!' : 'Your message has been received!'}
              </h3>
              <p className="text-xs text-emerald-800 max-w-md mx-auto">
                {isMarathi
                  ? 'गुरुकुल भोसे प्रशासकीय कार्यालय लवकरच आपल्याशी फोन किंवा ईमेलवर संपर्क करेल.'
                  : 'Gurukul Vidya Mandir And Jr.College Bhose administration will contact you shortly via phone or email.'}
              </p>
              <button
                onClick={() => setStatus({ loading: false, success: false, error: null })}
                className="text-xs font-bold text-emerald-900 underline mt-3 inline-block"
              >
                {isMarathi ? 'आणखी एक संदेश पाठवा' : 'Send another message'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {status.error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{status.error}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMarathi ? 'आपले पूर्ण नाव *' : 'Your Full Name *'}
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={isMarathi ? 'उदा. श्री. संतोष माने' : 'e.g. Mr. Santosh Mane'}
                    className={`w-full text-xs px-3.5 py-2.5 border rounded-lg focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none ${
                      errors.name ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                    }`}
                  />
                  {errors.name && <p className="text-[11px] text-red-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMarathi ? 'मोबाईल नंबर *' : 'Mobile Number *'}
                  </label>
                  <input
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder={isMarathi ? '१० अंकी मोबाईल नंबर' : '10-digit mobile number'}
                    className={`w-full text-xs px-3.5 py-2.5 border rounded-lg focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none ${
                      errors.mobile ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                    }`}
                  />
                  {errors.mobile && <p className="text-[11px] text-red-600 mt-1">{errors.mobile}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMarathi ? 'ईमेल पत्ता (पर्यायी)' : 'Email Address (Optional)'}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full text-xs px-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none"
                  />
                  {errors.email && <p className="text-[11px] text-red-600 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMarathi ? 'विषय' : 'Subject'}
                  </label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder={isMarathi ? 'उदा. ५ वी प्रवेश विचारणा' : 'e.g. Class 5th Admission Enquiry'}
                    className="w-full text-xs px-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMarathi ? 'संदेश / विचारणा *' : 'Message / Enquiry *'}
                </label>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder={isMarathi ? 'आपला प्रश्न किंवा विचारणा येथे लिहा...' : 'Write your question or enquiry here...'}
                  className={`w-full text-xs px-3.5 py-2.5 border rounded-lg focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none ${
                    errors.message ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                  }`}
                />
                {errors.message && <p className="text-[11px] text-red-600 mt-1">{errors.message}</p>}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={status.loading}
                className="w-full font-bold uppercase tracking-wider"
              >
                <Send className="w-4 h-4 mr-2" />
                <span>{isMarathi ? 'संदेश पाठवा' : 'Send Message'}</span>
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
