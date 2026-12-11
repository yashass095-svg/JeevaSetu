import type { FoodDonation, RecoveryRequest } from "@/types";

type TimelineEntry = {
  label: string;
  timestamp?: string;
  complete: boolean;
};

function formatTimestamp(timestamp?: string) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function DonationTimeline({
  donation,
  recoveryRequest,
}: {
  donation: FoodDonation;
  recoveryRequest?: RecoveryRequest;
}) {
  const isRecovery = ["recovery_referred", "recovered"].includes(
    donation.status,
  );
  const isPastInspection = donation.status !== "pending_inspection";
  const entries: TimelineEntry[] = isRecovery
    ? [
        { label: "Donor lists", timestamp: donation.createdAt, complete: true },
        { label: "Pending inspection", complete: true },
        { label: "Unsuitable", complete: true },
        { label: "Recovery referred", complete: true },
        {
          label: "Recovered",
          timestamp: recoveryRequest?.recoveredAt,
          complete: donation.status === "recovered",
        },
      ]
    : [
        { label: "Donor lists", timestamp: donation.createdAt, complete: true },
        { label: "Pending inspection", complete: isPastInspection },
        { label: "Suitable", complete: isPastInspection },
        {
          label: "Available for NGO",
          complete: [
            "available_for_ngo",
            "accepted",
            "picked_up",
            "distributed",
          ].includes(donation.status),
        },
        {
          label: "Accepted",
          timestamp: donation.acceptedAt,
          complete: ["accepted", "picked_up", "distributed"].includes(
            donation.status,
          ),
        },
        {
          label: "Picked up",
          timestamp: donation.pickedUpAt,
          complete: ["picked_up", "distributed"].includes(donation.status),
        },
        {
          label: "Distributed",
          timestamp: donation.distributedAt,
          complete: donation.status === "distributed",
        },
      ];

  return (
    <ol className="donation-timeline" aria-label="Donation status timeline">
      {entries.map((entry) => (
        <li
          className={`timeline-entry${entry.complete ? " timeline-entry-complete" : ""}`}
          key={entry.label}
        >
          <span className="timeline-marker" aria-hidden="true" />
          <span className="timeline-entry-copy">
            <strong>{entry.label}</strong>
            {formatTimestamp(entry.timestamp) && (
              <time dateTime={entry.timestamp}>
                {formatTimestamp(entry.timestamp)}
              </time>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
