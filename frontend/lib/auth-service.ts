import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { normalizeEmail } from "@/lib/email-validation";
import { withFirebaseOperation } from "@/lib/firebase-errors";
import { auth, db, getFirebaseConfigurationError } from "@/lib/firebase";
import type { UserProfile, UserRole } from "@/types";

export const ACCESS_PENDING_MESSAGE =
  "Your Firebase account is authenticated, but JeevaSetu access is pending. A project administrator must verify and provision a valid users/{uid} role profile; no access has been granted automatically.";

function requireFirebase() {
  if (!auth || !db) {
    throw new Error(
      getFirebaseConfigurationError() ??
        "Firebase Authentication and Firestore are unavailable.",
    );
  }
  return { auth, db };
}

function isUserRole(role: unknown): role is UserRole {
  return (
    role === "donor" ||
    role === "inspector" ||
    role === "ngo" ||
    role === "recovery" ||
    role === "admin"
  );
}

function logProfileValidationFailure(failedChecks: readonly string[]) {
  // Keep the diagnostic useful in Next.js development output, which can render
  // object arguments as `{}`. Check names are safe to expose; profile values,
  // UIDs, emails, and Firebase credentials are deliberately omitted.
  console.error(
    `[Firebase] user profile validation failed: ${failedChecks.join(", ")}`,
  );
}

export async function fetchUserProfile(user: User): Promise<UserProfile | null> {
  const { db } = requireFirebase();
  const profileSnapshot = await withFirebaseOperation(
    "getDoc(users/{auth.uid})",
    () => getDoc(doc(db, "users", user.uid)),
  );
  if (!profileSnapshot.exists()) {
    logProfileValidationFailure(["profileDocumentExists"]);
    return null;
  }

  const data = profileSnapshot.data();
  const checks = {
    documentIdMatchesAuthUid: profileSnapshot.id === user.uid,
    roleIsAllowed: isUserRole(data.role),
    nameIsString: typeof data.name === "string",
    nameIsNonEmpty:
      typeof data.name === "string" && data.name.trim().length > 0,
    nameIsWithinLimit:
      typeof data.name === "string" && data.name.length <= 100,
    emailIsString: typeof data.email === "string",
    emailMatchesAuth:
      typeof data.email === "string" && data.email === user.email,
    phoneIsString: typeof data.phone === "string",
    locationIsString: typeof data.location === "string",
    createdAtIsFirestoreTimestamp: data.createdAt instanceof Timestamp,
  };
  const failedChecks = Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([check]) => check);

  if (failedChecks.length > 0) {
    logProfileValidationFailure(failedChecks);
  }

  if (
    !checks.documentIdMatchesAuthUid ||
    !checks.roleIsAllowed ||
    !checks.nameIsString ||
    !checks.nameIsNonEmpty ||
    !checks.nameIsWithinLimit ||
    !checks.emailIsString ||
    !checks.emailMatchesAuth ||
    !checks.phoneIsString ||
    !checks.locationIsString ||
    !checks.createdAtIsFirestoreTimestamp
  ) {
    return null;
  }

  return {
    id: user.uid,
    name: data.name,
    email: data.email,
    role: data.role,
    phone: data.phone,
    location: data.location,
    createdAt: data.createdAt.toDate().toISOString(),
  };
}

export async function createDonorAccount(
  name: unknown,
  email: unknown,
  password: unknown,
) {
  const { auth, db } = requireFirebase();
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    throw new Error("Name must contain 1 to 100 characters.");
  }
  const normalizedEmail = normalizeEmail(email);
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("Enter a password to create your account.");
  }
  if (password.length < 6) {
    throw new Error("Use a password with at least 6 characters.");
  }

  const credential = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    password,
  );

  try {
    await setDoc(doc(db, "users", credential.user.uid), {
      name: name.trim(),
      email: credential.user.email,
      role: "donor",
      phone: "",
      location: "",
      createdAt: serverTimestamp(),
    });
  } catch (profileError) {
    console.error("[Firebase] donor profile creation failed", {
      code:
        profileError instanceof FirebaseError
          ? profileError.code
          : "unexpected-error",
    });
    let signOutFailed = false;
    try {
      await signOut(auth);
    } catch (signOutError) {
      signOutFailed = true;
      console.error("[Firebase] failed to clear session after profile denial", {
        code:
          signOutError instanceof FirebaseError
            ? signOutError.code
            : "unexpected-error",
      });
    }
    if (
      profileError instanceof FirebaseError &&
      profileError.code.endsWith("/permission-denied")
    ) {
      throw new Error(
        `Your Firebase Authentication account was created, but Firestore denied its donor role profile. Deploy firestore.rules and confirm the signed-in user can create its own users/{uid} profile.${signOutFailed ? " Firebase could not clear the session; sign out manually before retrying." : ""}`,
      );
    }
    if (signOutFailed) {
      throw new Error(
        "The donor profile could not be created and Firebase could not clear the new session. Sign out manually before retrying.",
      );
    }
    throw profileError;
  }

  return credential.user;
}

export async function signIn(
  email: unknown,
  password: unknown,
  expectedRole?: UserRole,
) {
  const { auth } = requireFirebase();
  const normalizedEmail = normalizeEmail(email);
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("Enter your password to sign in.");
  }

  const credential = await signInWithEmailAndPassword(
    auth,
    normalizedEmail,
    password,
  );
  const profile = await fetchUserProfile(credential.user);

  if (!profile) {
    await signOut(auth);
    throw new Error(ACCESS_PENDING_MESSAGE);
  }

  if (expectedRole && profile.role !== expectedRole) {
    try {
      await signOut(auth);
    } catch {
      throw new Error(
        "This account does not have the selected role, and its session could not be cleared. Sign out manually before continuing.",
      );
    }
    throw new Error(
      "This account does not have the selected role. Choose the matching account type and try again.",
    );
  }

  return profile;
}

export async function requestPasswordReset(email: unknown) {
  if (!auth) {
    throw new Error(
      getFirebaseConfigurationError() ??
        "Firebase Authentication is unavailable.",
    );
  }
  const normalizedEmail = normalizeEmail(email);
  await sendPasswordResetEmail(auth, normalizedEmail);
}

export async function signOutCurrentUser() {
  const { auth } = requireFirebase();
  await signOut(auth);
}
