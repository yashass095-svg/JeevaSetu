"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DonationCard } from "@/components/donation-card";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { useDemoData } from "@/components/app-provider";
import {
  declineDonationForNgo,
  recordInspection,
  setDonationStatus,
  updateRecoveryRequest,
} from "@/lib/demo-store";
import type { RecoveryMethod, UserRole } from "@/types";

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

function InspectionQueue() {
  const { donations } = useDemoData();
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
                disabled={!notes[donation.id]?.trim()}
                onClick={() =>
                  recordInspection(
                    donation.id,
                    "unsuitable",
                    notes[donation.id].trim(),
                    methods[donation.id] ?? "composting",
                  )
                }
              >
                Unsuitable
              </button>
              <button
                className="button button-primary"
                disabled={!notes[donation.id]?.trim()}
                onClick={() =>
                  recordInspection(
                    donation.id,
                    "suitable",
                    notes[donation.id].trim(),
                    methods[donation.id] ?? "composting",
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

function NgoQueue() {
  const { donations, ngoDeclinedDonationIds } = useDemoData();
  const available = donations.filter((item) =>
    ["available_for_ngo", "accepted", "picked_up"].includes(item.status) &&
    !ngoDeclinedDonationIds.includes(item.id),
  );

  return (
    <div className="stack-list">
      {available.length === 0 ? (
        <EmptyState>No suitable donations are available right now.</EmptyState>
      ) : (
        available.map((donation) => (
          <DonationCard donation={donation} key={donation.id}>
            {donation.status === "available_for_ngo" && (
              <>
                <span className="recommendation-note">Nearby campus pilot match</span>
                <div className="button-row">
                  <button
                    className="button button-secondary"
                    onClick={() => declineDonationForNgo(donation.id)}
                  >
                    Decline
                  </button>
                  <button
                    className="button button-primary"
                    onClick={() => setDonationStatus(donation.id, "accepted")}
                  >
                    Accept
                  </button>
                </div>
              </>
            )}
            {donation.status === "accepted" && (
              <button
                className="button button-primary"
                onClick={() => setDonationStatus(donation.id, "picked_up")}
              >
                Confirm pickup
              </button>
            )}
            {donation.status === "picked_up" && (
              <button
                className="button button-primary"
                onClick={() => setDonationStatus(donation.id, "distributed")}
              >
                Confirm distribution
              </button>
            )}
          </DonationCard>
        ))
      )}
    </div>
  );
}

function RecoveryQueue() {
  const { donations, recoveryRequests } = useDemoData();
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
                    onClick={() =>
                      updateRecoveryRequest(request.id, "accepted")
                    }
                  >
                    Accept request
                  </button>
                )}
                {request.status === "accepted" && (
                  <button
                    className="button button-primary"
                    onClick={() =>
                      updateRecoveryRequest(request.id, "recovered")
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
  const { donations, recoveryRequests } = useDemoData();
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
              <DonationCard donation={donation} key={donation.id} />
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
          <InspectionQueue />
        </>
      )}

      {role === "ngo" && (
        <>
          <section className="stat-grid" aria-label="NGO summary">
            <StatCard label="Available donations" value={available.length} detail="Human-reviewed for NGO partners" icon="↗" />
            <StatCard label="Accepted donations" value={accepted.length} detail="Ready for collection" icon="♡" tone="blue" />
            <StatCard label="Pickup pending" value={accepted.length + pickedUp.length} detail="Accepted or in hand-off" icon="◷" tone="amber" />
            <StatCard label="Distribution completed" value={distributed.length} detail="Confirmed by partner" icon="✓" />
          </section>
          <SectionHeading title="Suitable donations" note="Accept, collect, then confirm distribution." />
          <NgoQueue />
        </>
      )}

      {role === "recovery" && (
        <>
          <section className="stat-grid" aria-label="Recovery summary">
            <StatCard label="Recovery requests" value={recoveryRequests.length} detail="Organic recovery referrals" icon="↗" />
            <StatCard label="Pending requests" value={recoveryRequests.filter((item) => item.status === "pending").length} detail="Waiting for a partner" icon="◷" tone="amber" />
            <StatCard label="Completed recovery" value={completedRecovery.length} detail="Marked recovered" icon="✓" />
          </section>
          <SectionHeading title="Recovery referrals" note="Only food rejected from the edible-food workflow appears here." />
          <RecoveryQueue />
        </>
      )}

      {role === "admin" && (
        <>
          <section className="stat-grid" aria-label="Pilot summary">
            <StatCard label="Total users" value="5" detail="Sample pilot roles" icon="♧" />
            <StatCard label="Food donations" value={donations.length} detail="All demo statuses" icon="↗" />
            <StatCard label="Food distributed" value={distributed.length} detail="Confirmed hand-offs" icon="✓" />
            <StatCard label="Recovery referrals" value={recoveryRequests.length} detail="Organic waste pathway" icon="⌁" tone="amber" />
          </section>
          <SectionHeading title="All pilot donations" note="A sample overview of the ATME campus pilot." />
          <div className="stack-list">
            {donations.map((donation) => (
              <DonationCard donation={donation} key={donation.id} />
            ))}
            {donations.length === 0 && <EmptyState>No donations have been listed yet.</EmptyState>}
          </div>
        </>
      )}

      <footer className="dashboard-footer">
        <span>JeevaSetu · ATME campus pilot</span>
        <span>Demo data is saved in this browser</span>
      </footer>
    </AppShell>
  );
}
