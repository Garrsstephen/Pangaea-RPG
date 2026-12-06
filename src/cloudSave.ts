import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export interface PlayerSavePayload {
  displayName?: string | null;
  lastPlatform?: "web" | "android";
  saveData?: Record<string, unknown>;
  inventory?: Record<string, unknown>;
}

export async function loadPlayerProfile(uid: string) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

export async function ensurePlayerProfile(
  uid: string,
  displayName: string | null,
  platform: "web" | "android" = "web"
) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    await setDoc(ref, {
      displayName: displayName ?? "Adventurer",
      lastPlatform: platform,
      saveData: {},
      inventory: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(
      ref,
      {
        displayName: displayName ?? snap.data()?.displayName ?? "Adventurer",
        lastPlatform: platform,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  const updated = await getDoc(ref);
  return updated.data();
}

export async function savePlayerProgress(
  uid: string,
  payload: PlayerSavePayload
) {
  const ref = doc(db, "users", uid);
  await setDoc(
    ref,
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
