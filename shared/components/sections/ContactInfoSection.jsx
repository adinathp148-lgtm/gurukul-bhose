import React from 'react';
import { Phone, Mail, MapPin, Clock, ExternalLink } from 'lucide-react';
import { institutionInfo } from '../../data/initialData';
import { useLanguage } from '../../contexts/LanguageContext';

export const ContactInfoSection = ({ institution = institutionInfo }) => {
  const { isMarathi } = useLanguage();
  const primaryPhone = institution?.phones?.[0] || '9850449800';
  const allPhones = Array.isArray(institution?.phones) && institution.phones.length > 0
    ? institution.phones.join(' / ')
    : '9850449800 / 9850449808 / 7020260968';

  const hasDevanagari = (str) => typeof str === 'string' && /[\u0900-\u097F]/.test(str);

  const defaultAddressMr = 'दंडोबा डोंगर पायथ्याला, यल्लामा मंदिर जवळ, मिरज-पंढरपूर हायवे लगत, नायरा पेट्रोल पंपाच्या मागे, भोसे, तालुका- मिरज, जिल्हा-सांगली.';
  const defaultAddressEn = 'Foothills of Dandoba, Near Yallamma Temple, Adjacent to Miraj-Pandharpur Highway, Behind Nayara Petrol Pump, Bhose, Tal. Miraj, Dist. Sangli.';

  const rawAddress = typeof institution?.address === 'object' && institution?.address !== null
    ? `${institution.address.line1 || ''}${institution.address.landmark ? ', ' + institution.address.landmark : ''}${institution.address.taluka ? (isMarathi ? ', ता. ' : ', Tal. ') + institution.address.taluka : ''}${institution.address.district ? (isMarathi ? ', जि. ' : ', Dist. ') + institution.address.district : ''}${institution.address.pincode ? ' - ' + institution.address.pincode : ''}`.replace(/^,\s*/, '')
    : (institution?.address || '');

  const formattedAddress = isMarathi
    ? (rawAddress || defaultAddressMr)
    : (institution?.addressEn || (rawAddress && !hasDevanagari(rawAddress) ? rawAddress : defaultAddressEn));

  const rawHours = institution?.workingHours || institution?.officeHours || '';
  const workingHours = isMarathi
    ? (rawHours ? rawHours.replace(/\s*\(Opened All 7 Days\)/i, ' (७ दिवस सुरू)') : 'सोमवार ते रविवार: सकाळी ९:०० ते संध्याकाळी ५:०० (७ दिवस सुरू)')
    : (institution?.workingHoursEn || (rawHours && !hasDevanagari(rawHours) ? rawHours : 'Monday - Sunday: 9:00 AM - 5:00 PM (Open All 7 Days)'));
  const mapUrl = institution?.googleMapsUrl || 'https://maps.google.com/?q=Gurukul+Vidyamandir+Bhose+Miraj+Sangli+Maharashtra';
  const defaultSafeMapEmbed = 'https://maps.google.com/maps?q=Gurukul+Vidyamandir+Bhose+Miraj+Sangli+Maharashtra&t=&z=14&ie=UTF8&iwloc=&output=embed';
  const rawMapEmbed = institution?.mapEmbedUrl || '';
  const mapEmbed = (!rawMapEmbed || rawMapEmbed.includes('0x3bc1230000000001') || rawMapEmbed.includes('0x3bc13bae5763e7a7'))
    ? defaultSafeMapEmbed
    : rawMapEmbed;

  const phoneList = Array.isArray(institution?.phones) && institution.phones.length > 0
    ? institution.phones
    : ['9850449800', '9850449808', '7020260968'];

  return (
    <section className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-card grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-6 p-8 sm:p-10 space-y-6 flex flex-col justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gurukul-saffron-600 block">
            {isMarathi ? 'कॅम्पस संपर्क व पत्ता' : 'Campus Contact & Address'}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gurukul-navy-900 mt-1">
            {isMarathi ? 'प्रत्यक्ष संस्थेला भेट द्या' : 'Visit Our Campus In Person'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
            {isMarathi 
              ? 'पालकांनी पाल्यासह प्रत्यक्ष संस्थेला भेट देऊन निसर्गरम्य परिसर, वसतिगृह, वर्ग आणि क्रीडांगणाची पाहणी करावी.'
              : 'Parents are cordially invited to visit our scenic campus, hostels, modern classrooms, and athletic sports grounds.'}
          </p>

          <div className="mt-6 space-y-4 text-xs text-slate-700">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-gurukul-saffron-600 border border-orange-200/60 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="leading-relaxed">
                <strong className="block text-slate-900">{isMarathi ? 'पत्ता:' : 'Campus Address:'}</strong>
                {formattedAddress}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-gurukul-navy-900 border border-blue-200/60 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-slate-900">{isMarathi ? 'संपर्क क्रमांक:' : 'Admission Helpline:'}</strong>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                  {phoneList.map((num, idx) => (
                    <React.Fragment key={num}>
                      <a href={`tel:${num}`} className="font-semibold text-gurukul-navy-900 hover:text-gurukul-saffron-600 hover:underline">
                        {num}
                      </a>
                      {idx < phoneList.length - 1 && <span className="text-slate-300">/</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-slate-900">{isMarathi ? 'ईमेल:' : 'Official Email:'}</strong>
                <a href={`mailto:${institution?.email || 'contact@gurukulbhose.com'}`} className="text-gurukul-saffron-600 hover:underline font-semibold">
                  {institution?.email || 'contact@gurukulbhose.com'}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-200/60 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-slate-900">{isMarathi ? 'कार्यालयीन वेळ:' : 'Office Hours:'}</strong>
                <span>{workingHours}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
          <a
            href={`tel:${primaryPhone}`}
            className="text-xs font-bold text-white bg-gurukul-navy-900 hover:bg-gurukul-navy-950 px-5 py-3 rounded-xl shadow-sm hover:shadow transition-all text-center inline-flex items-center justify-center gap-2"
          >
            <Phone className="w-3.5 h-3.5 text-gurukul-saffron-400" />
            <span>{isMarathi ? 'आत्ताच कॉल करा' : 'Call Campus Now'}</span>
          </a>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-slate-700 hover:text-gurukul-saffron-600 bg-slate-100 hover:bg-orange-50 px-4 py-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>{isMarathi ? 'Google Maps उघडा' : 'Open in Google Maps'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Map iframe */}
      <div className="lg:col-span-6 relative min-h-[380px] lg:min-h-full bg-slate-100">
        <iframe
          src={mapEmbed}
          className="w-full h-full min-h-[380px] border-0 block"
          allowFullScreen=""
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Gurukul Vidya Mandir And Jr.College Bhose Campus Location"
        />
      </div>
    </section>
  );
};
