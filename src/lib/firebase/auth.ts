import { FirebaseError } from "firebase/app";
import {
  GoogleAuthProvider,
  User,
  UserCredential,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "./client";

export interface EmailSignUpInput {
  email: string;
  password: string;
  displayName?: string;
}

export interface EmailSignInInput {
  email: string;
  password: string;
}

export async function syncUserProfile(user: User, fallbackName?: string): Promise<void> {
  const db = getFirebaseDb();
  const userRef = doc(db, "users", user.uid);
  const existing = await getDoc(userRef);

  const resolvedName = (
    user.displayName ||
    fallbackName ||
    user.email?.split("@")[0] ||
    "Schedule User"
  )
    .trim()
    .slice(0, 80);

  const resolvedEmail = (user.email ?? "").trim().slice(0, 320);

  if (!existing.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      email: resolvedEmail,
      displayName: resolvedName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return;
  }

  await updateDoc(userRef, {
    email: (resolvedEmail || existing.data().email || "").slice(0, 320),
    displayName: resolvedName,
    updatedAt: serverTimestamp(),
  });
}

export async function signUpWithEmail({
  email,
  password,
  displayName,
}: EmailSignUpInput): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  const cleanEmail = email.trim();
  const cleanName = displayName?.trim() ?? "";

  const credential = await createUserWithEmailAndPassword(
    auth,
    cleanEmail,
    password
  );

  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName.slice(0, 80) });
  }

  await syncUserProfile(credential.user, cleanName);
  return credential;
}

export async function signInWithEmail({
  email,
  password,
}: EmailSignInInput): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  await syncUserProfile(credential.user);
  return credential;
}

export async function signInWithGoogle(): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const credential = await signInWithPopup(auth, provider);
  await syncUserProfile(credential.user);
  return credential;
}

export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function subscribeToAuthChanges(
  onChange: (user: User | null) => void
): () => void {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, onChange);
}

export function formatAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/email-already-in-use":
        return "An account with this email already exists. Sign in instead.";
      case "auth/invalid-email":
        return "Write a valid email address.";
      case "auth/weak-password":
        return "Write a password of at least 6 characters.";
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Incorrect email or password.";
      case "auth/user-disabled":
        return "This account has been disabled.";
      case "auth/too-many-requests":
        return "Too many sign-in attempts. Wait a moment and try again.";
      case "auth/popup-closed-by-user":
        return "Google sign-in popup was closed before finishing.";
      case "auth/cancelled-popup-request":
        return "Another Google sign-in popup is already open.";
      case "auth/popup-blocked":
        return "Browser blocked the Google sign-in popup. Allow popups and try again.";
      case "auth/unauthorized-domain":
        return "This domain is not in Firebase Auth Authorized Domains.";
      case "auth/account-exists-with-different-credential":
        return "An account with this email already exists using another sign-in method.";
      case "auth/network-request-failed":
        return "Network error while contacting Firebase Authentication.";
      default:
        return error.message || "Authentication failed.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected authentication error occurred.";
}
