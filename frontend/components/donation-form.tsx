"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import {
  addDoc,
  collection,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import {
  auth,
  db,
  getFirebaseConfigurationError,
} from "@/lib/firebase";

export function DonationForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!db) {
      setSubmissionError(
        getFirebaseConfigurationError() ??
          "Firestore is unavailable. Check the Firebase configuration and restart the Next.js server.",
      );
      return;
    }

    const form = new FormData(event.currentTarget);
    const foodName = String(form.get("foodName") ?? "").trim();
    const foodCategory = String(form.get("foodCategory") ?? "");
    const quantity = Number(form.get("quantity"));
    const preparedTime = new Date(String(form.get("preparedTime") ?? ""));
    const pickupDeadline = new Date(String(form.get("pickupDeadline") ?? ""));
    const location = String(form.get("location") ?? "").trim();

    if (
      !foodName ||
      !foodCategory ||
      !location ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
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

    try {
      await addDoc(collection(db, "donations"), {
        donorId: auth?.currentUser?.uid ?? null,
        foodName,
        foodCategory,
        quantity,
        preparedTime: Timestamp.fromDate(preparedTime),
        pickupDeadline: Timestamp.fromDate(pickupDeadline),
        location,
        latitude: null,
        longitude: null,
        status: "pending_inspection",
        createdAt: serverTimestamp(),
      });

      router.push("/dashboard/donor");
    } catch (error) {
      if (error instanceof FirebaseError) {
        if (error.code === "permission-denied") {
          setSubmissionError(
            "Firestore denied this write. Check your Firestore security rules and sign-in requirements.",
          );
        } else if (
          error.code === "unavailable" ||
          error.code === "network-request-failed"
        ) {
          setSubmissionError(
            "Firestore is temporarily unavailable. Check your connection and try again.",
          );
        } else {
          setSubmissionError(
            `Could not save this donation (${error.code}). Check the Firebase project configuration and try again.`,
          );
        }
      } else {
        setSubmissionError(
          "An unexpected error prevented the donation from being saved. Please try again.",
        );
      }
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
            <option>Prepared meal</option>
            <option>Produce</option>
            <option>Bakery</option>
            <option>Packaged food</option>
            <option>Organic by-product</option>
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

      <div className="form-footer">
        <button
          className="button button-secondary"
          type="button"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancel
        </button>

        <button
          className="button button-primary"
          type="submit"
          disabled={isSubmitting}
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