"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppData } from "@/components/app-provider";
import {
  captureDonationLocation,
  createDonation,
} from "@/lib/firestore-service";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import {
  FOOD_CATEGORIES,
  isFoodCategory,
  type LocationUnavailableReason,
  type TrackingPoint,
} from "@/types";

function locationUnavailableMessage(reason: LocationUnavailableReason) {
  switch (reason) {
    case "permission_denied":
      return "Location permission was denied. Previously captured coordinates remain selected; remove them if they are not for this pickup.";
    case "unsupported":
      return "This browser does not support location. Previously captured coordinates remain selected.";
    case "position_unavailable":
      return "The device could not determine a location. Previously captured coordinates remain selected.";
    case "timeout":
      return "Location was not returned in time. Previously captured coordinates remain selected.";
    case "invalid_position":
      return "The device returned invalid coordinates. Previously captured coordinates remain selected.";
    default:
      return "Location is unavailable. Previously captured coordinates remain selected.";
  }
}

export function DonationForm() {
  const router = useRouter();
  const { profile, refresh } = useAppData();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(
    null,
  );
  const [pickupCoordinates, setPickupCoordinates] =
    useState<TrackingPoint | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);

  async function capturePickupCoordinates() {
    setIsCapturingLocation(true);
    setLocationError(null);
    try {
      const result = await captureDonationLocation();
      if (result.point) {
        setPickupCoordinates(result.point);
      } else {
        setLocationError(locationUnavailableMessage(result.reason));
      }
    } catch (error) {
      setLocationError(
        error instanceof Error
          ? error.message
          : "Pickup coordinates could not be captured.",
      );
    } finally {
      setIsCapturingLocation(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!profile || profile.role !== "donor") {
      setSubmissionError(
        "Sign in with an authorized donor account before submitting a donation.",
      );
      return;
    }

    const form = new FormData(event.currentTarget);
    const foodNameValue = form.get("foodName");
    const foodName =
      typeof foodNameValue === "string" ? foodNameValue.trim() : "";
    const foodCategoryValue = form.get("foodCategory");
    const foodCategory = isFoodCategory(foodCategoryValue)
      ? foodCategoryValue
      : null;
    const quantityValue = form.get("quantity");
    const quantity =
      typeof quantityValue === "string" && quantityValue.trim()
        ? Number(quantityValue)
        : Number.NaN;
    const preparedTimeValue = form.get("preparedTime");
    const preparedTime = new Date(
      typeof preparedTimeValue === "string" ? preparedTimeValue : "",
    );
    const pickupDeadlineValue = form.get("pickupDeadline");
    const pickupDeadline = new Date(
      typeof pickupDeadlineValue === "string" ? pickupDeadlineValue : "",
    );
    const locationValue = form.get("location");
    const location =
      typeof locationValue === "string" ? locationValue.trim() : "";

    if (
      !foodName ||
      !foodCategory ||
      !location ||
      !Number.isFinite(quantity) ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > 10000 ||
      Number.isNaN(preparedTime.getTime()) ||
      Number.isNaN(pickupDeadline.getTime())
    ) {
      setSubmissionError("Please check the donation details and try again.");
      return;
    }

    if (pickupDeadline <= preparedTime) {
      setSubmissionError(
        "Pickup deadline must be later than the preparation time.",
      );
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);
    setSubmissionSuccess(null);

    try {
      await createDonation({
        foodName,
        foodCategory,
        quantity,
        preparedTime: preparedTime.toISOString(),
        pickupDeadline: pickupDeadline.toISOString(),
        location,
        latitude: pickupCoordinates?.latitude ?? null,
        longitude: pickupCoordinates?.longitude ?? null,
      });
      setSubmissionSuccess(
        "Your donation was saved to Firestore and is awaiting an inspector’s review.",
      );
      try {
        await refresh();
      } catch (refreshError) {
        setSubmissionSuccess(
          `Your donation was saved, but the dashboard could not refresh: ${getFirebaseErrorMessage(refreshError, "refresh dashboard records")}`,
        );
      }
      window.setTimeout(() => router.push("/dashboard/donor"), 1200);
    } catch (error) {
      setSubmissionError(getFirebaseErrorMessage(error, "save this donation"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="donation-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>
          Food name
          <input
            name="foodName"
            placeholder="e.g. Vegetable pulao"
            required
            maxLength={80}
          />
        </label>

        <label>
          Food category
          <select name="foodCategory" defaultValue="Prepared meal" required>
            {FOOD_CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>

        <label>
          Quantity (portions / units)
          <input
            name="quantity"
            type="number"
            min="1"
            max="10000"
            required
          />
        </label>

        <label>
          Prepared at
          <input name="preparedTime" type="datetime-local" required />
        </label>

        <label>
          Pickup deadline
          <input name="pickupDeadline" type="datetime-local" required />
        </label>

        <label className="form-span">
          Pickup location
          <input
            name="location"
            placeholder="Building, campus area, or nearby locality"
            required
            maxLength={160}
          />
        </label>

        <div className="form-span pickup-coordinate-field">
          <div>
            <strong>Pickup coordinates (optional)</strong>
            <p>
              Capture these only while at the pickup point. They help NGOs
              calculate distance; pickup can still be submitted without GPS.
            </p>
          </div>
          {pickupCoordinates ? (
            <p className="pickup-coordinate-value">
              {pickupCoordinates.latitude.toFixed(5)},{" "}
              {pickupCoordinates.longitude.toFixed(5)}
            </p>
          ) : (
            <p className="form-note">No pickup coordinates recorded.</p>
          )}
          <div className="button-row">
            <button
              className="button button-secondary"
              type="button"
              onClick={() => void capturePickupCoordinates()}
              disabled={
                isSubmitting || isCapturingLocation || !!submissionSuccess
              }
            >
              {isCapturingLocation
                ? "Getting location…"
                : "Capture pickup coordinates"}
            </button>
            {pickupCoordinates && (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setPickupCoordinates(null)}
                disabled={isSubmitting || !!submissionSuccess}
              >
                Remove coordinates
              </button>
            )}
          </div>
          {locationError && (
            <p className="form-error" role="alert">{locationError}</p>
          )}
        </div>
      </div>

      <div className="form-safety-note">
        <span aria-hidden="true">ⓘ</span>
        Every food donation is reviewed by an authorized human inspector before
        appearing to NGO partners.
      </div>

      {submissionError && (
        <p className="form-error" role="alert">
          {submissionError}
        </p>
      )}
      {submissionSuccess && (
        <p className="form-success" role="status">
          {submissionSuccess}
        </p>
      )}
      {!profile && (
        <p className="form-note">
          You must <Link href="/login">sign in</Link> with an authorized donor
          account to submit a donation.
        </p>
      )}

      <div className="form-footer">
        <button
          className="button button-secondary"
          type="button"
          onClick={() => router.back()}
          disabled={isSubmitting || !!submissionSuccess}
        >
          Cancel
        </button>

        <button
          className="button button-primary"
          type="submit"
          disabled={isSubmitting || !!submissionSuccess}
        >
          {isSubmitting
            ? "Submitting..."
            : "Submit for inspection"}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  );
}