"use client";

import { useEffect, useRef, useState } from "react";
import {
  confirmDonationDistribution,
  stopDonationTracking,
  stopDonationTrackingWatcher,
  subscribeToDonationTracking,
  watchDonationTracking,
} from "@/lib/firestore-service";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { useAppData } from "@/components/app-provider";
import type {
  DonationTracking,
  FoodDonation,
  LocationUnavailableReason,
} from "@/types";

const locationErrorMessages: Record<LocationUnavailableReason, string> = {
  unsupported: "This browser does not support GPS location sharing.",
  permission_denied: "GPS permission was denied; location sharing has stopped.",
  position_unavailable: "The device cannot currently determine its GPS position.",
  timeout: "GPS did not return a position in time; location sharing has stopped.",
  invalid_position: "The device returned an invalid GPS position.",
  unknown: "GPS is currently unavailable; location sharing has stopped.",
};

function isLocationUnavailableReason(
  value: string,
): value is LocationUnavailableReason {
  return (
    value === "unsupported" ||
    value === "permission_denied" ||
    value === "position_unavailable" ||
    value === "timeout" ||
    value === "invalid_position" ||
    value === "unknown"
  );
}

function trackingErrorMessage(error: unknown, action: string) {
  if (typeof error === "string" && isLocationUnavailableReason(error)) {
    return locationErrorMessages[error];
  }
  return getFirebaseErrorMessage(error, action);
}

function trackingTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function DonationTrackingPanel({
  donation,
}: {
  donation: FoodDonation;
}) {
  const { currentUser, profile } = useAppData();
  const [tracking, setTracking] = useState<DonationTracking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (
      !currentUser ||
      !profile ||
      (profile.role !== "donor" && profile.role !== "admin") ||
      (donation.status !== "picked_up" && donation.status !== "distributed")
    ) {
      return;
    }

    let active = true;
    const unsubscribe = subscribeToDonationTracking(
      donation.id,
      (nextTracking) => {
        if (active) {
          setTracking(nextTracking);
          setError(null);
        }
      },
      (listenerError, operation) => {
        if (active) {
          setError(
            getFirebaseErrorMessage(
              listenerError,
              "load live location",
              operation,
            ),
          );
        }
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser, donation.id, donation.status, profile]);

  if (donation.status !== "picked_up" && donation.status !== "distributed") {
    return null;
  }
  if (error) {
    return <p className="tracking-error" role="alert">{error}</p>;
  }
  if (!tracking) return null;

  if (!tracking.isActive) {
    return (
      <div className="tracking-panel" aria-live="polite">
        <strong>Location sharing stopped</strong>
        <span>Current coordinates have been cleared.</span>
      </div>
    );
  }

  return (
    <div className="tracking-panel" aria-live="polite">
      <strong><span className="tracking-live-dot" /> Live volunteer location</strong>
      <span>
        Updated {trackingTime(tracking.updatedAt)} · accuracy ±
        {Math.round(tracking.accuracyM ?? 0)} m
      </span>
      <span className="tracking-coordinates">
        {tracking.latitude?.toFixed(5)}, {tracking.longitude?.toFixed(5)}
      </span>
    </div>
  );
}

export function NgoDonationTrackingControls({
  donation,
  onAction,
  disabled,
}: {
  donation: FoodDonation;
  onAction: (action: () => Promise<void>) => void;
  disabled: boolean;
}) {
  const { currentUser } = useAppData();
  const [tracking, setTracking] = useState<DonationTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const watcher = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!currentUser || donation.status !== "picked_up") {
      return;
    }

    let active = true;
    const unsubscribe = subscribeToDonationTracking(
      donation.id,
      (nextTracking) => {
        if (active) {
          setTracking(nextTracking);
          setError(null);
        }
      },
      (listenerError, operation) => {
        if (active) {
          setError(
            getFirebaseErrorMessage(
              listenerError,
              "load location sharing",
              operation,
            ),
          );
        }
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser, donation.id, donation.status]);

  useEffect(() => {
    let active = true;
    if (!currentUser || donation.status !== "picked_up" || !tracking?.isActive) {
      if (
        !currentUser ||
        donation.status !== "picked_up" ||
        tracking?.isActive === false
      ) {
        stopDonationTrackingWatcher(donation.id);
        watcher.current = null;
      }
      return () => {
        active = false;
      };
    }
    if (watcher.current) {
      return;
    }

    const handleWatchError = (watchError: unknown) => {
      if (active) {
        setError(trackingErrorMessage(watchError, "update live location"));
      }
      watcher.current = null;
      void stopDonationTracking(donation.id).catch((stopError: unknown) => {
        const stopErrorMessage = getFirebaseErrorMessage(
          stopError,
          "stop location sharing",
          "runTransaction(stopDonationTracking after watcher error)",
        );
        if (active) {
          setError(
            `${trackingErrorMessage(watchError, "update live location")} ${stopErrorMessage}`,
          );
        }
      });
    };

    try {
      watcher.current = watchDonationTracking(donation.id, handleWatchError);
    } catch (watchError) {
      void Promise.resolve().then(() => handleWatchError(watchError));
    }

    return () => {
      active = false;
    };
  }, [currentUser, donation.id, donation.status, tracking?.isActive]);

  if (donation.status !== "picked_up") return null;

  return (
    <div className="ngo-tracking-controls">
      {tracking?.isActive ? (
        <>
          <p className="tracking-status">
            <span className="tracking-live-dot" /> Tracking Active
          </p>
          {typeof tracking.latitude === "number" &&
            typeof tracking.longitude === "number" && (
              <p className="tracking-coordinates">
                {tracking.latitude.toFixed(5)}, {tracking.longitude.toFixed(5)}
              </p>
            )}
          {typeof tracking.accuracyM === "number" &&
            Number.isFinite(tracking.accuracyM) && (
              <p className="tracking-status">
                Accuracy ±{Math.round(tracking.accuracyM)} m
              </p>
            )}
          {tracking.updatedAt && (
            <p className="tracking-status">
              Last updated {trackingTime(tracking.updatedAt)}
            </p>
          )}
        </>
      ) : (
        <p className="tracking-status">
          Location sharing is not active
        </p>
      )}
      {error && <p className="tracking-error" role="alert">{error}</p>}
      <div className="button-row">
        {tracking?.isActive && (
          <button
            className="button button-secondary"
            type="button"
            disabled={disabled}
            onClick={() =>
              onAction(async () => {
                await stopDonationTracking(donation.id);
                watcher.current?.();
                watcher.current = null;
              })
            }
          >
            Stop sharing
          </button>
        )}
        <button
          className="button button-primary"
          type="button"
          disabled={disabled}
          onClick={() =>
            onAction(async () => {
              await confirmDonationDistribution(donation.id);
              watcher.current?.();
              watcher.current = null;
            })
          }
        >
          Confirm distribution
        </button>
      </div>
    </div>
  );
}
