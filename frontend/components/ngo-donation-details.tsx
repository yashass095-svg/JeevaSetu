"use client";

import { TimeRemaining } from "@/components/urgency-badge";
import {
  calculateNgoMatchFactors,
  hasValidCoordinates,
} from "@/lib/ngo-matching";
import type { FoodDonation, NgoPreferences } from "@/types";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value: string | null | undefined) {
  if (!value) return "Not provided";
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? dateFormatter.format(date)
    : "Time unavailable";
}

function inspectionLabel(donation: FoodDonation) {
  if (
    ["available_for_ngo", "accepted", "picked_up", "distributed"].includes(
      donation.status,
    )
  ) {
    return "Suitable · approved by human inspector";
  }
  if (donation.status === "pending_inspection") return "Pending human review";
  return "Not approved for human redistribution";
}

function FactorRow({
  label,
  factor,
}: {
  label: string;
  factor: { status: "compatible" | "incompatible" | "unavailable"; value: string };
}) {
  return (
    <div className={`ngo-match-factor ngo-match-${factor.status}`}>
      <dt>{label}</dt>
      <dd>
        <span aria-hidden="true">
          {factor.status === "compatible"
            ? "✓"
            : factor.status === "incompatible"
              ? "!"
              : "—"}
        </span>
        {factor.value}
      </dd>
    </div>
  );
}

export function NgoDonationDetails({
  donation,
  preferences,
}: {
  donation: FoodDonation;
  preferences: NgoPreferences;
}) {
  const factors = calculateNgoMatchFactors(donation, preferences);
  const coordinates =
    typeof donation.latitude === "number" &&
    typeof donation.longitude === "number" &&
    hasValidCoordinates(donation.latitude, donation.longitude)
      ? `${donation.latitude.toFixed(5)}, ${donation.longitude.toFixed(5)}`
      : "Not recorded";

  return (
    <div className="ngo-donation-details">
      <dl className="ngo-donation-facts">
        <div>
          <dt>Quantity unit</dt>
          <dd>
            {donation.quantityUnit
              ? `${donation.quantity} ${donation.quantityUnit}`
              : `${donation.quantity} · unit not recorded`}
          </dd>
        </div>
        <div>
          <dt>Pickup address</dt>
          <dd>{donation.location || "Not provided"}</dd>
        </div>
        <div>
          <dt>Prepared at</dt>
          <dd>{formatDate(donation.preparedTime)}</dd>
        </div>
        <div>
          <dt>Best before</dt>
          <dd>{formatDate(donation.bestBefore)}</dd>
        </div>
        <div>
          <dt>Dietary type</dt>
          <dd>
            {donation.dietaryType === "vegetarian"
              ? "Vegetarian"
              : donation.dietaryType === "non_vegetarian"
                ? "Non-vegetarian"
                : "Not recorded"}
          </dd>
        </div>
        <div>
          <dt>Description</dt>
          <dd>{donation.description?.trim() || "Not provided"}</dd>
        </div>
        <div>
          <dt>Pickup coordinates</dt>
          <dd>{coordinates}</dd>
        </div>
        <div>
          <dt>Pickup deadline</dt>
          <dd>
            {formatDate(donation.pickupDeadline)} ·{" "}
            <TimeRemaining deadline={donation.pickupDeadline} />
          </dd>
        </div>
        <div>
          <dt>Inspection status</dt>
          <dd>{inspectionLabel(donation)}</dd>
        </div>
      </dl>

      <dl className="ngo-match-factors" aria-label="Donation compatibility">
        <FactorRow label="Distance" factor={factors.distance} />
        <FactorRow label="Capacity" factor={factors.capacity} />
        <FactorRow label="Food category" factor={factors.category} />
        <FactorRow label="Dietary acceptance" factor={factors.dietary} />
      </dl>
      <p className="ngo-match-note">
        Compatibility is informational only. Missing data is not treated as a
        mismatch, and donations remain available for your manual decision.
      </p>
    </div>
  );
}
