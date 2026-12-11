import type {
  FoodDonation,
  NgoPreferences,
} from "@/types";

export type MatchFactorStatus = "compatible" | "incompatible" | "unavailable";

export interface MatchFactor {
  status: MatchFactorStatus;
  value: string;
}

export interface NgoMatchFactors {
  distance: MatchFactor;
  capacity: MatchFactor;
  category: MatchFactor;
  dietary: MatchFactor;
}

const EARTH_RADIUS_KM = 6371.0088;

export function formatDonationQuantity(
  donation: Pick<FoodDonation, "quantity" | "quantityUnit">,
) {
  return donation.quantityUnit
    ? `${donation.quantity} ${donation.quantityUnit}`
    : `${donation.quantity} · unit not recorded`;
}

function isLatitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -90 &&
    value <= 90
  );
}

function isLongitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}

export function hasValidCoordinates(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): boolean {
  return isLatitude(latitude) && isLongitude(longitude);
}

export function calculateDistanceKm(
  firstLatitude: number,
  firstLongitude: number,
  secondLatitude: number,
  secondLongitude: number,
) {
  if (
    !isLatitude(firstLatitude) ||
    !isLongitude(firstLongitude) ||
    !isLatitude(secondLatitude) ||
    !isLongitude(secondLongitude)
  ) {
    return null;
  }

  const radians = (degrees: number) => degrees * (Math.PI / 180);
  const latitudeDelta = radians(secondLatitude - firstLatitude);
  const longitudeDelta = radians(secondLongitude - firstLongitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(firstLatitude)) *
      Math.cos(radians(secondLatitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));
  const centralAngle =
    2 *
    Math.atan2(
      Math.sqrt(boundedHaversine),
      Math.sqrt(1 - boundedHaversine),
    );
  return EARTH_RADIUS_KM * centralAngle;
}

function unavailable(value: string): MatchFactor {
  return { status: "unavailable", value };
}

export function calculateNgoMatchFactors(
  donation: FoodDonation,
  preferences: NgoPreferences,
): NgoMatchFactors {
  let distance: MatchFactor;
  if (
    !isLatitude(donation.latitude) ||
    !isLongitude(donation.longitude) ||
    !hasValidCoordinates(donation.latitude, donation.longitude)
  ) {
    distance = unavailable("Pickup coordinates not provided");
  } else if (
    !isLatitude(preferences.pickupLatitude) ||
    !isLongitude(preferences.pickupLongitude) ||
    !hasValidCoordinates(
      preferences.pickupLatitude,
      preferences.pickupLongitude,
    )
  ) {
    distance = unavailable("NGO pickup point not configured");
  } else {
    const distanceKm = calculateDistanceKm(
      donation.latitude,
      donation.longitude,
      preferences.pickupLatitude,
      preferences.pickupLongitude,
    );
    if (distanceKm === null) {
      distance = unavailable("Coordinates are invalid");
    } else if (preferences.pickupServiceRadiusKm === null) {
      distance = unavailable(
        `${distanceKm.toFixed(1)} km · service radius not configured`,
      );
    } else {
      const withinRange = distanceKm <= preferences.pickupServiceRadiusKm;
      distance = {
        status: withinRange ? "compatible" : "incompatible",
        value: `${distanceKm.toFixed(1)} km · ${
          withinRange ? "within" : "outside"
        } ${preferences.pickupServiceRadiusKm} km service radius`,
      };
    }
  }

  let capacity: MatchFactor;
  if (
    donation.quantityUnit !== "servings" ||
    !Number.isInteger(donation.quantity) ||
    donation.quantity <= 0
  ) {
    capacity = unavailable("Serving quantity not recorded");
  } else if (
    preferences.maxServingsPerPickup === null ||
    !Number.isFinite(preferences.maxServingsPerPickup)
  ) {
    capacity = unavailable("Capacity not configured");
  } else {
    const fits = donation.quantity <= preferences.maxServingsPerPickup;
    capacity = {
      status: fits ? "compatible" : "incompatible",
      value: `${donation.quantity} servings · ${
        fits ? "within" : "over"
      } ${preferences.maxServingsPerPickup}-serving limit`,
    };
  }

  let category: MatchFactor;
  if (preferences.preferredFoodCategories === null) {
    category = unavailable("Category preferences not configured");
  } else if (preferences.preferredFoodCategories.length === 0) {
    category = { status: "compatible", value: "No category restriction" };
  } else {
    const matches = preferences.preferredFoodCategories.includes(
      donation.foodCategory,
    );
    category = {
      status: matches ? "compatible" : "incompatible",
      value: matches ? "Preferred category" : "Not in preferred categories",
    };
  }

  let dietary: MatchFactor;
  if (preferences.acceptedDietaryTypes === null) {
    dietary = unavailable("Donation type or NGO preference not recorded");
  } else if (preferences.acceptedDietaryTypes.length === 0) {
    dietary = { status: "compatible", value: "No dietary restriction" };
  } else if (donation.dietaryType == null) {
    dietary = unavailable("Donation dietary type not recorded");
  } else {
    const matches = preferences.acceptedDietaryTypes.includes(
      donation.dietaryType,
    );
    dietary = {
      status: matches ? "compatible" : "incompatible",
      value: matches
        ? "Accepted dietary type"
        : "Not accepted by this NGO",
    };
  }

  return { distance, capacity, category, dietary };
}

export function formatTimeRemaining(deadline: string, now = Date.now()) {
  const deadlineTime = new Date(deadline).getTime();
  if (!Number.isFinite(deadlineTime)) return "Time unavailable";
  const minutes = Math.ceil((deadlineTime - now) / 60_000);
  if (minutes <= 0) return "Deadline passed";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes === 0
    ? `${hours} hr`
    : `${hours} hr ${remainingMinutes} min`;
}

export function getPickupUrgency(
  deadline: string,
  now = Date.now(),
): "Low" | "Medium" | "High" | "Past deadline" | "Unavailable" {
  const deadlineTime = new Date(deadline).getTime();
  if (!Number.isFinite(deadlineTime)) return "Unavailable";
  const remaining = deadlineTime - now;
  if (remaining <= 0) return "Past deadline";
  if (remaining <= 60 * 60 * 1000) return "High";
  if (remaining <= 4 * 60 * 60 * 1000) return "Medium";
  return "Low";
}
