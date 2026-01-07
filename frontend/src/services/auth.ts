import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
} from 'firebase/auth';
import type { Auth, User, UserCredential, Unsubscribe } from 'firebase/auth';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

/**
 * Initialize Firebase app and auth
 */
function getFirebaseAuth(): Auth {
  if (auth) {
    return auth;
  }

  if (!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId) {
    throw new Error('Firebase configuration is missing. Please set VITE_FIREBASE_* environment variables.');
  }

  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  return auth;
}

/**
 * Sign in with email and password
 * @param email - User's email address
 * @param password - User's password
 * @returns UserCredential on success
 */
export async function signInWithEmail(email: string, password: string): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  return signInWithEmailAndPassword(auth, email, password);
}

/**
 * Sign up with email and password
 * @param email - User's email address
 * @param password - User's password
 * @returns UserCredential on success
 */
export async function signUpWithEmail(email: string, password: string): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  return createUserWithEmailAndPassword(auth, email, password);
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<void> {
  const auth = getFirebaseAuth();
  return firebaseSignOut(auth);
}

/**
 * Get the currently signed-in user
 * @returns The current user or null if not signed in
 */
export function getCurrentUser(): User | null {
  const auth = getFirebaseAuth();
  return auth.currentUser;
}

/**
 * Subscribe to auth state changes
 * @param callback - Function to call when auth state changes
 * @returns Unsubscribe function
 */
export function onAuthStateChanged(callback: (user: User | null) => void): Unsubscribe {
  const auth = getFirebaseAuth();
  return firebaseOnAuthStateChanged(auth, callback);
}

/**
 * Get the ID token for the current user
 * @param forceRefresh - Whether to force refresh the token
 * @returns The ID token or null if not signed in
 */
export async function getIdToken(forceRefresh = false): Promise<string | null> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  
  if (!user) {
    return null;
  }

  return user.getIdToken(forceRefresh);
}

/**
 * Wait for the initial auth state to be determined
 * @returns Promise that resolves with the current user or null
 */
export function waitForAuthInit(): Promise<User | null> {
  return new Promise((resolve) => {
    const auth = getFirebaseAuth();
    const unsubscribe = firebaseOnAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });
}

// Re-export User type for convenience
export type { User };
