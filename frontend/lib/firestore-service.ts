import {
  addDoc,
  collection,
  doc,
  type DocumentData,
  getDocFromServer,
  getDocs,
  getCountFromServer,
  onSnapshot,
  type DocumentSnapshot,
  type Query,
  type SnapshotOptions,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db, getFirebaseConfigurationError } from "@/lib/firebase";
import {
  logFirebaseError,
  withFirebaseOperation,
} from "@/lib/firebase-errors";
import type {
  DonationStatus,
  DonationPickupResult,
  DonationTracking,
  FoodDonation,
  InspectionDecision,
  LocationCaptureResult,
  LocationUnavailableReason,
  NewDonation,
  RecoveryMethod,
  RecoveryRequest,
  RecoveryStatus,
  TrackingPoint,
  UserRole,
} from "@/types";
import {
  isDietaryType,
  isFoodCategory,
  isQuantityUnit,
} from "@/types";

const DONATIONS = "food_donations";
const INSPECTIONS = "inspections";
const RECOVERY_REQUESTS = "recovery_requests";
const NGO_DECLINES = "ngo_declines";
const TRACKING = "tracking";
const CURRENT_TRACKING = "current";
const activeDonationWatchers = new Map<string, () => void>();

function requireDatabase() {
  if (!db) {
    throw new Error(
      getFirebaseConfigurationError() ?? "Cloud Firestore is unavailable.",
    );
  }
  return db;
}

function requireSignedInUser() {
  requireDatabase();
  if (!auth?.currentUser) {
    throw new Error("Sign in with a verified JeevaSetu account to continue.");
  }
  return auth.currentUser;
}

function toIsoString(value: unknown, field: string) {
  if (!(value instanceof Timestamp)) {
    throw new Error(`Firestore returned an invalid ${field} timestamp.`);
  }
  return value.toDate().toISOString();
}

function optionalString(
  data: Record<string, unknown>,
  field: string,
  maxLength: number,
) {
  if (!Object.prototype.hasOwnProperty.call(data, field)) return undefined;
  const value = data[field];
  if (value === null) return null;
  if (typeof value !== "string" || value.length > maxLength) {
    throw new Error(`Firestore returned an invalid ${field} value.`);
  }
  return value;
}

function optionalDateString(data: Record<string, unknown>, field: string) {
  if (!Object.prototype.hasOwnProperty.call(data, field)) return undefined;
  const value = data[field];
  if (value === null) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return date.toISOString();
  }
  throw new Error(`Firestore returned an invalid ${field} timestamp.`);
}

function mapDonation(
  snapshot: {
    id: string;
    data: (options?: SnapshotOptions) => Record<string, unknown>;
  },
): FoodDonation {
  const data = snapshot.data({ serverTimestamps: "estimate" });
  if (!isFoodCategory(data.foodCategory)) {
    throw new Error("Firestore returned an unsupported food category.");
  }
  const description = optionalString(data, "description", 1000);
  const bestBefore = optionalDateString(data, "bestBefore");
  const dietaryType = data.dietaryType;
  const quantityUnit = data.quantityUnit;
  if (
    dietaryType !== undefined &&
    dietaryType !== null &&
    !isDietaryType(dietaryType)
  ) {
    throw new Error("Firestore returned an unsupported dietary type.");
  }
  if (
    quantityUnit !== undefined &&
    quantityUnit !== null &&
    !isQuantityUnit(quantityUnit)
  ) {
    throw new Error("Firestore returned an unsupported quantity unit.");
  }
  return {
    id: snapshot.id,
    donorId: data.donorId as string,
    foodName: data.foodName as string,
    foodCategory: data.foodCategory,
    quantity: data.quantity as number,
    preparedTime: toIsoString(data.preparedTime, "preparedTime"),
    pickupDeadline: toIsoString(data.pickupDeadline, "pickupDeadline"),
    location: data.location as string,
    latitude: (data.latitude as number | null) ?? null,
    longitude: (data.longitude as number | null) ?? null,
    ...(description === undefined ? {} : { description }),
    ...(bestBefore === undefined ? {} : { bestBefore }),
    ...(dietaryType === undefined ? {} : { dietaryType }),
    ...(quantityUnit === undefined ? {} : { quantityUnit }),
    status: data.status as DonationStatus,
    createdAt: toIsoString(data.createdAt, "createdAt"),
    acceptedBy: (data.acceptedBy as string | null) ?? null,
    recoveryPartnerId: (data.recoveryPartnerId as string | null) ?? null,
    ...(data.acceptedAt instanceof Timestamp
      ? { acceptedAt: data.acceptedAt.toDate().toISOString() }
      : {}),
    ...(data.pickedUpAt instanceof Timestamp
      ? { pickedUpAt: data.pickedUpAt.toDate().toISOString() }
      : {}),
    ...(data.distributedAt instanceof Timestamp
      ? { distributedAt: data.distributedAt.toDate().toISOString() }
      : {}),
    ...(data.updatedAt instanceof Timestamp
      ? { updatedAt: data.updatedAt.toDate().toISOString() }
      : {}),
  };
}

function mapDonationTracking(
  snapshot: { id: string; data: () => Record<string, unknown> },
): DonationTracking {
  const data = snapshot.data();
  const active = data.isActive === true;
  const coordinatesAreValid =
    typeof data.latitude === "number" &&
    Number.isFinite(data.latitude) &&
    data.latitude >= -90 &&
    data.latitude <= 90 &&
    typeof data.longitude === "number" &&
    Number.isFinite(data.longitude) &&
    data.longitude >= -180 &&
    data.longitude <= 180 &&
    typeof data.accuracyM === "number" &&
    Number.isFinite(data.accuracyM) &&
    data.accuracyM > 0 &&
    data.accuracyM <= 100000;
  const coordinatesAreCleared =
    data.latitude === null &&
    data.longitude === null &&
    data.accuracyM === null;

  if (
    snapshot.id !== CURRENT_TRACKING ||
    typeof data.volunteerUid !== "string" ||
    typeof data.isActive !== "boolean" ||
    (active && (!coordinatesAreValid || data.stoppedAt !== null)) ||
    (!active &&
      (!coordinatesAreCleared || !(data.stoppedAt instanceof Timestamp)))
  ) {
    throw new Error("Firestore returned an invalid donation tracking record.");
  }

  return {
    volunteerUid: data.volunteerUid,
    latitude: active ? (data.latitude as number) : null,
    longitude: active ? (data.longitude as number) : null,
    accuracyM: active ? (data.accuracyM as number) : null,
    startedAt: toIsoString(data.startedAt, "tracking startedAt"),
    updatedAt: toIsoString(data.updatedAt, "tracking updatedAt"),
    isActive: active,
    stoppedAt:
      data.stoppedAt instanceof Timestamp
        ? data.stoppedAt.toDate().toISOString()
        : null,
  };
}

function isValidTrackingPoint(point: TrackingPoint): boolean {
  return (
    Number.isFinite(point.latitude) &&
    point.latitude >= -90 &&
    point.latitude <= 90 &&
    Number.isFinite(point.longitude) &&
    point.longitude >= -180 &&
    point.longitude <= 180 &&
    Number.isFinite(point.accuracyM) &&
    point.accuracyM > 0 &&
    point.accuracyM <= 100000
  );
}

function locationUnavailableReason(
  error: GeolocationPositionError,
): LocationUnavailableReason {
  if (error.code === error.PERMISSION_DENIED) return "permission_denied";
  if (error.code === error.POSITION_UNAVAILABLE) return "position_unavailable";
  if (error.code === error.TIMEOUT) return "timeout";
  return "unknown";
}

export function captureDonationLocation(): Promise<LocationCaptureResult> {
  if (typeof navigator === "undefined") {
    return Promise.resolve({ point: null, reason: "unsupported" });
  }

  return new Promise((resolve) => {
    try {
      const geolocation = navigator.geolocation;
      if (
        !geolocation ||
        typeof geolocation.getCurrentPosition !== "function"
      ) {
        resolve({ point: null, reason: "unsupported" });
        return;
      }
      geolocation.getCurrentPosition(
        (position) => {
          const point: TrackingPoint = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracyM: position.coords.accuracy,
          };
          resolve(
            isValidTrackingPoint(point)
              ? { point, reason: null }
              : { point: null, reason: "invalid_position" },
          );
        },
        (error) =>
          resolve({ point: null, reason: locationUnavailableReason(error) }),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 },
      );
    } catch {
      resolve({ point: null, reason: "unknown" });
    }
  });
}

function mapRecoveryRequest(
  snapshot: {
    id: string;
    data: (options?: SnapshotOptions) => Record<string, unknown>;
  },
): RecoveryRequest {
  const data = snapshot.data({ serverTimestamps: "estimate" });
  return {
    id: snapshot.id,
    donationId: data.donationId as string,
    recoveryPartnerId: (data.recoveryPartnerId as string | null) ?? null,
    recoveryMethod: data.recoveryMethod as RecoveryMethod,
    status: data.status as RecoveryStatus,
    createdAt: toIsoString(data.createdAt, "createdAt"),
    ...(data.acceptedAt instanceof Timestamp
      ? { acceptedAt: data.acceptedAt.toDate().toISOString() }
      : {}),
    ...(data.recoveredAt instanceof Timestamp
      ? { recoveredAt: data.recoveredAt.toDate().toISOString() }
      : {}),
  };
}

function sortNewestFirst<T extends { createdAt: string }>(items: T[]) {
  return items.sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );
}

export async function createDonation(input: NewDonation) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  const foodName =
    typeof input.foodName === "string" ? input.foodName.trim() : "";
  const location =
    typeof input.location === "string" ? input.location.trim() : "";
  const preparedTime = new Date(input.preparedTime);
  const pickupDeadline = new Date(input.pickupDeadline);
  const hasLatitude = input.latitude !== null;
  const hasLongitude = input.longitude !== null;

  if (!foodName || foodName.length > 80) {
    throw new Error("Food name must contain 1 to 80 characters.");
  }
  if (!isFoodCategory(input.foodCategory)) {
    throw new Error("Choose a valid food category.");
  }
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity <= 0 ||
    input.quantity > 10000
  ) {
    throw new Error("Quantity must be a whole number between 1 and 10,000.");
  }
  if (
    Number.isNaN(preparedTime.getTime()) ||
    Number.isNaN(pickupDeadline.getTime()) ||
    pickupDeadline <= preparedTime
  ) {
    throw new Error("Enter valid dates and a pickup deadline after preparation.");
  }
  if (!location || location.length > 160) {
    throw new Error("Pickup location must contain 1 to 160 characters.");
  }
  if (
    hasLatitude !== hasLongitude ||
    (hasLatitude &&
      (typeof input.latitude !== "number" ||
        typeof input.longitude !== "number" ||
        !Number.isFinite(input.latitude) ||
        !Number.isFinite(input.longitude) ||
        input.latitude < -90 ||
        input.latitude > 90 ||
        input.longitude < -180 ||
        input.longitude > 180))
  ) {
    throw new Error("Enter a valid latitude and longitude pair.");
  }

  const reference = await addDoc(collection(database, DONATIONS), {
    donorId: user.uid,
    foodName,
    foodCategory: input.foodCategory,
    quantity: input.quantity,
    preparedTime: Timestamp.fromDate(preparedTime),
    pickupDeadline: Timestamp.fromDate(pickupDeadline),
    location,
    latitude: input.latitude,
    longitude: input.longitude,
    status: "pending_inspection",
    createdAt: serverTimestamp(),
  });
  return reference.id;
}

export async function fetchDonations(
  role: UserRole,
  userId: string,
): Promise<FoodDonation[]> {
  const database = requireDatabase();
  const user = requireSignedInUser();
  if (user.uid !== userId) {
    throw new Error("You can only load records for the signed-in account.");
  }

  const donations = collection(database, DONATIONS);
  let snapshots;

  if (role === "donor") {
    snapshots = await getDocs(
      query(donations, where("donorId", "==", user.uid)),
    );
  } else if (role === "ngo") {
    const [available, assigned] = await Promise.all([
      withFirebaseOperation(
        "getDocs(food_donations where status=available_for_ngo)",
        () =>
          getDocs(
            query(donations, where("status", "==", "available_for_ngo")),
          ),
      ),
      withFirebaseOperation(
        "getDocs(food_donations where acceptedBy=currentUser)",
        () => getDocs(query(donations, where("acceptedBy", "==", user.uid))),
      ),
    ]);
    const uniqueSnapshots = new Map(
      [...available.docs, ...assigned.docs].map((snapshot) => [
        snapshot.id,
        snapshot,
      ]),
    );
    return sortNewestFirst(
      Array.from(uniqueSnapshots.values(), mapDonation),
    );
  } else if (role === "recovery") {
    const [unassigned, assigned, recovered] = await Promise.all([
      getDocs(
        query(
          donations,
          where("status", "==", "recovery_referred"),
          where("recoveryPartnerId", "==", null),
        ),
      ),
      getDocs(
        query(
          donations,
          where("status", "==", "recovery_referred"),
          where("recoveryPartnerId", "==", user.uid),
        ),
      ),
      getDocs(
        query(
          donations,
          where("status", "==", "recovered"),
          where("recoveryPartnerId", "==", user.uid),
        ),
      ),
    ]);
    const uniqueSnapshots = new Map(
      [...unassigned.docs, ...assigned.docs, ...recovered.docs].map((snapshot) => [
        snapshot.id,
        snapshot,
      ]),
    );
    return sortNewestFirst(
      Array.from(uniqueSnapshots.values(), mapDonation),
    );
  } else {
    snapshots = await getDocs(donations);
  }

  return sortNewestFirst(snapshots.docs.map(mapDonation));
}

export async function fetchRecoveryRequests(
  role: UserRole,
  userId: string,
): Promise<RecoveryRequest[]> {
  const database = requireDatabase();
  const user = requireSignedInUser();
  if (user.uid !== userId) {
    throw new Error("You can only load records for the signed-in account.");
  }
  if (role !== "recovery" && role !== "inspector" && role !== "admin") {
    return [];
  }

  const requests = collection(database, RECOVERY_REQUESTS);
  const snapshots =
    role === "admin" || role === "inspector"
      ? await getDocs(requests)
      : await Promise.all([
          getDocs(query(requests, where("status", "==", "pending"))),
          getDocs(query(requests, where("recoveryPartnerId", "==", user.uid))),
        ]).then((results) => {
          const unique = new Map(
            results.flatMap((result) =>
              result.docs.map((snapshot) => [snapshot.id, snapshot] as const),
            ),
          );
          return { docs: Array.from(unique.values()) };
        });

  return sortNewestFirst(snapshots.docs.map(mapRecoveryRequest));
}

export async function fetchUserCount(role: UserRole) {
  const database = requireDatabase();
  requireSignedInUser();
  if (role !== "admin") return null;
  const result = await getCountFromServer(collection(database, "users"));
  return result.data().count;
}

export async function fetchNgoDeclinedDonationIds(userId: string) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  if (user.uid !== userId) {
    throw new Error("You can only load records for the signed-in account.");
  }
  const snapshots = await withFirebaseOperation(
    "getDocs(ngo_declines where ngoId=currentUser)",
    () =>
      getDocs(
        query(
          collection(database, NGO_DECLINES),
          where("ngoId", "==", user.uid),
        ),
      ),
  );
  return snapshots.docs.map((snapshot) => snapshot.data().donationId as string);
}

/**
 * Watches the same role-scoped queries used by the dashboard loaders. The
 * callback deliberately only signals that data changed; the existing fetch
 * functions remain the single place that maps and validates Firestore data.
 */
export function subscribeToDashboardUpdates(
  role: UserRole,
  userId: string,
  onUpdate: () => void,
  onError: (error: unknown, operation: string) => void,
) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  if (user.uid !== userId) {
    throw new Error("You can only watch records for the signed-in account.");
  }

  const donations = collection(database, DONATIONS);
  const recoveryRequests = collection(database, RECOVERY_REQUESTS);
  const sources: { query: Query<DocumentData>; operation: string }[] = [];

  if (role === "donor") {
    sources.push({
      query: query(donations, where("donorId", "==", user.uid)),
      operation: "onSnapshot(food_donations where donorId=currentUser)",
    });
  } else if (role === "ngo") {
    sources.push(
      {
        query: query(donations, where("status", "==", "available_for_ngo")),
        operation:
          "onSnapshot(food_donations where status=available_for_ngo)",
      },
      {
        query: query(donations, where("acceptedBy", "==", user.uid)),
        operation: "onSnapshot(food_donations where acceptedBy=currentUser)",
      },
      {
        query: query(
          collection(database, NGO_DECLINES),
          where("ngoId", "==", user.uid),
        ),
        operation: "onSnapshot(ngo_declines where ngoId=currentUser)",
      },
    );
  } else if (role === "recovery") {
    sources.push(
      {
        query: query(
          donations,
          where("status", "==", "recovery_referred"),
          where("recoveryPartnerId", "==", null),
        ),
        operation: "onSnapshot(recovery_referred donations unassigned)",
      },
      {
        query: query(
          donations,
          where("status", "==", "recovery_referred"),
          where("recoveryPartnerId", "==", user.uid),
        ),
        operation: "onSnapshot(recovery_referred donations assigned)",
      },
      {
        query: query(
          donations,
          where("status", "==", "recovered"),
          where("recoveryPartnerId", "==", user.uid),
        ),
        operation: "onSnapshot(recovered donations assigned)",
      },
      {
        query: query(recoveryRequests, where("status", "==", "pending")),
        operation: "onSnapshot(recovery_requests where status=pending)",
      },
      {
        query: query(
          recoveryRequests,
          where("recoveryPartnerId", "==", user.uid),
        ),
        operation:
          "onSnapshot(recovery_requests where recoveryPartnerId=currentUser)",
      },
    );
  } else {
    // Inspectors and admins are authorized by the rules to watch all workflow
    // records; admins also watch user profiles so their count stays current.
    sources.push(
      { query: donations, operation: "onSnapshot(food_donations)" },
      {
        query: recoveryRequests,
        operation: "onSnapshot(recovery_requests)",
      },
    );
    if (role === "admin") {
      sources.push({
        query: collection(database, "users"),
        operation: "onSnapshot(users)",
      });
    }
  }

  let updateQueued = false;
  const queueUpdate = () => {
    if (updateQueued) return;
    updateQueued = true;
    Promise.resolve().then(() => {
      updateQueued = false;
      onUpdate();
    });
  };

  const unsubscribers = sources.map((source) =>
    onSnapshot(
      source.query,
      queueUpdate,
      (error) => onError(error, source.operation),
    ),
  );
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

export async function updateInspectionStatus(
  donationId: string,
  decision: InspectionDecision,
  notes: string,
  recoveryMethod: RecoveryMethod,
) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  const now = serverTimestamp();
  const batch = writeBatch(database);
  const donationStatus: DonationStatus =
    decision === "suitable" ? "available_for_ngo" : "recovery_referred";
  const inspectionReference = doc(database, INSPECTIONS, donationId);

  batch.update(doc(database, DONATIONS, donationId), {
    status: donationStatus,
    recoveryPartnerId: null,
    updatedAt: now,
  });
  batch.set(inspectionReference, {
    donationId,
    inspectorId: user.uid,
    decision,
    notes: notes.trim(),
    inspectedAt: now,
  });

  if (decision === "unsuitable") {
    const recoveryReference = doc(database, RECOVERY_REQUESTS, donationId);
    batch.set(recoveryReference, {
      donationId,
      recoveryPartnerId: null,
      recoveryMethod,
      status: "pending",
      createdAt: now,
    });
  }

  await batch.commit();
}

export async function declineDonationForNgo(donationId: string) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  await addDoc(collection(database, NGO_DECLINES), {
    donationId,
    ngoId: user.uid,
    createdAt: serverTimestamp(),
  });
}

async function updateDonationStatus(
  donationId: string,
  fields: Record<string, unknown>,
) {
  const database = requireDatabase();
  requireSignedInUser();
  await updateDoc(doc(database, DONATIONS, donationId), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}

export async function acceptDonation(donationId: string) {
  const user = requireSignedInUser();
  await updateDonationStatus(donationId, {
    status: "accepted",
    acceptedBy: user.uid,
    acceptedAt: serverTimestamp(),
  });
}

function trackingDocument(database: NonNullable<typeof db>, donationId: string) {
  return doc(
    database,
    DONATIONS,
    donationId,
    TRACKING,
    CURRENT_TRACKING,
  );
}

function trackingFromSnapshot(
  snapshot: DocumentSnapshot,
): DonationTracking | null {
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  if (!data) {
    throw new Error("Firestore returned an empty donation tracking record.");
  }
  return mapDonationTracking({ id: snapshot.id, data: () => data });
}

async function updatePickupState(
  donationId: string,
  point: TrackingPoint | null,
  userId: string,
): Promise<DonationPickupResult> {
  const database = requireDatabase();
  const donationReference = doc(database, DONATIONS, donationId);
  const trackingReference = trackingDocument(database, donationId);

  return runTransaction(database, async (transaction) => {
    const [donationSnapshot, trackingSnapshot] = await Promise.all([
      transaction.get(donationReference),
      transaction.get(trackingReference),
    ]);
    if (!donationSnapshot.exists()) {
      throw new Error("This donation no longer exists.");
    }

    const donation = donationSnapshot.data();
    if (donation.acceptedBy !== userId) {
      throw new Error("Only the NGO that accepted this donation can confirm pickup.");
    }
    if (donation.status === "picked_up") {
      const tracking = trackingFromSnapshot(trackingSnapshot);
      if (tracking && tracking.volunteerUid !== userId) {
        throw new Error("The donation tracking record has a different volunteer.");
      }
      return {
        confirmedStatus: "picked_up",
        trackingStarted: tracking?.isActive === true,
        trackingUnavailableReason: null,
      };
    }
    if (donation.status !== "accepted") {
      throw new Error("Only an accepted donation can be picked up.");
    }
    if (trackingSnapshot.exists()) {
      throw new Error("Tracking already exists; pickup cannot restart it.");
    }

    const now = serverTimestamp();
    transaction.update(donationReference, {
      status: "picked_up",
      pickedUpAt: now,
      updatedAt: now,
    });
    if (point) {
      if (!isValidTrackingPoint(point)) {
        throw new Error("The initial GPS point is invalid.");
      }
      transaction.set(trackingReference, {
        volunteerUid: userId,
        latitude: point.latitude,
        longitude: point.longitude,
        accuracyM: point.accuracyM,
        startedAt: now,
        updatedAt: now,
        isActive: true,
        stoppedAt: null,
      });
    }
    return {
      confirmedStatus: "picked_up",
      trackingStarted: point !== null,
      trackingUnavailableReason: null,
    };
  });
}

async function readPickupResultFromServer(
  donationId: string,
  userId: string,
): Promise<DonationPickupResult | null> {
  const database = requireDatabase();
  const [donationSnapshot, trackingSnapshot] = await Promise.all([
    getDocFromServer(doc(database, DONATIONS, donationId)),
    getDocFromServer(trackingDocument(database, donationId)),
  ]);
  if (!donationSnapshot.exists()) {
    throw new Error("This donation no longer exists.");
  }

  const donation = donationSnapshot.data();
  if (donation.acceptedBy !== userId) {
    throw new Error("Only the NGO that accepted this donation can confirm pickup.");
  }
  if (donation.status === "accepted") {
    if (trackingSnapshot.exists()) {
      throw new Error("Tracking already exists; pickup cannot restart it.");
    }
    return null;
  }
  if (donation.status !== "picked_up" && donation.status !== "distributed") {
    throw new Error("The donation has not been picked up.");
  }

  const tracking = trackingFromSnapshot(trackingSnapshot);
  if (
    tracking &&
    (tracking.volunteerUid !== userId ||
      (donation.status === "distributed" && tracking.isActive))
  ) {
    throw new Error("The donation and tracking records are inconsistent.");
  }
  return {
    confirmedStatus: donation.status,
    trackingStarted: donation.status === "picked_up" && tracking?.isActive === true,
    trackingUnavailableReason: null,
  };
}

function pickupConfirmationUnknownError() {
  return new Error(
    "Firestore could not confirm the pickup result. Check your connection and refresh before retrying.",
  );
}

export async function confirmDonationPickup(
  donationId: string,
  location: LocationCaptureResult,
): Promise<DonationPickupResult> {
  const user = requireSignedInUser();
  const includeLocationOutcome = (
    result: DonationPickupResult,
  ): DonationPickupResult => {
    if (
      location.point !== null ||
      result.confirmedStatus !== "picked_up" ||
      result.trackingStarted
    ) {
      return result;
    }
    return {
      ...result,
      trackingUnavailableReason: location.reason,
    };
  };

  try {
    const result = await updatePickupState(
      donationId,
      location.point,
      user.uid,
    );
    return includeLocationOutcome(result);
  } catch (pickupError) {
    let reconciled: DonationPickupResult | null;
    try {
      reconciled = await readPickupResultFromServer(donationId, user.uid);
    } catch {
      throw pickupConfirmationUnknownError();
    }
    if (reconciled) return includeLocationOutcome(reconciled);

    if (location.point) {
      try {
        const pickup = await updatePickupState(donationId, null, user.uid);
        return {
          ...pickup,
          trackingUnavailableReason: "tracking_start_failed",
        };
      } catch {
        try {
          reconciled = await readPickupResultFromServer(donationId, user.uid);
        } catch {
          throw pickupConfirmationUnknownError();
        }
        if (reconciled) return reconciled;
        throw new Error(
          pickupError instanceof Error
            ? `Pickup could not be confirmed. ${pickupError.message}`
            : "Pickup could not be confirmed. Check your connection and try again.",
        );
      }
    }
    throw pickupError;
  }
}

export async function updateDonationTracking(
  donationId: string,
  point: TrackingPoint,
) {
  if (!isValidTrackingPoint(point)) {
    throw new Error("The GPS coordinates or accuracy are invalid.");
  }
  const database = requireDatabase();
  const user = requireSignedInUser();
  const donationReference = doc(database, DONATIONS, donationId);
  const trackingReference = trackingDocument(database, donationId);

  await withFirebaseOperation(
    "runTransaction(updateDonationTracking)",
    () =>
      runTransaction(database, async (transaction) => {
        const [donationSnapshot, trackingSnapshot] = await Promise.all([
          transaction.get(donationReference),
          transaction.get(trackingReference),
        ]);
        if (
          !donationSnapshot.exists() ||
          donationSnapshot.data().status !== "picked_up" ||
          donationSnapshot.data().acceptedBy !== user.uid ||
          !trackingSnapshot.exists()
        ) {
          throw new Error(
            "Location sharing is no longer active for this donation.",
          );
        }
        const tracking = trackingFromSnapshot(trackingSnapshot);
        if (!tracking) {
          throw new Error("Donation tracking is not available.");
        }
        if (!tracking.isActive || tracking.volunteerUid !== user.uid) {
          throw new Error(
            "Location sharing is no longer active for this donation.",
          );
        }
        transaction.update(trackingReference, {
          latitude: point.latitude,
          longitude: point.longitude,
          accuracyM: point.accuracyM,
          updatedAt: serverTimestamp(),
        });
      }),
  );
}

export function watchDonationTracking(
  donationId: string,
  onError: (error: unknown) => void,
): () => void {
  requireSignedInUser();
  const existingWatcher = activeDonationWatchers.get(donationId);
  if (existingWatcher) return existingWatcher;

  if (typeof navigator === "undefined") {
    throw new Error("This browser cannot watch GPS location.");
  }
  let geolocation: Geolocation;
  try {
    geolocation = navigator.geolocation;
    if (
      !geolocation ||
      typeof geolocation.watchPosition !== "function" ||
      typeof geolocation.clearWatch !== "function"
    ) {
      throw new Error("This browser cannot watch GPS location.");
    }
  } catch {
    throw new Error("This browser cannot watch GPS location.");
  }

  let active = true;
  let writing = false;
  let lastWriteAt = 0;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let queuedPoint: TrackingPoint | null = null;
  let watchId: number | null = null;

  const stop = () => {
    active = false;
    queuedPoint = null;
    if (flushTimer !== null) clearTimeout(flushTimer);
    if (watchId !== null) geolocation.clearWatch(watchId);
    if (activeDonationWatchers.get(donationId) === stop) {
      activeDonationWatchers.delete(donationId);
    }
  };
  const reportFailure = (error: unknown) => {
    if (!active) return;
    stop();
    onError(error);
  };
  const flushUpdates = async () => {
    if (writing || !active || !queuedPoint) return;
    const delay = Math.max(0, 5000 - (Date.now() - lastWriteAt));
    if (delay > 0) {
      if (flushTimer === null) {
        flushTimer = setTimeout(() => {
          flushTimer = null;
          void flushUpdates();
        }, delay);
      }
      return;
    }

    writing = true;
    try {
      const point = queuedPoint;
      queuedPoint = null;
      lastWriteAt = Date.now();
      await updateDonationTracking(donationId, point);
    } catch (error) {
      reportFailure(error);
    } finally {
      writing = false;
      if (active && queuedPoint) void flushUpdates();
    }
  };

  try {
    watchId = geolocation.watchPosition(
      (position) => {
        const point: TrackingPoint = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyM: position.coords.accuracy,
        };
        if (!isValidTrackingPoint(point)) {
          reportFailure(new Error("The browser returned invalid GPS coordinates."));
          return;
        }
        queuedPoint = point;
        void flushUpdates();
      },
      (error) => reportFailure(locationUnavailableReason(error)),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Could not start browser GPS tracking: ${error.message}`
        : "Could not start browser GPS tracking.",
    );
  }
  activeDonationWatchers.set(donationId, stop);
  return stop;
}

export function stopDonationTrackingWatcher(donationId: string) {
  activeDonationWatchers.get(donationId)?.();
}

export async function stopActiveDonationTrackingWatchers() {
  const donationIds = Array.from(activeDonationWatchers.keys());
  donationIds.forEach((donationId) =>
    activeDonationWatchers.get(donationId)?.(),
  );
  const results = await Promise.allSettled(
    donationIds.map((donationId) => stopDonationTracking(donationId)),
  );
  results.forEach((result) => {
    if (result.status === "rejected") {
      logFirebaseError(
        result.reason,
        "stopDonationTracking(before sign-out)",
      );
    }
  });
}

export async function stopDonationTracking(donationId: string) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  const donationReference = doc(database, DONATIONS, donationId);
  const trackingReference = trackingDocument(database, donationId);

  const stopped = await withFirebaseOperation(
    "runTransaction(stopDonationTracking)",
    () =>
      runTransaction(database, async (transaction) => {
        const [donationSnapshot, trackingSnapshot] = await Promise.all([
          transaction.get(donationReference),
          transaction.get(trackingReference),
        ]);
        if (!donationSnapshot.exists() || !trackingSnapshot.exists()) {
          return false;
        }
        const donation = donationSnapshot.data();
        const tracking = trackingFromSnapshot(trackingSnapshot);
        if (!tracking) {
          throw new Error("Donation tracking is not available.");
        }
        if (
          donation.acceptedBy !== user.uid ||
          tracking.volunteerUid !== user.uid
        ) {
          throw new Error("Only the assigned NGO can stop location sharing.");
        }
        if (!tracking.isActive) return false;
        if (donation.status !== "picked_up") {
          throw new Error(
            "Location sharing can only be stopped before distribution.",
          );
        }
        transaction.update(trackingReference, {
          latitude: null,
          longitude: null,
          accuracyM: null,
          isActive: false,
          updatedAt: serverTimestamp(),
          stoppedAt: serverTimestamp(),
        });
        return true;
      }),
  );
  if (stopped) stopDonationTrackingWatcher(donationId);
  return stopped;
}

export async function confirmDonationDistribution(donationId: string) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  const donationReference = doc(database, DONATIONS, donationId);
  const trackingReference = trackingDocument(database, donationId);

  try {
    await runTransaction(database, async (transaction) => {
      const [donationSnapshot, trackingSnapshot] = await Promise.all([
        transaction.get(donationReference),
        transaction.get(trackingReference),
      ]);
      if (!donationSnapshot.exists()) {
        throw new Error("This donation no longer exists.");
      }
      const donation = donationSnapshot.data();
      if (donation.acceptedBy !== user.uid) {
        throw new Error("Only the assigned NGO can confirm distribution.");
      }
      if (donation.status === "distributed") {
        const tracking = trackingFromSnapshot(trackingSnapshot);
        if (tracking?.isActive) {
          throw new Error("Distribution was recorded without stopping tracking.");
        }
        return;
      }
      if (donation.status !== "picked_up") {
        throw new Error("Only a picked-up donation can be distributed.");
      }

      const tracking = trackingFromSnapshot(trackingSnapshot);
      if (tracking && tracking.volunteerUid !== user.uid) {
        throw new Error("The donation tracking record has a different volunteer.");
      }
      const now = serverTimestamp();
      transaction.update(donationReference, {
        status: "distributed",
        distributedAt: now,
        updatedAt: now,
      });
      if (tracking?.isActive) {
        transaction.update(trackingReference, {
          latitude: null,
          longitude: null,
          accuracyM: null,
          isActive: false,
          updatedAt: now,
          stoppedAt: now,
        });
      }
    });
  } catch (distributionError) {
    try {
      const [donationSnapshot, trackingSnapshot] = await Promise.all([
        getDocFromServer(donationReference),
        getDocFromServer(trackingReference),
      ]);
      if (
        donationSnapshot.exists() &&
        donationSnapshot.data().acceptedBy === user.uid &&
        donationSnapshot.data().status === "distributed"
      ) {
        const tracking = trackingFromSnapshot(trackingSnapshot);
        if (!tracking || !tracking.isActive) {
          stopDonationTrackingWatcher(donationId);
          return;
        }
      }
    } catch (reconciliationError) {
      logFirebaseError(
        distributionError,
        "runTransaction(confirmDonationDistribution)",
      );
      logFirebaseError(
        reconciliationError,
        "confirmDonationDistribution(reconcile server state)",
      );
      throw new Error(
        "Firestore could not confirm distribution. Check your connection and refresh before retrying.",
      );
    }
    logFirebaseError(
      distributionError,
      "runTransaction(confirmDonationDistribution)",
    );
    throw distributionError;
  }
  stopDonationTrackingWatcher(donationId);
}

export function subscribeToDonationTracking(
  donationId: string,
  onUpdate: (tracking: DonationTracking | null) => void,
  onError: (error: unknown, operation: string) => void,
) {
  const database = requireDatabase();
  requireSignedInUser();
  return onSnapshot(
    trackingDocument(database, donationId),
    (snapshot) => {
      try {
        onUpdate(trackingFromSnapshot(snapshot));
      } catch (error) {
        onError(error, "onSnapshot(donation_tracking_current data validation)");
      }
    },
    (error) => onError(error, "onSnapshot(donation_tracking_current)"),
  );
}

export async function updateRecoveryRequest(
  request: RecoveryRequest,
  status: Extract<RecoveryStatus, "accepted" | "recovered">,
) {
  const database = requireDatabase();
  const user = requireSignedInUser();
  const batch = writeBatch(database);
  const requestUpdates: Record<string, unknown> = { status };
  if (status === "accepted") {
    requestUpdates.recoveryPartnerId = user.uid;
    requestUpdates.acceptedAt = serverTimestamp();
    batch.update(doc(database, DONATIONS, request.donationId), {
      recoveryPartnerId: user.uid,
      updatedAt: serverTimestamp(),
    });
  } else {
    requestUpdates.recoveredAt = serverTimestamp();
  }
  batch.update(doc(database, RECOVERY_REQUESTS, request.id), requestUpdates);

  if (status === "recovered") {
    batch.update(doc(database, DONATIONS, request.donationId), {
      status: "recovered",
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}
