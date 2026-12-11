import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { DonationTrackingPanel } from "@/components/donation-tracking";
import { UrgencyBadge } from "@/components/urgency-badge";
import { formatDonationQuantity } from "@/lib/ngo-matching";
import type { FoodDonation } from "@/types";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function DonationCard({
  donation,
  children,
  details,
  showTracking = false,
}: {
  donation: FoodDonation;
  children?: React.ReactNode;
  details?: React.ReactNode;
  showTracking?: boolean;
}) {
  return (
    <article className={`donation-card${details ? " donation-card-expanded" : ""}`}>
      <div className="donation-card-main">
        <span className="food-icon" aria-hidden="true">
          {donation.foodCategory === "Produce" ? "✳" : "♨"}
        </span>
        <div className="donation-info">
          <div className="donation-title-row">
            <h3>
              <Link className="donation-detail-link" href={`/dashboard/donation/${donation.id}`}>
                {donation.foodName}
              </Link>
            </h3>
            <StatusBadge status={donation.status} />
            <UrgencyBadge deadline={donation.pickupDeadline} />
          </div>
          <p>
            {donation.foodCategory} <span>·</span>{" "}
            {formatDonationQuantity(donation)}
          </p>
          <p className="donation-location">
            <span aria-hidden="true">⌖</span> {donation.location}
          </p>
          <p className="donation-deadline">
            Pickup by {dateFormatter.format(new Date(donation.pickupDeadline))}
          </p>
          <p className="urgency-note">Experimental, rule-based baseline</p>
        </div>
      </div>
      {details && (
        <div className="donation-card-details">{details}</div>
      )}
      {(children || showTracking) && (
        <div className="donation-actions">
          {showTracking && <DonationTrackingPanel donation={donation} />}
          {children}
        </div>
      )}
    </article>
  );
}
