import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

function getClientApp() {
  const missing = Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase client env vars. Set: ${missing.join(", ")}`
    );
  }

  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
}

// Lazily resolve Firebase services to avoid server-side prerender crashes.
export const auth = new Proxy({} as ReturnType<typeof getAuth>, {
  get(_target, prop, receiver) {
    return Reflect.get(getAuth(getClientApp()) as object, prop, receiver);
  },
});

export const db = new Proxy({} as ReturnType<typeof getFirestore>, {
  get(_target, prop, receiver) {
    return Reflect.get(getFirestore(getClientApp()) as object, prop, receiver);
  },
});

export const googleProvider = new GoogleAuthProvider();
