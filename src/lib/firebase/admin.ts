import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getAdminApp() {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Missing Firebase Admin env vars. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY."
    );
  }

  const firebaseAdminConfig = {
    projectId,
    clientEmail,
    privateKey,
  };

  return (
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert(firebaseAdminConfig),
        })
  );
}

// Lazily resolve Admin SDK so build-time route/module evaluation does not fail.
export const adminAuth = new Proxy({} as ReturnType<typeof getAuth>, {
  get(_target, prop, receiver) {
    return Reflect.get(getAuth(getAdminApp()) as object, prop, receiver);
  },
});

// Lazily resolve Firestore so missing env vars fail only at runtime usage.
export const adminDb = new Proxy({} as ReturnType<typeof getFirestore>, {
  get(_target, prop, receiver) {
    return Reflect.get(getFirestore(getAdminApp()) as object, prop, receiver);
  },
});
