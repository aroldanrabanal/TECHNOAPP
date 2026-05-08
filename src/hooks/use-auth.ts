"use client";

import { useEffect, useState } from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithRedirect,
  signInWithPopup,
  signOut,
  type AuthError,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

import {
  getClientAuth,
  getClientDb,
  googleProvider,
} from "@/lib/firebase/client";

interface UseAuthResult {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

async function upsertUserProfile(user: User) {
  const db = getClientDb();
  const userRef = doc(db, "users", user.uid);
  const existingDoc = await getDoc(userRef);
  const isFirstSession = !existingDoc.exists();

  const onboardingDefaults = isFirstSession
    ? {
        onboardingCompleted: false,
        onboardingStep: 0,
      }
    : {};

  await setDoc(
    userRef,
    {
      uid: user.uid,
      displayName: user.displayName ?? "Anonymous",
      email: user.email ?? "",
      photoURL: user.photoURL ?? "",
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...onboardingDefaults,
    },
    { merge: true }
  );
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getClientAuth();

    getRedirectResult(auth)
      .then(async (result) => {
        if (result?.user) {
          await upsertUserProfile(result.user);
        }
      })
      .catch((error) => {
        console.error("Google redirect sign-in error:", error);
      });

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    const auth = getClientAuth();

    try {
      const credential = await signInWithPopup(auth, googleProvider);
      await upsertUserProfile(credential.user);
    } catch (error) {
      const authError = error as AuthError;
      const isPopupBlocked = authError.code === "auth/popup-blocked";

      if (!isPopupBlocked) {
        throw error;
      }

      await signInWithRedirect(auth, googleProvider);
    }
  };

  const logout = async () => {
    const auth = getClientAuth();
    await signOut(auth);
  };

  return {
    user,
    loading,
    signInWithGoogle,
    logout,
  };
}
