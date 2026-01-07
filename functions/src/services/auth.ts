import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
let firebaseApp: admin.app.App | null = null;

function getFirebaseApp(): admin.app.App {
  if (firebaseApp) {
    return firebaseApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;

  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID environment variable is not set');
  }

  // Initialize with project ID only - uses Application Default Credentials
  // In production, this will use the service account credentials
  // For local development, you can set GOOGLE_APPLICATION_CREDENTIALS env var
  firebaseApp = admin.initializeApp({
    projectId,
  });

  return firebaseApp;
}

export interface DecodedToken {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}

/**
 * Verify a Firebase ID token and return the decoded token
 * @param idToken - The Firebase ID token to verify
 * @returns The decoded token containing user information
 * @throws Error if the token is invalid or expired
 */
export async function verifyIdToken(idToken: string): Promise<DecodedToken> {
  const app = getFirebaseApp();
  const auth = admin.auth(app);

  try {
    const decodedToken = await auth.verifyIdToken(idToken);
    return {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name,
      picture: decodedToken.picture,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid or expired token: ${errorMessage}`);
  }
}

/**
 * Extract user ID from a Firebase ID token
 * @param idToken - The Firebase ID token
 * @returns The user ID (uid) from the token
 */
export async function getUserIdFromToken(idToken: string): Promise<string> {
  const decodedToken = await verifyIdToken(idToken);
  return decodedToken.uid;
}

/**
 * Get user information from Firebase by UID
 * @param uid - The user's Firebase UID
 * @returns User record from Firebase
 */
export async function getUserByUid(uid: string): Promise<admin.auth.UserRecord> {
  const app = getFirebaseApp();
  const auth = admin.auth(app);
  return auth.getUser(uid);
}
