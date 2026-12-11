"use client";

import { useCallback, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { LocalityMap } from "@/components/locality-map";
import { NgoDonationDetails } from "@/components/ngo-donation-details";
import { useNgoPreferences } from "@/components/ngo-preferences";
import { StatusBadge } from "@/components/status-badge";
import { useAppData } from "@/components/app-provider";
import { formatDonationQuantity } from "@/lib/ngo-matching";

export default function NgoMapPage() {
  const { donations, error } = useAppData();
  const { preferences } = useNgoPreferences();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const available = useMemo(
    () => donations
      .filter((donation) => donation.status === "available_for_ngo")
      .sort(
        (first, second) =>
          new Date(first.pickupDeadline).getTime() -
          new Date(second.pickupDeadline).getTime(),
      ),
    [donations],
  );
  const handleSelect = useCallback((id: string) => setSelectedId(id), []);

  return (
    <AppShell role="ngo">
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> LOCAL DISCOVERY
          </span>
          <h1>Nearby listings</h1>
          <p>Human-reviewed donations available in this locality.</p>
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="discovery-layout">
        <section className="map-panel" aria-label="Listing map">
          <div className="section-heading">
            <div>
              <h2>Locality map</h2>
              <p>Map pins use saved listing coordinates only.</p>
            </div>
            <span className="map-source">OpenStreetMap</span>
          </div>
          <LocalityMap
            donations={available}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </section>

        <section className="match-list-panel" aria-labelledby="matches-title">
          <div className="section-heading">
            <div>
              <h2 id="matches-title">Explainable matches</h2>
              <p>Experimental, rule-based baseline · ordered by pickup deadline.</p>
            </div>
          </div>
          {available.length === 0 ? (
            <div className="empty-state">
              No suitable listings are available right now.
            </div>
          ) : (
            <div className="stack-list">
              {available.map((donation) => (
                <article
                  className={`match-card${selectedId === donation.id ? " match-card-selected" : ""}`}
                  key={donation.id}
                >
                  <button
                    className="match-card-select"
                    type="button"
                    onClick={() => handleSelect(donation.id)}
                    aria-pressed={selectedId === donation.id}
                  >
                    <span className="match-card-title">{donation.foodName}</span>
                    <span className="match-card-meta">
                      {donation.foodCategory} · {formatDonationQuantity(donation)}
                    </span>
                    <span className="match-card-meta">{donation.location}</span>
                  </button>
                  <StatusBadge status={donation.status} />
                  <NgoDonationDetails
                    donation={donation}
                    preferences={preferences}
                  />
                </article>
              ))}
            </div>
          )}
          <p className="match-disclaimer">
            Distance, capacity, category, and dietary compatibility are
            calculated only from recorded donation details and your
            device-local preferences. Listings remain ordered by pickup
            deadline, not a weighted score.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
