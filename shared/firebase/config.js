import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  updatePassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  serverTimestamp,
  runTransaction
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getFunctions, httpsCallable } from 'firebase/functions';

// Static Vite env references so Vite always statically inlines values in production builds,
// with process.env fallback for Node.js scripts and tests.
const viteEnv = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
const nodeEnv = (typeof process !== 'undefined' && process.env) ? process.env : {};

const apiKeyVal = viteEnv.VITE_FIREBASE_API_KEY || nodeEnv.VITE_FIREBASE_API_KEY || '';

// Read Firebase config from environment variables
const firebaseConfig = {
  apiKey: apiKeyVal || "AIzaSyDummyDevKeyForGurukulBhose2026",
  authDomain: viteEnv.VITE_FIREBASE_AUTH_DOMAIN || nodeEnv.VITE_FIREBASE_AUTH_DOMAIN || "gurukulbhose.firebaseapp.com",
  projectId: viteEnv.VITE_FIREBASE_PROJECT_ID || nodeEnv.VITE_FIREBASE_PROJECT_ID || "gurukulbhose",
  storageBucket: viteEnv.VITE_FIREBASE_STORAGE_BUCKET || nodeEnv.VITE_FIREBASE_STORAGE_BUCKET || "gurukulbhose.appspot.com",
  messagingSenderId: viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || nodeEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || "102938475612",
  appId: viteEnv.VITE_FIREBASE_APP_ID || nodeEnv.VITE_FIREBASE_APP_ID || "1:102938475612:web:abcdef987654321",
  measurementId: viteEnv.VITE_FIREBASE_MEASUREMENT_ID || nodeEnv.VITE_FIREBASE_MEASUREMENT_ID || "G-GURUKULBHOSE"
};

// Check if production credentials are provided
export const isConfigured = Boolean(
  apiKeyVal &&
  apiKeyVal !== "AIzaSyDummyKeyReplaceWithYourOwnKey" &&
  !apiKeyVal.includes("Dummy")
);

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
// Use initializeAuth without popupRedirectResolver in browsers to avoid loading
// the unused 93 KiB __/auth/iframe.js script (this app uses email/password auth only).
let authInstance;
if (typeof window !== 'undefined') {
  try {
    authInstance = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence]
    });
  } catch {
    authInstance = getAuth(app);
  }
} else {
  authInstance = getAuth(app);
}
export const auth = authInstance;
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

// Safe helper for Firebase Cloud Messaging (supported on modern browsers with HTTPS/ServiceWorker)
export const getCloudMessaging = async () => {
  try {
    if (typeof window !== 'undefined') {
      const { getMessaging, isSupported } = await import('firebase/messaging');
      const supported = await isSupported();
      if (supported) {
        return getMessaging(app);
      }
    }
  } catch (err) {
    console.warn('[FCM] Firebase Cloud Messaging initialization skipped:', err?.message || err);
  }
  return null;
};

export {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  updatePassword,
  sendPasswordResetEmail,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  runTransaction,
  ref,
  uploadBytes,
  getDownloadURL,
  httpsCallable
};

export default app;
