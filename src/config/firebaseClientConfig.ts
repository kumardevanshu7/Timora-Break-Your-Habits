const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined;

export const TIMORA_FIREBASE_CONFIG = {
  apiKey: env?.VITE_FIREBASE_API_KEY || 'AIzaSyDdbQClyKx8uQPPDG7hRBqnNlggp_Uyj-k',
  authDomain: env?.VITE_FIREBASE_AUTH_DOMAIN || 'timora-ari.firebaseapp.com',
  projectId: env?.VITE_FIREBASE_PROJECT_ID || 'timora-ari',
  storageBucket: env?.VITE_FIREBASE_STORAGE_BUCKET || 'timora-ari.firebasestorage.app',
  messagingSenderId: env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '328249264006',
  // Set VITE_FIREBASE_WEB_APP_ID to the Firebase Web App ID (:web:) when created in Console.
  appId: env?.VITE_FIREBASE_WEB_APP_ID || '1:328249264006:android:30648abbf87603e2554e07',
} as const;

export const TIMORA_GOOGLE_WEB_CLIENT_ID =
  env?.VITE_GOOGLE_WEB_CLIENT_ID ||
  '328249264006-63m502a20hmgt7feq1v06lbj7qbf3u26.apps.googleusercontent.com';
