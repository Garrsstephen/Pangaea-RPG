import { Capacitor } from "@capacitor/core";
import {
  signInWithPopup,
  signInWithCredential,
  signInAnonymously,
  linkWithPopup,
  linkWithCredential,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  type User,
} from "@firebase/auth";
import { auth, googleProvider } from "./firebase";

export type AuthUser = User;

async function getNativeFirebaseAuth() {
  const { FirebaseAuthentication } = await import("@capacitor-firebase/authentication");
  return FirebaseAuthentication;
}

export function watchAuthState(callback: (user: AuthUser | null) => void) {
  return onAuthStateChanged(auth, callback);
}

async function getNativeGoogleCredential() {
  const FirebaseAuthentication = await getNativeFirebaseAuth();
  const res = await FirebaseAuthentication.signInWithGoogle({ useCredentialManager: false });
  const idToken = res.credential?.idToken;
  if (!idToken) {
    throw new Error("Native Google sign-in did not return an ID token.");
  }
  return GoogleAuthProvider.credential(idToken);
}

export async function loginWithGoogle(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const credential = await getNativeGoogleCredential();
      const result = await signInWithCredential(auth, credential);
      return result.user;
    } catch (err: any) {
      const msg = String(err?.message ?? "").toLowerCase();
      if (
        err?.code === "auth/popup-closed-by-user" ||
        msg.includes("cancel") ||
        msg.includes("12501")
      ) {
        return null;
      }
      throw err;
    }
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: any) {
    if (
      err?.code === "auth/popup-blocked" ||
      err?.code === "auth/popup-closed-by-user"
    ) {
      return null;
    }
    throw err;
  }
}

export async function playAsGuest(): Promise<User> {
  const result = await signInAnonymously(auth);
  return result.user;
}

export async function upgradeGuestToGoogle(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) return loginWithGoogle();

  if (current.isAnonymous) {
    if (Capacitor.isNativePlatform()) {
      const credential = await getNativeGoogleCredential();
      const result = await linkWithCredential(current, credential);
      return result.user;
    }
    const result = await linkWithPopup(current, googleProvider);
    return result.user;
  }

  return current;
}

export async function logoutPlayer(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const FirebaseAuthentication = await getNativeFirebaseAuth();
    await FirebaseAuthentication.signOut().catch(() => {});
  }
  await signOut(auth);
}
