import {
  signInWithPopup,
  signInWithRedirect,
  signInAnonymously,
  linkWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "@firebase/auth";
import { auth, googleProvider } from "./firebase";

export type AuthUser = User;

export function watchAuthState(callback: (user: AuthUser | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function loginWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: any) {
    if (err?.code === "auth/popup-blocked") {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    if (err?.code === "auth/popup-closed-by-user") {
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
    const result = await linkWithPopup(current, googleProvider);
    return result.user;
  }

  return current;
}

export async function logoutPlayer(): Promise<void> {
  await signOut(auth);
}
