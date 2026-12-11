"use client";

import Link from "next/link";
import { use } from "react";
import { AppShell } from "@/components/app-shell";
import { DonationTimeline } from "@/components/donation-timeline";
import { DonationTrackingPanel } from "@/components/donation-tracking";
import { NgoDonationDetails } from "@/components/ngo-donation-details";
import { useNgoPreferences } from "@/components/ngo-preferences";
import { StatusBadge } from "@/components/status-badge";
import { useAppData } from "@/components/app-provider";
import { formatDonationQuantity } from "@/lib/ngo-matching";
import type { FoodDonation } from "@/types";

function NgoDonationSummary({ donation }: { donation: FoodDonation }) {
  const { preferences, isLoaded } = useNgoPreferences();
  if (!isLoaded) {
    return <p className="form-note" role="status">Loading matching settings…</p>;
  }
  return (
    <NgoDonationDetails
      donation={donation}
      preferences={preferences}
    />
  );
}

export default function DonationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { donations, recoveryRequests, profile, status } = useAppData();

  if (!profile || status === "loading") {
    return <main className="dashboard-loading" role="status">Loading listing…</main>;
  }

  const donation = donations.find((item) => item.id === id);
  if (!donation) {
    return (
      <AppShell role={profile.role}>
        <div className="empty-state" role="status">
          This listing is unavailable to your account or no longer exists.
          <p><Link className="text-link" href={`/dashboard/${profile.role}`}>Return to your dashboard</Link></p>
        </div>
      </AppShell>
    );
  }

  const recoveryRequest = recoveryRequests.find(
    (request) => request.donationId === donation.id,
  );

  return (
    <AppShell role={profile.role}>
      <header className="page-heading">
        <div>
          <Link className="back-link" href={`/dashboard/${profile.role}`}>
            ← Back to {profile.role} dashboard
          </Link>
          <span className="eyebrow">
            <span className="eyebrow-line" /> LISTING DETAILS
          </span>
          <div className="detail-title">
            <h1>{donation.foodName}</h1>
            <StatusBadge status={donation.status} />
          </div>
          <p>{donation.foodCategory} · {formatDonationQuantity(donation)}</p>
        </div>
      </header>

      <div className="detail-layout">
        <section className="form-panel detail-facts" aria-labelledby="listing-facts">
          <h2 id="listing-facts">Listing information</h2>
          {profile.role === "ngo" ? (
            <NgoDonationSummary donation={donation} />
          ) : (
            <dl>
              <div><dt>Pickup location</dt><dd>{donation.location}</dd></div>
              <div><dt>Prepared at</dt><dd>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(donation.preparedTime))}</dd></div>
              <div><dt>Pickup deadline</dt><dd>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(donation.pickupDeadline))}</dd></div>
            </dl>
          )}
          <DonationTrackingPanel donation={donation} />
        </section>

        <section className="form-panel" aria-labelledby="timeline-title">
          <div className="section-heading">
            <div>
              <h2 id="timeline-title">Journey timeline</h2>
              <p>Only recorded milestones show timestamps.</p>
            </div>
          </div>
          <DonationTimeline
            donation={donation}
            recoveryRequest={recoveryRequest}
          />
        </section>
      </div>
    </AppShell>
  );
}
