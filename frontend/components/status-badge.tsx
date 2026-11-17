import type { DonationStatus, RecoveryStatus } from "@/types";

const statusLabels: Record<DonationStatus | RecoveryStatus, string> = {
  pending_inspection: "Pending inspection",
  suitable: "Suitable",
  unsuitable: "Unsuitable",
  available_for_ngo: "Available for NGO",
  accepted: "Accepted",
  picked_up: "Picked up",
  distributed: "Distributed",
  recovery_referred: "Recovery referred",
  recovered: "Recovered",
  pending: "Pending",
};

export function StatusBadge({
  status,
}: {
  status: DonationStatus | RecoveryStatus;
}) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {statusLabels[status]}
    </span>
  );
}
