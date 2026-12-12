import { FirebaseApp, getApp, getApps, initializeApp } from "firebase/app";
import { Auth, connectAuthEmulator, getAuth } from "firebase/auth";
import {
  Firestore,
  connectFirestoreEmulator,
  getFirestore,
} from "firebase/firestore";
import { assertFirebaseConfig, useFirebaseEmulators } from "./config";

const globalForFirebase = globalThis as typeof globalThis & {
  __firebaseEmulatorsConnected?: boolean;
};

export function getFirebaseApp(): FirebaseApp {
  const config = assertFirebaseConfig();
  return getApps().length > 0 ? getApp() : initializeApp(config);
}

export function getFirebaseAuth(): Auth {
  const app = getFirebaseApp();
  const auth = getAuth(app);
  connectEmulatorsIfEnabled(auth, getFirestore(app));
  return auth;
}

export function getFirebaseDb(): Firestore {
  const app = getFirebaseApp();
  const db = getFirestore(app);
  connectEmulatorsIfEnabled(getAuth(app), db);
  return db;
}

function connectEmulatorsIfEnabled(auth: Auth, db: Firestore): void {
  if (!useFirebaseEmulators || typeof window === "undefined") {
    return;
  }
  if (globalForFirebase.__firebaseEmulatorsConnected) {
    return;
  }

  connectAuthEmulator(auth, "http://127.0.0.1:9099", {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  globalForFirebase.__firebaseEmulatorsConnected = true;
}
