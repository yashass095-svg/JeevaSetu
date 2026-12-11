import type { FoodDonation, RecoveryRequest } from "@/types";

function sumQuantity(donations: FoodDonation[]) {
  return donations.reduce((total, donation) => total + donation.quantity, 0);
}

function averageAcceptanceHours(donations: FoodDonation[]) {
  const durations = donations.flatMap((donation) => {
    if (!donation.acceptedAt) return [];
    const created = Date.parse(donation.createdAt);
    const accepted = Date.parse(donation.acceptedAt);
    return Number.isFinite(created) &&
      Number.isFinite(accepted) &&
      accepted >= created
      ? [(accepted - created) / (60 * 60 * 1000)]
      : [];
  });
  if (durations.length === 0) return null;
  return durations.reduce((total, hours) => total + hours, 0) / durations.length;
}

export function ImpactOverview({
  donations,
  recoveryRequests,
}: {
  donations: FoodDonation[];
  recoveryRequests: RecoveryRequest[];
}) {
  const distributed = donations.filter((item) => item.status === "distributed");
  const accepted = donations.filter((item) =>
    ["accepted", "picked_up", "distributed"].includes(item.status),
  );
  const rejected = donations.filter((item) =>
    ["recovery_referred", "recovered"].includes(item.status),
  );
  const completedPickups = donations.filter((item) =>
    ["picked_up", "distributed"].includes(item.status),
  );
  const averageHours = averageAcceptanceHours(donations);
  const chartRows = [
    { label: "Listed", value: donations.length },
    { label: "Accepted", value: accepted.length },
    { label: "Distributed", value: distributed.length },
    { label: "Recovery", value: rejected.length },
  ];
  const maxValue = Math.max(1, ...chartRows.map((row) => row.value));

  return (
    <section className="impact-overview" aria-labelledby="impact-title">
      <div className="section-heading">
        <div>
          <h2 id="impact-title">Pilot impact</h2>
          <p>Calculated from current Firestore records; not sample data.</p>
        </div>
      </div>
      <div className="impact-grid">
        <article className="impact-card">
          <span>Quantity listed</span>
          <strong>{sumQuantity(donations)}</strong>
          <small>Portions / units across listings</small>
        </article>
        <article className="impact-card">
          <span>Quantity accepted</span>
          <strong>{sumQuantity(accepted)}</strong>
          <small>Human-reviewed edible pathway</small>
        </article>
        <article className="impact-card">
          <span>Completed pickups</span>
          <strong>{completedPickups.length}</strong>
          <small>Picked up or distributed</small>
        </article>
        <article className="impact-card">
          <span>Average time to acceptance</span>
          <strong>{averageHours === null ? "—" : `${averageHours.toFixed(1)}h`}</strong>
          <small>
            {averageHours === null
              ? "No complete timestamps available"
              : "Based on recorded listing and acceptance times"}
          </small>
        </article>
        <article className="impact-card">
          <span>Rejected listings</span>
          <strong>{rejected.length}</strong>
          <small>Referred away from human consumption</small>
        </article>
        <article className="impact-card">
          <span>Quantity referred to recovery</span>
          <strong>{sumQuantity(rejected)}</strong>
          <small>{recoveryRequests.length} recovery referrals recorded</small>
        </article>
      </div>
      <div className="impact-chart-card">
        <div>
          <h3>Listing pathway</h3>
          <p>Counts by current status group</p>
        </div>
        <div className="impact-bars" role="img" aria-label="Current listing counts by pathway">
          {chartRows.map((row) => (
            <div className="impact-bar-row" key={row.label}>
              <span>{row.label}</span>
              <div className="impact-bar-track">
                <span style={{ width: `${(row.value / maxValue) * 100}%` }} />
              </div>
              <strong>{row.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
