import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowRight, AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { getPublicWebsiteUrl } from '../../services/navigation/navigationUrls';

export const AdminLoginPage = () => {
  const { currentUser, login, logout, requestPasswordReset } = useAuth();
  const { isMarathi } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(location.state?.errorMessage || null);
  const [successMessage, setSuccessMessage] = useState(location.state?.successMessage || null);
  const [loading, setLoading] = useState(false);

  const isCurrentUserAdmin = Boolean(
    currentUser &&
    (currentUser.role === 'admin' || currentUser.role === 'super_admin' || currentUser.role === 'superadmin') &&
    currentUser.status === 'active'
  );

  // Clear credentials on mount or navigation unless explicitly passed from registration
  useEffect(() => {
    if (!location.state?.registeredEmail) {
      setEmail('');
    }
    setPassword('');
  }, [location.key]);

  // Password reset modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState({ loading: false, message: null, error: null });

  const rawFrom = location.state?.from?.pathname || '/admin/dashboard';
  const from = ['/login', '/admin/login', '/register', '/admin/register'].includes(rawFrom)
    ? '/admin/dashboard'
    : rawFrom;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);

    setLoading(true);
    const res = await login(email, password, 'admin');
    if (res.success) {
      if (res.user.role === 'telecaller') {
        navigate('/telecaller/dashboard', { replace: true });
      } else {
        navigate(from || '/admin/dashboard', { replace: true });
      }
    } else {
      setError(res.error || (isMarathi ? 'लॉगिन अयशस्वी झाले. कृपया ईमेल आणि पासवर्ड तपासा.' : 'Sign in failed. Check credentials.'));
    }
    setLoading(false);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetStatus({ loading: true, message: null, error: null });
    const res = await requestPasswordReset(resetEmail);
    if (res.success) {
      setResetStatus({ loading: false, message: res.message, error: null });
    } else {
      setResetStatus({ loading: false, message: null, error: res.error });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gurukul-navy-950 via-slate-900 to-gurukul-navy-900 flex flex-col items-center justify-center py-6 sm:py-10 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 lg:p-9 shadow-2xl border border-slate-100 relative overflow-hidden my-auto">
        {/* Accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-gurukul-saffron-500 to-blue-600"></div>

        {/* Header */}
        <div className="text-center mb-5 sm:mb-7">
          <img 
            src="/gurukul-logo.png" 
            alt="गुरुकुल भोसे Logo" 
            className="w-13 h-13 sm:w-15 sm:h-15 object-contain mx-auto drop-shadow-md mb-2.5" 
          />
          <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Administrative Portal
          </span>
          <h2 className="text-2xl font-black text-gurukul-navy-900 mt-2">
            शाळा ॲडमिन लॉगिन
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            गुरुकुल भोसे प्रवेश व्यवस्थापन व प्रशासन पोर्टल
          </p>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span className="font-medium">{error}</span>
            </div>
          </div>
        )}

        {/* Admin Active Session Notice (does not auto-redirect so login page always opens) */}
        {isCurrentUserAdmin && (
          <div className="mb-5 p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs space-y-2">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
              <div>
                <p className="font-bold">
                  {isMarathi ? 'सध्या ॲडमिन खात्याने लॉग इन आहात' : 'Currently signed in as Admin'}
                </p>
                <p className="text-[11px] text-blue-800 mt-0.5">
                  {isMarathi
                    ? `(${currentUser.email || 'Admin'}) दुसऱ्या खात्याने लॉगिन करण्यासाठी खाली माहिती भरा किंवा थेट डॅशबोर्डवर जा.`
                    : `(${currentUser.email || 'Admin'}) Sign in below to switch accounts or continue to dashboard.`}
                </p>
              </div>
            </div>
            <div className="pt-1.5 border-t border-blue-200/70 flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  setError(null);
                  setEmail('');
                  setPassword('');
                }}
                className="font-bold text-red-700 hover:text-red-900 underline text-[11px]"
              >
                {isMarathi ? 'खाते बदला (लॉगआउट)' : 'Switch Account (Logout)'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/dashboard', { replace: true })}
                className="font-bold text-blue-700 hover:text-blue-900 underline text-[11px]"
              >
                {isMarathi ? 'डॅशबोर्डवर जा →' : 'Go to Dashboard →'}
              </button>
            </div>
          </div>
        )}

        {/* Telecaller Active Session Notice */}
        {currentUser && currentUser.role === 'telecaller' && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-bold">
                  {isMarathi ? 'सध्या टेलिकॉलर खात्याने लॉग इन आहात' : 'Currently signed in as Telecaller'}
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  {isMarathi 
                    ? `(${currentUser.email || 'Telecaller'}) ॲडमिन CRM वापरण्यासाठी खाली आपले ॲडमिन लॉगिन करा:` 
                    : `(${currentUser.email || 'Telecaller'}) Enter your Admin credentials below to access Admin CRM:`}
                </p>
              </div>
            </div>
            <div className="pt-1.5 border-t border-amber-200/70 flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  setError(null);
                }}
                className="font-bold text-amber-800 hover:text-amber-950 underline text-[11px]"
              >
                {isMarathi ? 'खाते बदला (लॉगआउट)' : 'Switch Account (Logout)'}
              </button>
              <a
                href="/telecaller/dashboard"
                className="font-bold text-blue-700 hover:text-blue-900 underline text-[11px]"
              >
                {isMarathi ? 'टेलिकॉलर पोर्टलवर जा →' : 'Go to Telecaller Portal →'}
              </a>
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isMarathi ? 'अधिकृत ईमेल (Admin Email) *' : 'Official Admin Email *'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                name="official_admin_email"
                id="official_admin_email"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin.bhose2026@gurukulbhose.com"
                className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                {isMarathi ? 'पासवर्ड (Password) *' : 'Password *'}
              </label>
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="text-[11px] text-gurukul-saffron-600 hover:underline font-semibold"
              >
                {isMarathi ? 'पासवर्ड विसरलात?' : 'Forgot Password?'}
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                name="official_admin_password"
                id="official_admin_password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-gurukul-saffron-500 focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            className="w-full font-bold uppercase tracking-wider shadow-lg mt-2 py-3"
          >
            <span>{isMarathi ? 'लॉगिन करा / Sign In' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>

          {/* Dedicated Admin Registration CTA */}
          <div className="pt-2 text-center">
            <p className="text-[11px] text-slate-500 mb-1.5">
              {isMarathi ? 'नवीन प्रशासकीय खाते तयार करायचे आहे का?' : 'New School Administrator?'}
            </p>
            <Link
              to="/admin/register"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-600" />
              <span>{isMarathi ? 'नवीन ॲडमिन नोंदणी करा (Admin Registration)' : 'Register Admin Account'}</span>
            </Link>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <Link to="/admin/register" className="hover:text-blue-700 font-bold text-blue-600">
            + {isMarathi ? 'ॲडमिन नोंदणी' : 'Admin Register'}
          </Link>
          <Link to="/telecaller/login" className="hover:text-emerald-700 font-semibold text-emerald-600">
            {isMarathi ? 'समुपदेशक लॉगिन →' : 'Telecaller Login →'}
          </Link>
          <a href={getPublicWebsiteUrl()} className="hover:text-gurukul-saffron-600 font-semibold">
            {isMarathi ? 'शाळा वेबसाईट' : 'Website'}
          </a>
        </div>
      </div>

      {/* Password Reset Modal */}
      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="पासवर्ड रीसेट विनंती"
        subtitle="आपला नोंदणीकृत ईमेल पत्ता प्रविष्ट करा. आम्ही पासवर्ड रीसेट लिंक पाठवू."
      >
        {resetStatus.message ? (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs space-y-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <p className="font-semibold">{resetStatus.message}</p>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            {resetStatus.error && (
              <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">
                {resetStatus.error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ईमेल पत्ता</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin.bhose2026@gurukulbhose.com"
                className="w-full text-xs px-3 py-2 border rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="md" onClick={() => setResetModalOpen(false)}>
                रद्द करा
              </Button>
              <Button type="submit" variant="primary" size="md" isLoading={resetStatus.loading}>
                रीसेट लिंक पाठवा
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
