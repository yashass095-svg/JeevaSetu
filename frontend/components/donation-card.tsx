import { StatusBadge } from "@/components/status-badge";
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
}: {
  donation: FoodDonation;
  children?: React.ReactNode;
}) {
  return (
    <article className="donation-card">
      <div className="donation-card-main">
        <span className="food-icon" aria-hidden="true">
          {donation.foodCategory === "Produce" ? "✳" : "♨"}
        </span>
        <div className="donation-info">
          <div className="donation-title-row">
            <h3>{donation.foodName}</h3>
            <StatusBadge status={donation.status} />
          </div>
          <p>
            {donation.foodCategory} <span>·</span> {donation.quantity} portions
          </p>
          <p className="donation-location">
            <span aria-hidden="true">⌖</span> {donation.location}
          </p>
          <p className="donation-deadline">
            Pickup by {dateFormatter.format(new Date(donation.pickupDeadline))}
          </p>
        </div>
      </div>
      {children && <div className="donation-actions">{children}</div>}
    </article>
  );
}
