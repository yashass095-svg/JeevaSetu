import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateDistanceKm,
  calculateNgoMatchFactors,
  formatTimeRemaining,
  getPickupUrgency,
} from "../lib/ngo-matching.ts";

const preferences = {
  maxServingsPerPickup: 20,
  preferredFoodCategories: ["Prepared meal"],
  acceptedDietaryTypes: ["vegetarian"],
  pickupLatitude: 0,
  pickupLongitude: 0,
  pickupServiceRadiusKm: 10,
};

function donation(overrides = {}) {
  return {
    id: "donation",
    donorId: "donor",
    foodName: "Prepared meal",
    foodCategory: "Prepared meal",
    quantity: 12,
    quantityUnit: "servings",
    preparedTime: "2026-12-11T08:00:00.000Z",
    pickupDeadline: "2026-12-11T12:00:00.000Z",
    location: "Pickup point",
    latitude: 0,
    longitude: 0,
    status: "available_for_ngo",
    createdAt: "2026-12-11T08:00:00.000Z",
    ...overrides,
  };
}

test("distance uses coordinate pairs and rejects invalid points", () => {
  assert.equal(calculateDistanceKm(0, 0, 0, 0), 0);
  assert.ok(Math.abs(calculateDistanceKm(0, 0, 0, 1) - 111.2) < 0.2);
  assert.equal(calculateDistanceKm(91, 0, 0, 0), null);
});

test("distance factor distinguishes in-range, out-of-range, and missing data", () => {
  assert.equal(
    calculateNgoMatchFactors(donation(), preferences).distance.status,
    "compatible",
  );
  assert.equal(
    calculateNgoMatchFactors(donation({ longitude: 1 }), preferences).distance
      .status,
    "incompatible",
  );
  assert.equal(
    calculateNgoMatchFactors(donation({ latitude: null, longitude: null }), preferences)
      .distance.status,
    "unavailable",
  );
});

test("capacity only compares explicit serving quantities", () => {
  assert.equal(
    calculateNgoMatchFactors(donation(), preferences).capacity.status,
    "compatible",
  );
  assert.equal(
    calculateNgoMatchFactors(donation({ quantity: 21 }), preferences).capacity
      .status,
    "incompatible",
  );
  assert.equal(
    calculateNgoMatchFactors(donation({ quantityUnit: undefined }), preferences)
      .capacity.status,
    "unavailable",
  );
});

test("category and dietary factors distinguish unset preferences from mismatches", () => {
  const mismatched = donation({
    foodCategory: "Bakery",
    dietaryType: "non_vegetarian",
  });
  const factors = calculateNgoMatchFactors(mismatched, preferences);
  assert.equal(factors.category.status, "incompatible");
  assert.equal(factors.dietary.status, "incompatible");

  const unconfigured = calculateNgoMatchFactors(donation(), {
    ...preferences,
    preferredFoodCategories: null,
    acceptedDietaryTypes: null,
  });
  assert.equal(unconfigured.category.status, "unavailable");
  assert.equal(unconfigured.dietary.status, "unavailable");
});

test("an explicit no-restriction preference is not treated as missing", () => {
  const factors = calculateNgoMatchFactors(donation(), {
    ...preferences,
    preferredFoodCategories: [],
    acceptedDietaryTypes: [],
  });
  assert.equal(factors.category.status, "compatible");
  assert.equal(factors.dietary.status, "compatible");
});

test("deadline display handles remaining, expired, and invalid deadlines", () => {
  const now = Date.parse("2026-12-11T10:00:00.000Z");
  assert.equal(
    formatTimeRemaining("2026-12-11T11:30:00.000Z", now),
    "1 hr 30 min",
  );
  assert.equal(
    formatTimeRemaining("2026-12-11T09:00:00.000Z", now),
    "Deadline passed",
  );
  assert.equal(formatTimeRemaining("not-a-date", now), "Time unavailable");
  assert.equal(getPickupUrgency("2026-12-11T10:30:00.000Z", now), "High");
  assert.equal(getPickupUrgency("not-a-date", now), "Unavailable");
});
