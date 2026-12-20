import { initializeApp } from "@firebase/app";
import { getAuth, GoogleAuthProvider } from "@firebase/auth";
import { createFirestoreRestClient } from "./firestoreRest";

export const firebaseConfig = {
  apiKey: "AIzaSyDaEquQnY2pwCnCy55iEtnW8mwJMVu8VDQ",
  authDomain: "pangaea-rpg.firebaseapp.com",
  projectId: "pangaea-rpg",
  storageBucket: "pangaea-rpg.firebasestorage.app",
  messagingSenderId: "765162253777",
  appId: "1:765162253777:web:d01cbb8c9da4642b7144f0",
  measurementId: "G-H89V1JDTZE",
};

export const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = createFirestoreRestClient({
  projectId: firebaseConfig.projectId,
  apiKey: firebaseConfig.apiKey,
  getIdToken: async (forceRefresh?: boolean) =>
    auth.currentUser ? auth.currentUser.getIdToken(Boolean(forceRefresh)) : null,
});
