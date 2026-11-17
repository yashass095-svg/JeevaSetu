export type UserRole = "donor" | "inspector" | "ngo" | "recovery" | "admin";

export type DonationStatus =
  | "pending_inspection"
  | "suitable"
  | "unsuitable"
  | "available_for_ngo"
  | "accepted"
  | "picked_up"
  | "distributed"
  | "recovery_referred"
  | "recovered";

export type InspectionDecision = "suitable" | "unsuitable";
export type RecoveryMethod =
  | "composting"
  | "biodegradable_processing"
  | "farming";
export type RecoveryStatus = "pending" | "accepted" | "recovered";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  location: string;
  createdAt: string;
}

export interface FoodDonation {
  id: string;
  donorId: string;
  foodName: string;
  foodCategory: string;
  quantity: number;
  preparedTime: string;
  pickupDeadline: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  status: DonationStatus;
  createdAt: string;
}

export interface Inspection {
  id: string;
  donationId: string;
  inspectorId: string;
  decision: InspectionDecision;
  notes: string;
  inspectedAt: string;
}

export interface RecoveryRequest {
  id: string;
  donationId: string;
  recoveryPartnerId: string | null;
  recoveryMethod: RecoveryMethod;
  status: RecoveryStatus;
  createdAt: string;
}

export interface DemoData {
  donations: FoodDonation[];
  inspections: Inspection[];
  recoveryRequests: RecoveryRequest[];
  ngoDeclinedDonationIds: string[];
}
