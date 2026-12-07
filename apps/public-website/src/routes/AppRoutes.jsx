import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from '@shared/layouts/PublicLayout';
import { lazyWithRetry } from '@shared/components/common/ErrorBoundary';

// Eagerly load HomePage for instant initial render (fast FCP/LCP)
import { HomePage } from '@shared/pages/HomePage';

// Lazy-load secondary pages with automatic stale-chunk reload recovery
const AboutPage = lazyWithRetry(() => import('@shared/pages/AboutPage').then(m => ({ default: m.AboutPage })));
const VidyamandirPage = lazyWithRetry(() => import('@shared/pages/VidyamandirPage').then(m => ({ default: m.VidyamandirPage })));
const JuniorCollegePage = lazyWithRetry(() => import('@shared/pages/JuniorCollegePage').then(m => ({ default: m.JuniorCollegePage })));
const TalentSearchPage = lazyWithRetry(() => import('@shared/pages/TalentSearchPage').then(m => ({ default: m.TalentSearchPage })));
const ScienceAcademyPage = lazyWithRetry(() => import('@shared/pages/ScienceAcademyPage').then(m => ({ default: m.ScienceAcademyPage })));
const ComputerInstitutePage = lazyWithRetry(() => import('@shared/pages/ComputerInstitutePage').then(m => ({ default: m.ComputerInstitutePage })));
const SportsAcademyPage = lazyWithRetry(() => import('@shared/pages/SportsAcademyPage').then(m => ({ default: m.SportsAcademyPage })));
const CoursesPage = lazyWithRetry(() => import('@shared/pages/CoursesPage').then(m => ({ default: m.CoursesPage })));
const CourseDetailsPage = lazyWithRetry(() => import('@shared/pages/CourseDetailsPage').then(m => ({ default: m.CourseDetailsPage })));
const GalleryPage = lazyWithRetry(() => import('@shared/pages/GalleryPage').then(m => ({ default: m.GalleryPage })));
const VideosPage = lazyWithRetry(() => import('@shared/pages/VideosPage').then(m => ({ default: m.VideosPage })));
const NoticesPage = lazyWithRetry(() => import('@shared/pages/NoticesPage').then(m => ({ default: m.NoticesPage })));
const ContactPage = lazyWithRetry(() => import('@shared/pages/ContactPage').then(m => ({ default: m.ContactPage })));
const StaffPage = lazyWithRetry(() => import('@shared/pages/StaffPage').then(m => ({ default: m.StaffPage })));

// Lazy-load CRM-connected form pages together with AuthProvider + CRMProvider
// so the main homepage bundle stays completely free of CRM/Auth overhead.
const AdmissionEnquiryWithCRM = lazyWithRetry(async () => {
  const [{ AuthProvider }, { CRMProvider }, { AdmissionEnquiryPage }] = await Promise.all([
    import('@shared/contexts/AuthContext'),
    import('@shared/contexts/CRMContext'),
    import('@shared/pages/AdmissionEnquiryPage')
  ]);
  return {
    default: () => (
      <AuthProvider>
        <CRMProvider>
          <AdmissionEnquiryPage />
        </CRMProvider>
      </AuthProvider>
    )
  };
});

const CampusVisitWithCRM = lazyWithRetry(async () => {
  const [{ AuthProvider }, { CRMProvider }, { CampusVisitPage }] = await Promise.all([
    import('@shared/contexts/AuthContext'),
    import('@shared/contexts/CRMContext'),
    import('@shared/pages/CampusVisitPage')
  ]);
  return {
    default: () => (
      <AuthProvider>
        <CRMProvider>
          <CampusVisitPage />
        </CRMProvider>
      </AuthProvider>
    )
  };
});

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-gurukul-saffron-600 border-t-transparent rounded-full animate-spin" aria-label="Loading" />
  </div>
);

export const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          {/* Core Institutional Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />

          {/* Educational Programs & Academies */}
          <Route path="/vidyamandir" element={<VidyamandirPage />} />
          <Route path="/gurukul-vidyamandir" element={<VidyamandirPage />} />
          <Route path="/junior-college" element={<JuniorCollegePage />} />
          <Route path="/gurukul-junior-college" element={<JuniorCollegePage />} />
          <Route path="/talent-search-academy" element={<TalentSearchPage />} />
          <Route path="/science-academy" element={<ScienceAcademyPage />} />
          <Route path="/computer-institute" element={<ComputerInstitutePage />} />
          <Route path="/sports-academy" element={<SportsAcademyPage />} />

          {/* Academic Offerings & Media */}
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:slug" element={<CourseDetailsPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/videos" element={<VideosPage />} />
          <Route path="/notices" element={<NoticesPage />} />

          {/* Parent Communication & Enquiries */}
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/admission-enquiry" element={<AdmissionEnquiryWithCRM />} />
          <Route path="/campus-visit" element={<CampusVisitWithCRM />} />
          <Route path="/schedule-visit" element={<CampusVisitWithCRM />} />
        </Route>

        {/* Catch-all redirect to homepage */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
