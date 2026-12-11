"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ImpactOverview } from "@/components/impact-overview";
import { useAppData } from "@/components/app-provider";

export default function AdminImpactPage() {
  const { donations, recoveryRequests, error } = useAppData();

  return (
    <AppShell role="admin">
      <header className="page-heading">
        <div>
          <Link className="back-link" href="/dashboard/admin">
            ← Administrator overview
          </Link>
          <span className="eyebrow">
            <span className="eyebrow-line" /> PILOT MEASUREMENT
          </span>
          <h1>Impact dashboard</h1>
          <p>Current totals derived from live JeevaSetu records.</p>
        </div>
      </header>
      {error && <p className="form-error" role="alert">{error}</p>}
      <ImpactOverview
        donations={donations}
        recoveryRequests={recoveryRequests}
      />
      <p className="impact-footnote">
        Metrics describe recorded workflow activity; they do not independently
        verify food safety, meals consumed, or environmental outcomes.
      </p>
    </AppShell>
  );
}
