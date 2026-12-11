export type UserRole = "donor" | "inspector" | "ngo" | "recovery" | "admin";

export type DonationStatus =
  | "pending_inspection"
  | "available_for_ngo"
  | "accepted"
  | "picked_up"
  | "distributed"
  | "recovery_referred"
  | "recovered";

export const FOOD_CATEGORIES = [
  "Prepared meal",
  "Produce",
  "Bakery",
  "Packaged food",
  "Organic by-product",
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const DIETARY_TYPES = ["vegetarian", "non_vegetarian"] as const;
export type DietaryType = (typeof DIETARY_TYPES)[number];

export const QUANTITY_UNITS = ["servings", "pieces", "kg", "packs"] as const;
export type QuantityUnit = (typeof QUANTITY_UNITS)[number];

export function isFoodCategory(value: unknown): value is FoodCategory {
  return (
    typeof value === "string" &&
    FOOD_CATEGORIES.some((category) => category === value)
  );
}

export function isDietaryType(value: unknown): value is DietaryType {
  return (
    typeof value === "string" &&
    DIETARY_TYPES.some((dietaryType) => dietaryType === value)
  );
}

export function isQuantityUnit(value: unknown): value is QuantityUnit {
  return (
    typeof value === "string" &&
    QUANTITY_UNITS.some((quantityUnit) => quantityUnit === value)
  );
}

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
  foodCategory: FoodCategory;
  quantity: number;
  preparedTime: string;
  pickupDeadline: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  description?: string | null;
  bestBefore?: string | null;
  dietaryType?: DietaryType | null;
  quantityUnit?: QuantityUnit | null;
  status: DonationStatus;
  createdAt: string;
  acceptedBy?: string | null;
  acceptedAt?: string;
  pickedUpAt?: string;
  distributedAt?: string;
  recoveryPartnerId?: string | null;
  updatedAt?: string;
}

export interface TrackingPoint {
  latitude: number;
  longitude: number;
  accuracyM: number;
}

export interface DonationTracking {
  volunteerUid: string;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  startedAt: string;
  updatedAt: string;
  isActive: boolean;
  stoppedAt: string | null;
}

export type LocationUnavailableReason =
  | "unsupported"
  | "permission_denied"
  | "position_unavailable"
  | "timeout"
  | "invalid_position"
  | "unknown";

export type LocationCaptureResult =
  | { point: TrackingPoint; reason: null }
  | { point: null; reason: LocationUnavailableReason };

export interface DonationPickupResult {
  confirmedStatus: "picked_up" | "distributed";
  trackingStarted: boolean;
  trackingUnavailableReason:
    | LocationUnavailableReason
    | "tracking_start_failed"
    | null;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  location: string;
  createdAt: string;
}

export interface NgoPreferences {
  maxServingsPerPickup: number | null;
  preferredFoodCategories: FoodCategory[] | null;
  acceptedDietaryTypes: DietaryType[] | null;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  pickupServiceRadiusKm: number | null;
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
  acceptedAt?: string;
  recoveredAt?: string;
}

export type NewDonation = Omit<
  FoodDonation,
  | "id"
  | "donorId"
  | "description"
  | "bestBefore"
  | "dietaryType"
  | "quantityUnit"
  | "status"
  | "createdAt"
  | "acceptedBy"
  | "acceptedAt"
  | "pickedUpAt"
  | "distributedAt"
  | "updatedAt"
>;
