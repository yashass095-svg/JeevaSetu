import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseEnvironment = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const firebaseConfig = {
  apiKey: firebaseEnvironment.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? "",
  authDomain:
    firebaseEnvironment.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? "",
  projectId: firebaseEnvironment.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "",
  storageBucket:
    firebaseEnvironment.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ?? "",
  messagingSenderId:
    firebaseEnvironment.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? "",
  appId: firebaseEnvironment.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ?? "",
};

export const missingFirebaseEnvironmentVariables =
  Object.entries(firebaseEnvironment)
    .filter(([, value]) => !value?.trim())
    .map(([name]) => name);

export const isFirebaseConfigured =
  missingFirebaseEnvironmentVariables.length === 0;

// Initialize once, while keeping missing configuration explicit to callers.
export const app: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const auth: Auth | null = app ? getAuth(app) : null;
export const db: Firestore | null = app ? getFirestore(app) : null;

export function getFirebaseConfigurationError() {
  if (isFirebaseConfigured) return null;
  return `Firebase configuration is missing: ${missingFirebaseEnvironmentVariables.join(", ")}. Add these as NAME=value entries in frontend/.env.local, then restart the Next.js server.`;
}
