/**
 * Gurukul Bhose - Unified Cross-Application Navigation URLs
 * 
 * Dynamically resolves public website, admin panel, and telecaller panel URLs
 * across Local Development (localhost:3000 / localhost:3001), Firebase Hosting
 * (*.web.app), Vercel deployments, and Custom Production Domains.
 */

export const getPublicWebsiteUrl = () => {
  if (typeof window === 'undefined') {
    return import.meta.env?.VITE_PUBLIC_WEBSITE_URL || 'https://www.gurukulbhose.com';
  }

  const hostname = window.location.hostname;

  // 1. Localhost development: public website runs on port 3000
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:3000';
  }

  // 2. Unified single-origin hosting (Firebase Hosting *.web.app, Vercel, custom domains)
  return window.location.origin;
};

export const getAdminPanelUrl = () => {
  if (typeof window === 'undefined') {
    return '';
  }

  const hostname = window.location.hostname;

  // 1. Localhost development: admin panel runs on port 3001
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:3001';
  }

  // 2. Unified single-origin hosting (Firebase Hosting *.web.app, Vercel, custom domains, admin.*)
  return window.location.origin;
};

export const getTelecallerPanelUrl = () => {
  if (typeof window === 'undefined') {
    return '/telecaller';
  }

  const hostname = window.location.hostname;

  // 1. Localhost development: telecaller panel
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    if (window.location.port === '3002') {
      return `${window.location.origin}/telecaller`;
    }
    return 'http://localhost:3001/telecaller';
  }

  // 2. Unified single-origin hosting (Firebase Hosting *.web.app, Vercel, custom domains)
  return `${window.location.origin}/telecaller`;
};
