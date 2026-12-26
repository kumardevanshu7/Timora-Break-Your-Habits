import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithPopup,
  signInWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  deleteUser,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
  terminate,
  type Firestore,
} from 'firebase/firestore';
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import { Capacitor } from '@capacitor/core';
import {
  TIMORA_FIREBASE_CONFIG,
  TIMORA_GOOGLE_WEB_CLIENT_ID,
} from '../config/firebaseClientConfig';

export const firebaseApp = !getApps().length
  ? initializeApp(TIMORA_FIREBASE_CONFIG)
  : getApp();

export const auth = getAuth(firebaseApp);

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(firebaseApp, {
    localCache: Capacitor.isNativePlatform()
      ? persistentLocalCache({})
      : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  firestoreInstance = getFirestore(firebaseApp);
}
export const db = firestoreInstance;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let googleAuthInitialized = false;
async function ensureNativeGoogleAuth(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  if (googleAuthInitialized) return true;
  try {
    await GoogleAuth.initialize({
      clientId: TIMORA_GOOGLE_WEB_CLIENT_ID,
      scopes: ['profile', 'email'],
      grantOfflineAccess: false,
    });
    googleAuthInitialized = true;
    return true;
  } catch {
    return false;
  }
}

/**
 * Maps raw Firebase Auth error codes into concise, friendly copy.
 */
export function mapAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : '';
  const lower = msg.toLowerCase();

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/network-request-failed':
      return 'No internet connection. Please check your network and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'auth/requires-recent-login':
      return 'For security, please confirm your sign-in before deleting your account.';
    default:
      if (lower.includes('cancel')) return 'Sign-in was cancelled.';
      if (lower.includes('network')) return 'No internet connection. Please try again.';
      return 'Something went wrong. Please try again.';
  }
}

export async function signInWithGoogleTimora(): Promise<FirebaseUser> {
  if (Capacitor.isNativePlatform()) {
    const ready = await ensureNativeGoogleAuth();
    if (!ready) {
      throw new Error('Google Sign-In could not initialize on this device. Please try again.');
    }
    const googleUser = await GoogleAuth.signIn();
    const idToken =
      googleUser?.authentication?.idToken ??
      (googleUser as unknown as { idToken?: string })?.idToken;
    if (!idToken) {
      throw new Error('Google Sign-In did not return an ID token. Please try again.');
    }
    const credential = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, credential);
    return result.user;
  }

  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallbackMsg?: string): Promise<T> {
  let timer: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error(fallbackMsg ?? 'Request timed out.')),
          ms
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) window.clearTimeout(timer);
  }
}

/**
 * Terminates the active Firestore client and clears IndexedDB persistence so
 * private habits/logs do not remain cached after sign-out or account deletion.
 * Returns `true` when terminated (caller should reload to re-init Firestore cleanly).
 */
export async function clearFirestoreLocalCache(): Promise<boolean> {
  try {
    await withTimeout(terminate(db), 2000);
    await withTimeout(clearIndexedDbPersistence(db), 2500);
    return true;
  } catch {
    return false;
  }
}

export async function signOutTimora(): Promise<void> {
  // Always sign out of Firebase Auth first so app session ends reliably even if Google plugin fails
  await withTimeout(signOut(auth), 4000, 'Sign out timed out. Please try again.');
  if (Capacitor.isNativePlatform()) {
    try {
      // CRITICAL: @codetrix-studio/capacitor-google-auth crashes natively (NullPointerException)
      // if GoogleAuth.signOut() is called before GoogleAuth.initialize() creates googleSignInClient.
      const ready = await withTimeout(ensureNativeGoogleAuth(), 2000);
      if (ready) {
        await withTimeout(GoogleAuth.signOut(), 2500);
      }
    } catch {
      // Ignore if not signed in via GoogleAuth plugin or Play Services hangs
    }
  }
}

/**
 * Re-authenticates the active user when Firebase requires recent login
 * before destructive account deletion.
 */
export async function reauthenticateTimoraUser(password?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in user found.');

  const providerIds = user.providerData.map((p) => p.providerId);
  if (providerIds.includes('password') && user.email) {
    if (!password) {
      const err = new Error('Please enter your password to confirm deletion.') as Error & { code?: string };
      err.code = 'auth/requires-recent-login';
      throw err;
    }
    const cred = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, cred);
    return;
  }

  if (Capacitor.isNativePlatform()) {
    const ready = await ensureNativeGoogleAuth();
    if (!ready) {
      throw new Error('Google Sign-In could not initialize on this device. Please try again.');
    }
    const googleUser = await GoogleAuth.signIn();
    const idToken =
      googleUser?.authentication?.idToken ??
      (googleUser as unknown as { idToken?: string })?.idToken;
    if (!idToken) {
      throw new Error('Could not re-verify Google sign-in.');
    }
    await reauthenticateWithCredential(user, GoogleAuthProvider.credential(idToken));
  } else {
    await reauthenticateWithPopup(user, googleProvider);
  }
}

/**
 * Deletes the user's cloud data first (via caller callback), then permanently
 * deletes the Firebase Auth account.
 */
export async function deleteAccountTimora(options: {
  wipeCloudData: (uid: string) => Promise<void>;
  password?: string;
  reauthAlreadyConfirmed?: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in user found.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Connect to the internet to permanently delete your account.');
  }

  // Always re-authenticate fresh before wiping cloud data (prevents wiping without deleting Auth account).
  if (options.password) {
    await reauthenticateTimoraUser(options.password);
  } else if (!options.reauthAlreadyConfirmed) {
    const providerIds = user.providerData.map((p) => p.providerId);
    if (providerIds.includes('password')) {
      const err = new Error('Please enter your password to confirm deletion.') as Error & {
        code?: string;
      };
      err.code = 'auth/requires-recent-login';
      throw err;
    }
    await reauthenticateTimoraUser();
  }

  await options.wipeCloudData(user.uid);
  await deleteUser(user);

  if (Capacitor.isNativePlatform()) {
    try {
      const ready = await withTimeout(ensureNativeGoogleAuth(), 2000);
      if (ready) {
        await withTimeout(GoogleAuth.signOut(), 2500);
      }
    } catch {
      // ignore
    }
  }
}

export { onAuthStateChanged, type FirebaseUser };
