"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DonationCard } from "@/components/donation-card";
import { NgoDonationDetails } from "@/components/ngo-donation-details";
import {
  NgoPreferencesPanel,
  useNgoPreferences,
} from "@/components/ngo-preferences";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { useAppData } from "@/components/app-provider";
import {
  acceptDonation,
  confirmDonationPickup,
  captureDonationLocation,
  declineDonationForNgo,
  updateInspectionStatus,
  updateRecoveryRequest,
} from "@/lib/firestore-service";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { NgoDonationTrackingControls } from "@/components/donation-tracking";
import type {
  LocationUnavailableReason,
  NgoPreferences,
  RecoveryMethod,
  UserRole,
} from "@/types";

const roleCopy: Record<UserRole, { title: string; subtitle: string }> = {
  donor: {
    title: "Good food deserves a second table.",
    subtitle: "Share surplus from your kitchen and follow every hand-off.",
  },
  inspector: {
    title: "A careful check makes a safer bridge.",
    subtitle: "Record a human inspection before food is offered to NGO partners.",
  },
  ngo: {
    title: "Bring good food closer to people.",
    subtitle: "Find suitable campus donations and coordinate the next pickup.",
  },
  recovery: {
    title: "Nothing organic needs to go to waste.",
    subtitle: "Turn recovery referrals into compost, processing, or farm inputs.",
  },
  admin: {
    title: "A clearer view of shared impact.",
    subtitle: "Monitor pilot activity across donations, partners, and recovery.",
  },
};

function SectionHeading({
  title,
  note,
  action,
}: {
  title: string;
  note?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

type RunAction = (action: () => Promise<void>) => void;

function pickupLocationMessage(reason: LocationUnavailableReason | "tracking_start_failed" | null) {
  switch (reason) {
    case "unsupported":
      return "This browser does not support GPS.";
    case "permission_denied":
      return "GPS permission was denied.";
    case "position_unavailable":
      return "The device could not determine a GPS position.";
    case "timeout":
      return "GPS did not return a position in time.";
    case "invalid_position":
      return "The device returned an invalid GPS position.";
    case "tracking_start_failed":
      return "Live location could not be saved.";
    case "unknown":
      return "GPS is currently unavailable.";
    default:
      return "No GPS location was available.";
  }
}

function InspectionQueue({
  onAction,
  disabled,
}: {
  onAction: RunAction;
  disabled: boolean;
}) {
  const { donations } = useAppData();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [methods, setMethods] = useState<Record<string, RecoveryMethod>>({});
  const pending = donations.filter(
    (donation) => donation.status === "pending_inspection",
  );

  return (
    <div className="stack-list">
      {pending.length === 0 ? (
        <EmptyState>All caught up — there are no pending inspections.</EmptyState>
      ) : (
        pending.map((donation) => (
          <DonationCard donation={donation} key={donation.id}>
            <textarea
              className="inspection-notes"
              placeholder="Inspection notes (required)"
              aria-label={`Inspection notes for ${donation.foodName}`}
              value={notes[donation.id] ?? ""}
              onChange={(event) =>
                setNotes({ ...notes, [donation.id]: event.target.value })
              }
              maxLength={500}
            />
            <label className="method-picker">
              Recovery method if unsuitable
              <select
                value={methods[donation.id] ?? "composting"}
                onChange={(event) =>
                  setMethods({
                    ...methods,
                    [donation.id]: event.target.value as RecoveryMethod,
                  })
                }
              >
                <option value="composting">Composting</option>
                <option value="biodegradable_processing">
                  Biodegradable processing
                </option>
                <option value="farming">Farming partner</option>
              </select>
            </label>
            <div className="button-row">
              <button
                className="button button-danger"
                disabled={disabled || !notes[donation.id]?.trim()}
                onClick={() =>
                  onAction(() =>
                    updateInspectionStatus(
                      donation.id,
                      "unsuitable",
                      notes[donation.id].trim(),
                      methods[donation.id] ?? "composting",
                    ),
                  )
                }
              >
                Unsuitable
              </button>
              <button
                className="button button-primary"
                disabled={disabled || !notes[donation.id]?.trim()}
                onClick={() =>
                  onAction(() =>
                    updateInspectionStatus(
                      donation.id,
                      "suitable",
                      notes[donation.id].trim(),
                      methods[donation.id] ?? "composting",
                    ),
                  )
                }
              >
                Suitable
              </button>
            </div>
          </DonationCard>
        ))
      )}
    </div>
  );
}

function NgoQueue({
  onAction,
  disabled,
  preferences,
}: {
  onAction: RunAction;
  disabled: boolean;
  preferences: NgoPreferences;
}) {
  const { donations, ngoDeclinedDonationIds } = useAppData();
  const [pickupMessages, setPickupMessages] = useState<Record<string, string>>({});
  const available = donations.filter((item) =>
    ["available_for_ngo", "accepted", "picked_up"].includes(item.status) &&
    !ngoDeclinedDonationIds.includes(item.id),
  );
  const rankedAvailable = [...available].sort(
    (first, second) =>
      new Date(first.pickupDeadline).getTime() -
      new Date(second.pickupDeadline).getTime(),
  );

  return (
    <div className="stack-list">
      {rankedAvailable.length === 0 ? (
        <EmptyState>No suitable donations are available right now.</EmptyState>
      ) : (
        rankedAvailable.map((donation) => (
          <DonationCard
            donation={donation}
            key={donation.id}
            details={
              <NgoDonationDetails
                donation={donation}
                preferences={preferences}
              />
            }
          >
            {donation.status === "available_for_ngo" && (
              <>
                <div className="button-row">
                  <button
                    className="button button-secondary"
                    disabled={disabled}
                    onClick={() =>
                      onAction(() => declineDonationForNgo(donation.id))
                    }
                  >
                    Decline
                  </button>
                  <button
                    className="button button-primary"
                    disabled={disabled}
                    onClick={() => onAction(() => acceptDonation(donation.id))}
                  >
                    Accept
                  </button>
                </div>
              </>
            )}
            {donation.status === "accepted" && (
              <button
                className="button button-primary"
                disabled={disabled}
                onClick={() => onAction(async () => {
                  const location = await captureDonationLocation();
                  const result = await confirmDonationPickup(donation.id, location);
                  setPickupMessages({
                    ...pickupMessages,
                    [donation.id]: result.confirmedStatus === "distributed"
                      ? "Pickup and distribution were already confirmed."
                      : result.trackingStarted
                        ? "Pickup confirmed. Live location sharing has started."
                        : `Pickup confirmed. ${pickupLocationMessage(result.trackingUnavailableReason)} Distribution can continue without GPS.`,
                  });
                })}
              >
                Confirm pickup
              </button>
            )}
            {donation.status === "picked_up" && (
              <>
                {pickupMessages[donation.id] && (
                  <p className="tracking-status" role="status">
                    {pickupMessages[donation.id]}
                  </p>
                )}
                <NgoDonationTrackingControls
                  donation={donation}
                  onAction={onAction}
                  disabled={disabled}
                />
              </>
            )}
          </DonationCard>
        ))
      )}
    </div>
  );
}

function NgoDashboardContents({
  available,
  accepted,
  pickedUp,
  distributed,
  onAction,
  disabled,
}: {
  available: number;
  accepted: number;
  pickedUp: number;
  distributed: number;
  onAction: RunAction;
  disabled: boolean;
}) {
  const { preferences, isLoaded, storageError, savePreferences } =
    useNgoPreferences();

  return (
    <>
      <section className="stat-grid" aria-label="NGO summary">
        <StatCard label="Available donations" value={available} detail="Human-reviewed for NGO partners" icon="↗" />
        <StatCard label="Accepted donations" value={accepted} detail="Ready for collection" icon="♡" tone="blue" />
        <StatCard label="Pickup pending" value={accepted + pickedUp} detail="Accepted or in hand-off" icon="◷" tone="amber" />
        <StatCard label="Distribution completed" value={distributed} detail="Confirmed by partner" icon="✓" />
      </section>
      <NgoPreferencesPanel
        preferences={preferences}
        isLoaded={isLoaded}
        storageError={storageError}
        savePreferences={savePreferences}
      />
      <SectionHeading title="Suitable donations" note="Review the available information, then accept or decline manually." />
      <NgoQueue
        onAction={onAction}
        disabled={disabled}
        preferences={preferences}
      />
    </>
  );
}

function RecoveryQueue({
  onAction,
  disabled,
}: {
  onAction: RunAction;
  disabled: boolean;
}) {
  const { donations, recoveryRequests } = useAppData();
  return (
    <div className="stack-list">
      {recoveryRequests.length === 0 ? (
        <EmptyState>No organic recovery referrals yet.</EmptyState>
      ) : (
        recoveryRequests.map((request) => {
          const donation = donations.find(
            (item) => item.id === request.donationId,
          );
          if (!donation) return null;
          return (
            <article className="recovery-card" key={request.id}>
              <div>
                <div className="donation-title-row">
                  <h3>{donation.foodName}</h3>
                  <StatusBadge status={request.status} />
                </div>
                <p>
                  {donation.quantity} units <span>·</span> {donation.location}
                </p>
                <span className="recovery-method">
                  {request.recoveryMethod.replaceAll("_", " ")}
                </span>
              </div>
              <div className="button-row">
                {request.status === "pending" && (
                  <button
                    className="button button-primary"
                    disabled={disabled}
                    onClick={() =>
                      onAction(() => updateRecoveryRequest(request, "accepted"))
                    }
                  >
                    Accept request
                  </button>
                )}
                {request.status === "accepted" && (
                  <button
                    className="button button-primary"
                    disabled={disabled}
                    onClick={() =>
                      onAction(() => updateRecoveryRequest(request, "recovered"))
                    }
                  >
                    Mark recovered
                  </button>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

export function RoleDashboard({ role }: { role: UserRole }) {
  const {
    donations,
    recoveryRequests,
    userCount,
    error: dataError,
    refresh,
  } = useAppData();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isActionPending, setIsActionPending] = useState(false);
  async function runAction(action: () => Promise<void>) {
    setIsActionPending(true);
    setActionError(null);
    try {
      await action();
      await refresh();
    } catch (error) {
      setActionError(getFirebaseErrorMessage(error, "update this record"));
    } finally {
      setIsActionPending(false);
    }
  }
  const copy = roleCopy[role];
  const pending = donations.filter((d) => d.status === "pending_inspection");
  const available = donations.filter((d) => d.status === "available_for_ngo");
  const accepted = donations.filter((d) => d.status === "accepted");
  const pickedUp = donations.filter((d) => d.status === "picked_up");
  const distributed = donations.filter((d) => d.status === "distributed");
  const referred = donations.filter((d) => d.status === "recovery_referred");
  const completedRecovery = recoveryRequests.filter(
    (item) => item.status === "recovered",
  );

  return (
    <AppShell role={role}>
      <section className="welcome-panel">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> ATME COLLEGE PILOT
          </span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
        {role === "donor" && (
          <Link className="button button-light" href="/dashboard/donor/add">
            <span aria-hidden="true">＋</span> Add food donation
          </Link>
        )}
        {role === "inspector" && (
          <div className="human-check-note">
            <span aria-hidden="true">✓</span> Human review only
          </div>
        )}
        {role === "ngo" && (
          <span className="welcome-decoration" aria-hidden="true">
            ↗
          </span>
        )}
      </section>

      {(dataError || actionError) && (
        <p className="form-error" role="alert">
          {actionError ?? dataError}
        </p>
      )}

      {role === "donor" && (
        <>
          <section className="stat-grid" aria-label="Donation summary">
            <StatCard label="Total donations" value={donations.length} detail="Across this pilot" icon="↗" />
            <StatCard label="Pending inspection" value={pending.length} detail="Awaiting human review" icon="◷" tone="amber" />
            <StatCard label="Accepted donations" value={accepted.length + pickedUp.length + distributed.length} detail="On the way to people" icon="♡" tone="blue" />
          </section>
          <SectionHeading
            title="Recent donations"
            note="Follow each donation from hand-off to its next step."
            action={<Link className="text-link" href="/dashboard/donor/add">View add form <span>→</span></Link>}
          />
          <div className="stack-list">
            {donations.slice(0, 4).map((donation) => (
              <DonationCard donation={donation} key={donation.id} showTracking />
            ))}
          </div>
        </>
      )}

      {role === "inspector" && (
        <>
          <section className="stat-grid" aria-label="Inspection summary">
            <StatCard label="Pending inspections" value={pending.length} detail="Needs an authorized review" icon="◷" tone="amber" />
            <StatCard label="Suitable food" value={available.length + accepted.length + pickedUp.length + distributed.length} detail="Released by human inspection" icon="✓" />
            <StatCard label="Unsuitable food" value={referred.length + completedRecovery.length} detail="Referred away from edible food" icon="↗" tone="rose" />
          </section>
          <SectionHeading title="Pending donation listings" note="Record your own suitability decision and inspection notes." />
          <div className="safety-banner">
            <strong>Inspector-controlled decision</strong>
            <span>JeevaSetu does not use AI to determine food safety.</span>
          </div>
          <InspectionQueue
            onAction={runAction}
            disabled={isActionPending}
          />
        </>
      )}

      {role === "ngo" && (
        <NgoDashboardContents
          available={available.length}
          accepted={accepted.length}
          pickedUp={pickedUp.length}
          distributed={distributed.length}
          onAction={runAction}
          disabled={isActionPending}
        />
      )}

      {role === "recovery" && (
        <>
          <section className="stat-grid" aria-label="Recovery summary">
            <StatCard label="Recovery requests" value={recoveryRequests.length} detail="Organic recovery referrals" icon="↗" />
            <StatCard label="Pending requests" value={recoveryRequests.filter((item) => item.status === "pending").length} detail="Waiting for a partner" icon="◷" tone="amber" />
            <StatCard label="Completed recovery" value={completedRecovery.length} detail="Marked recovered" icon="✓" />
          </section>
          <SectionHeading title="Recovery referrals" note="Only food rejected from the edible-food workflow appears here." />
          <RecoveryQueue onAction={runAction} disabled={isActionPending} />
        </>
      )}

      {role === "admin" && (
        <>
          <section className="stat-grid" aria-label="Pilot summary">
            <StatCard label="Total users" value={userCount ?? 0} detail="Registered role profiles" icon="♧" />
            <StatCard label="Food donations" value={donations.length} detail="All Firestore statuses" icon="↗" />
            <StatCard label="Food distributed" value={distributed.length} detail="Confirmed hand-offs" icon="✓" />
            <StatCard label="Recovery referrals" value={recoveryRequests.length} detail="Organic waste pathway" icon="⌁" tone="amber" />
          </section>
          <SectionHeading
            title="All pilot donations"
            note="Live records from Cloud Firestore."
            action={
              <Link className="text-link" href="/dashboard/admin/impact">
                View impact <span aria-hidden="true">→</span>
              </Link>
            }
          />
          <div className="stack-list">
            {donations.map((donation) => (
              <DonationCard donation={donation} key={donation.id} showTracking />
            ))}
            {donations.length === 0 && <EmptyState>No donations have been listed yet.</EmptyState>}
          </div>
        </>
      )}

      <footer className="dashboard-footer">
        <span>JeevaSetu · ATME campus pilot</span>
        <span>Records are stored in Cloud Firestore</span>
      </footer>
    </AppShell>
  );
}
