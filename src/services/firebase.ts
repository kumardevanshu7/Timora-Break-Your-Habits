import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  deleteUser,
  signOut,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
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
      grantOfflineAccess: true,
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
    await ensureNativeGoogleAuth();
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

export async function signInWithEmailTimora(
  email: string,
  password: string
): Promise<FirebaseUser> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmailTimora(
  name: string,
  email: string,
  password: string
): Promise<FirebaseUser> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(result.user, { displayName: name.trim() }).catch(() => {});
  }
  return result.user;
}

export async function sendResetEmailTimora(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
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
    await ensureNativeGoogleAuth();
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

  // Guard against wiping Firestore before checking session freshness
  const lastSignInMs = user.metadata.lastSignInTime
    ? Date.parse(user.metadata.lastSignInTime)
    : 0;
  const isStale = !lastSignInMs || Date.now() - lastSignInMs > 4 * 60 * 1000;

  if (options.password) {
    await reauthenticateTimoraUser(options.password);
  } else if (isStale && !options.reauthAlreadyConfirmed) {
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
