import type {
  DemoData,
  DonationStatus,
  FoodDonation,
  InspectionDecision,
  RecoveryMethod,
} from "@/types";

const STORAGE_KEY = "jeevasetu-demo-v1";

const initialData: DemoData = {
  donations: [
    {
      id: "food-101",
      donorId: "demo-donor",
      foodName: "Vegetable pulao",
      foodCategory: "Prepared meal",
      quantity: 24,
      preparedTime: "2026-11-08T06:30:00.000Z",
      pickupDeadline: "2026-11-08T12:30:00.000Z",
      location: "ATME College, Main Block",
      latitude: null,
      longitude: null,
      status: "pending_inspection",
      createdAt: "2026-11-08T07:00:00.000Z",
    },
    {
      id: "food-102",
      donorId: "demo-donor",
      foodName: "Seasonal fruit boxes",
      foodCategory: "Produce",
      quantity: 12,
      preparedTime: "2026-11-08T05:30:00.000Z",
      pickupDeadline: "2026-11-08T14:00:00.000Z",
      location: "ATME College, Canteen",
      latitude: null,
      longitude: null,
      status: "available_for_ngo",
      createdAt: "2026-11-08T06:00:00.000Z",
    },
    {
      id: "food-103",
      donorId: "demo-donor",
      foodName: "Fresh bread loaves",
      foodCategory: "Bakery",
      quantity: 18,
      preparedTime: "2026-11-08T04:30:00.000Z",
      pickupDeadline: "2026-11-08T13:00:00.000Z",
      location: "ATME College, Canteen",
      latitude: null,
      longitude: null,
      status: "accepted",
      createdAt: "2026-11-08T05:00:00.000Z",
    },
    {
      id: "food-104",
      donorId: "demo-donor",
      foodName: "Vegetable trimmings",
      foodCategory: "Organic by-product",
      quantity: 8,
      preparedTime: "2026-11-08T03:30:00.000Z",
      pickupDeadline: "2026-11-08T15:00:00.000Z",
      location: "ATME College, Canteen",
      latitude: null,
      longitude: null,
      status: "recovery_referred",
      createdAt: "2026-11-08T04:00:00.000Z",
    },
    {
      id: "food-105",
      donorId: "demo-donor",
      foodName: "Packed lemon rice",
      foodCategory: "Prepared meal",
      quantity: 10,
      preparedTime: "2026-11-07T06:00:00.000Z",
      pickupDeadline: "2026-11-07T12:00:00.000Z",
      location: "ATME College, Main Block",
      latitude: null,
      longitude: null,
      status: "distributed",
      createdAt: "2026-11-07T07:00:00.000Z",
    },
  ],
  inspections: [
    {
      id: "inspection-301",
      donationId: "food-104",
      inspectorId: "demo-inspector",
      decision: "unsuitable",
      notes: "Organic trimmings are not part of the edible-food workflow.",
      inspectedAt: "2026-11-08T04:10:00.000Z",
    },
  ],
  ngoDeclinedDonationIds: [],
  recoveryRequests: [
    {
      id: "recovery-201",
      donationId: "food-104",
      recoveryPartnerId: null,
      recoveryMethod: "composting",
      status: "pending",
      createdAt: "2026-11-08T04:15:00.000Z",
    },
  ],
};

function isDemoData(value: unknown): value is DemoData {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Record<string, unknown>;
  return (
    Array.isArray(data.donations) &&
    Array.isArray(data.inspections) &&
    Array.isArray(data.recoveryRequests)
  );
}

function loadInitialData(): DemoData {
  if (typeof window === "undefined") return initialData;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialData;
    const parsed: unknown = JSON.parse(saved);
    if (isDemoData(parsed)) {
      return {
        ...parsed,
        ngoDeclinedDonationIds: Array.isArray(parsed.ngoDeclinedDonationIds)
          ? parsed.ngoDeclinedDonationIds
          : [],
      };
    }
    console.error("Saved JeevaSetu demo data has an invalid shape.");
  } catch (error) {
    console.error("Could not read saved JeevaSetu demo data.", error);
  }
  return initialData;
}

let data = loadInitialData();
const listeners = new Set<() => void>();

export function subscribeDemoStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDemoSnapshot() {
  return data;
}

export function getServerDemoSnapshot() {
  return initialData;
}

function updateData(next: DemoData) {
  data = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Could not save JeevaSetu demo data in this browser.", error);
    }
  }
  listeners.forEach((listener) => listener());
}

export function createDonation(
  input: Omit<FoodDonation, "id" | "createdAt" | "status">,
) {
  const donation: FoodDonation = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    status: "pending_inspection",
  };
  updateData({ ...data, donations: [donation, ...data.donations] });
  return donation;
}

export function setDonationStatus(id: string, status: DonationStatus) {
  updateData({
    ...data,
    donations: data.donations.map((donation) =>
      donation.id === id ? { ...donation, status } : donation,
    ),
  });
}

export function declineDonationForNgo(id: string) {
  if (data.ngoDeclinedDonationIds.includes(id)) return;
  updateData({
    ...data,
    ngoDeclinedDonationIds: [...data.ngoDeclinedDonationIds, id],
  });
}

export function recordInspection(
  donationId: string,
  decision: InspectionDecision,
  notes: string,
  recoveryMethod: RecoveryMethod,
) {
  const inspection = {
    id: crypto.randomUUID(),
    donationId,
    inspectorId: "demo-inspector",
    decision,
    notes,
    inspectedAt: new Date().toISOString(),
  };
  const donationStatus: DonationStatus =
    decision === "suitable" ? "available_for_ngo" : "recovery_referred";
  const recoveryRequests =
    decision === "unsuitable"
      ? [
          {
            id: crypto.randomUUID(),
            donationId,
            recoveryPartnerId: null,
            recoveryMethod,
            status: "pending" as const,
            createdAt: new Date().toISOString(),
          },
          ...data.recoveryRequests,
        ]
      : data.recoveryRequests;

  updateData({
    ...data,
    inspections: [inspection, ...data.inspections],
    recoveryRequests,
    donations: data.donations.map((donation) =>
      donation.id === donationId
        ? { ...donation, status: donationStatus }
        : donation,
    ),
  });
}

export function updateRecoveryRequest(id: string, status: "accepted" | "recovered") {
  const request = data.recoveryRequests.find((item) => item.id === id);
  if (!request) return;
  updateData({
    ...data,
    recoveryRequests: data.recoveryRequests.map((item) =>
      item.id === id
        ? {
            ...item,
            status,
            recoveryPartnerId:
              status === "accepted" ? "demo-recovery-partner" : item.recoveryPartnerId,
          }
        : item,
    ),
    donations:
      status === "recovered"
        ? data.donations.map((donation) =>
            donation.id === request.donationId
              ? { ...donation, status: "recovered" }
              : donation,
          )
        : data.donations,
  });
}
