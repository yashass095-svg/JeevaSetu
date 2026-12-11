"use client";

import { useEffect, useMemo, useRef } from "react";
import type { FoodDonation } from "@/types";

type MappableDonation = FoodDonation & {
  latitude: number;
  longitude: number;
};

function hasCoordinates(
  donation: FoodDonation,
): donation is MappableDonation {
  return (
    typeof donation.latitude === "number" &&
    Number.isFinite(donation.latitude) &&
    donation.latitude >= -90 &&
    donation.latitude <= 90 &&
    typeof donation.longitude === "number" &&
    Number.isFinite(donation.longitude) &&
    donation.longitude >= -180 &&
    donation.longitude <= 180
  );
}

export function LocalityMap({
  donations,
  selectedId,
  onSelect,
}: {
  donations: FoodDonation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const mapElement = useRef<HTMLDivElement>(null);
  const markerRefs = useRef(
    new Map<string, import("leaflet").CircleMarker>(),
  );
  const mappableDonations = useMemo(
    () => donations.filter(hasCoordinates),
    [donations],
  );

  useEffect(() => {
    if (!mapElement.current || mappableDonations.length === 0) return;

    let cancelled = false;
    let map: import("leaflet").Map | null = null;
    const markers = markerRefs.current;
    void import("leaflet").then((leaflet) => {
      if (cancelled || !mapElement.current) return;
      const bounds = leaflet.latLngBounds(
        mappableDonations.map(({ latitude, longitude }) => [
          latitude,
          longitude,
        ]),
      );
      map = leaflet.map(mapElement.current, {
        scrollWheelZoom: false,
        zoomControl: true,
      });
      if (mappableDonations.length === 1) {
        const [onlyDonation] = mappableDonations;
        map.setView([onlyDonation.latitude, onlyDonation.longitude], 14);
      } else {
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
      }
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        })
        .addTo(map);

      for (const donation of mappableDonations) {
        const marker = leaflet
          .circleMarker([donation.latitude, donation.longitude], {
            radius: 7,
            color: "#fcfbf7",
            weight: 3,
            fillColor: "#28624a",
            fillOpacity: 1,
          })
          .bindTooltip(donation.foodName, { direction: "top" })
          .addTo(map);
        marker.getElement()?.classList.add("map-marker-drop");
        marker.on("click", () => onSelect(donation.id));
        markers.set(donation.id, marker);
      }
    });

    return () => {
      cancelled = true;
      markers.clear();
      map?.remove();
    };
  }, [mappableDonations, onSelect]);

  useEffect(() => {
    for (const [id, marker] of markerRefs.current) {
      marker.setStyle({
        radius: id === selectedId ? 10 : 7,
        fillColor: id === selectedId ? "#1d503a" : "#28624a",
      });
    }
  }, [selectedId]);

  if (mappableDonations.length === 0) {
    return (
      <div className="map-empty" role="status">
        <span className="map-empty-mark" aria-hidden="true">⌖</span>
        <strong>No map pins yet</strong>
        <p>
          Available listings appear here only when Firestore contains valid
          coordinates. No locations are estimated or invented.
        </p>
      </div>
    );
  }

  return (
    <div className="locality-map-wrap">
      <div
        className="locality-map"
        ref={mapElement}
        role="region"
        aria-label="Map of available listings using OpenStreetMap"
      />
      <p className="map-attribution-note">
        {mappableDonations.length} listing
        {mappableDonations.length === 1 ? "" : "s"} with saved coordinates ·
        © OpenStreetMap contributors
      </p>
    </div>
  );
}
