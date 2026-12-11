"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  fetchDonations,
  fetchNgoDeclinedDonationIds,
  fetchRecoveryRequests,
  fetchUserCount,
  stopActiveDonationTrackingWatchers,
  subscribeToDashboardUpdates,
} from "@/lib/firestore-service";
import {
  fetchUserProfile,
  ACCESS_PENDING_MESSAGE,
  signOutCurrentUser,
} from "@/lib/auth-service";
import { auth, db, getFirebaseConfigurationError } from "@/lib/firebase";
import {
  getFirebaseErrorMessage,
  withFirebaseOperation,
} from "@/lib/firebase-errors";
import type {
  FoodDonation,
  RecoveryRequest,
  UserProfile,
} from "@/types";

type AppStatus =
  | "loading"
  | "signed_out"
  | "profile_missing"
  | "ready"
  | "error";

interface AppData {
  status: AppStatus;
  currentUser: User | null;
  profile: UserProfile | null;
  donations: FoodDonation[];
  recoveryRequests: RecoveryRequest[];
  ngoDeclinedDonationIds: string[];
  userCount: number | null;
  error: string | null;
  refresh: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppDataContext = createContext<AppData | null>(null);

function messageFor(error: unknown) {
  return getFirebaseErrorMessage(error, "load your Firestore records");
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AppStatus>(() =>
    auth && db ? "loading" : "error",
  );
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [donations, setDonations] = useState<FoodDonation[]>([]);
  const [recoveryRequests, setRecoveryRequests] = useState<RecoveryRequest[]>(
    [],
  );
  const [ngoDeclinedDonationIds, setNgoDeclinedDonationIds] = useState<
    string[]
  >([]);
  const [userCount, setUserCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(() =>
    auth && db
      ? null
      : getFirebaseConfigurationError() ??
        "Firebase Authentication and Firestore are unavailable.",
  );
  const authRequest = useRef(0);
  const isMounted = useRef(false);

  const loadRecords = useCallback(async (user: User, userProfile: UserProfile) => {
    const [nextDonations, nextRecoveryRequests, nextDeclinedIds, nextUserCount] =
      await Promise.all([
        withFirebaseOperation(`fetchDonations:${userProfile.role}`, () =>
          fetchDonations(userProfile.role, user.uid),
        ),
        withFirebaseOperation(`fetchRecoveryRequests:${userProfile.role}`, () =>
          fetchRecoveryRequests(userProfile.role, user.uid),
        ),
        userProfile.role === "ngo"
          ? withFirebaseOperation("fetchNgoDeclinedDonationIds", () =>
              fetchNgoDeclinedDonationIds(user.uid),
            )
          : Promise.resolve([]),
        withFirebaseOperation(`fetchUserCount:${userProfile.role}`, () =>
          fetchUserCount(userProfile.role),
        ),
      ]);
    return {
      donations: nextDonations,
      recoveryRequests: nextRecoveryRequests,
      ngoDeclinedDonationIds: nextDeclinedIds,
      userCount: nextUserCount,
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!currentUser || !profile) {
      throw new Error("Sign in to load JeevaSetu records.");
    }
    try {
      const records = await loadRecords(currentUser, profile);
      setDonations(records.donations);
      setRecoveryRequests(records.recoveryRequests);
      setNgoDeclinedDonationIds(records.ngoDeclinedDonationIds);
      setUserCount(records.userCount);
      setError(null);
    } catch (loadError) {
      setError(messageFor(loadError));
      throw loadError;
    }
  }, [currentUser, loadRecords, profile]);

  const refreshAccount = useCallback(async () => {
    const user = auth?.currentUser;
    if (!user) {
      throw new Error("Sign in before loading your JeevaSetu account.");
    }

    const request = ++authRequest.current;
    let profileMissing = false;
    setCurrentUser(user);
    setStatus("loading");
    setError(null);
    try {
      const userProfile = await fetchUserProfile(user);
      if (!isMounted.current || request !== authRequest.current) return;
      if (!userProfile) {
        profileMissing = true;
        const missingProfileError = new Error(ACCESS_PENDING_MESSAGE);
        setProfile(null);
        setStatus("profile_missing");
        setError(missingProfileError.message);
        throw missingProfileError;
      }

      setProfile(userProfile);
      const records = await loadRecords(user, userProfile);
      if (isMounted.current && request === authRequest.current) {
        setDonations(records.donations);
        setRecoveryRequests(records.recoveryRequests);
        setNgoDeclinedDonationIds(records.ngoDeclinedDonationIds);
        setUserCount(records.userCount);
        setStatus("ready");
      }
    } catch (loadError) {
      if (
        isMounted.current &&
        request === authRequest.current &&
        !profileMissing
      ) {
        setStatus("error");
        setError(messageFor(loadError));
      }
      throw loadError;
    }
  }, [loadRecords]);

  useEffect(() => {
    if (!auth || !db) return;

    let active = true;
    authRequest.current++;
    isMounted.current = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const request = ++authRequest.current;
      setCurrentUser(user);
      setProfile(null);
      setDonations([]);
      setRecoveryRequests([]);
      setNgoDeclinedDonationIds([]);
      setUserCount(null);
      setError(null);

      if (!user) {
        setStatus("signed_out");
        return;
      }

      setStatus("loading");
      try {
        const userProfile = await fetchUserProfile(user);
        if (!active || request !== authRequest.current) return;
        if (!userProfile) {
          setStatus("profile_missing");
          setError(ACCESS_PENDING_MESSAGE);
          return;
        }

        setProfile(userProfile);
        const records = await loadRecords(user, userProfile);
        if (active && request === authRequest.current) {
          setDonations(records.donations);
          setRecoveryRequests(records.recoveryRequests);
          setNgoDeclinedDonationIds(records.ngoDeclinedDonationIds);
          setUserCount(records.userCount);
          setStatus("ready");
        }
      } catch (loadError) {
        if (!active || request !== authRequest.current) return;
        setStatus("error");
        setError(messageFor(loadError));
      }
    });

    return () => {
      active = false;
      isMounted.current = false;
      unsubscribe();
    };
  }, [loadRecords]);

  useEffect(() => {
    if (status !== "ready" || !currentUser || !profile) return;

    let active = true;
    const unsubscribe = subscribeToDashboardUpdates(
      profile.role,
      currentUser.uid,
      () => {
        if (!active) return;
        void refresh().catch(() => {
          // refresh stores the safe, user-facing error in context.
        });
      },
      (listenerError, operation) => {
        if (active) {
          setError(
            getFirebaseErrorMessage(
              listenerError,
              "load your Firestore records",
              operation,
            ),
          );
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser, profile, refresh, status]);

  const signOut = useCallback(async () => {
    await stopActiveDonationTrackingWatchers();
    await signOutCurrentUser();
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        status,
        currentUser,
        profile,
        donations,
        recoveryRequests,
        ngoDeclinedDonationIds,
        userCount,
        error,
        refresh,
        refreshAccount,
        signOut,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const data = useContext(AppDataContext);
  if (!data) throw new Error("useAppData must be used inside AppProvider.");
  return data;
}
