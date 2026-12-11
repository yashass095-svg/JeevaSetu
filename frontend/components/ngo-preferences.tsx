"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FOOD_CATEGORIES,
  isDietaryType,
  isFoodCategory,
  type DietaryType,
  type FoodCategory,
  type NgoPreferences,
  type LocationUnavailableReason,
} from "@/types";
import { captureDonationLocation } from "@/lib/firestore-service";
import { hasValidCoordinates } from "@/lib/ngo-matching";

const STORAGE_KEY = "jeevasetu:ngo-preferences:v1";

export const DEFAULT_NGO_PREFERENCES: NgoPreferences = {
  maxServingsPerPickup: null,
  preferredFoodCategories: null,
  acceptedDietaryTypes: null,
  pickupLatitude: null,
  pickupLongitude: null,
  pickupServiceRadiusKm: null,
};

function isOptionalPositiveNumber(
  value: unknown,
  allowDecimal: boolean,
): value is number | null {
  return (
    value === null ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0 &&
      (allowDecimal || Number.isInteger(value)))
  );
}

function parsePreferences(value: unknown): NgoPreferences | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const categories = record.preferredFoodCategories;
  const dietaryTypes = record.acceptedDietaryTypes;
  const categoriesAreValid =
    categories === null ||
    (Array.isArray(categories) && categories.every(isFoodCategory));
  const dietaryTypesAreValid =
    dietaryTypes === null ||
    (Array.isArray(dietaryTypes) && dietaryTypes.every(isDietaryType));
  const coordinatesAreValid =
    (record.pickupLatitude === null && record.pickupLongitude === null) ||
    hasValidCoordinates(
      record.pickupLatitude as number | null,
      record.pickupLongitude as number | null,
    );

  if (
    !isOptionalPositiveNumber(record.maxServingsPerPickup, false) ||
    !isOptionalPositiveNumber(record.pickupServiceRadiusKm, true) ||
    !categoriesAreValid ||
    !dietaryTypesAreValid ||
    !coordinatesAreValid
  ) {
    return null;
  }

  return {
    maxServingsPerPickup: record.maxServingsPerPickup,
    preferredFoodCategories: categories as FoodCategory[] | null,
    acceptedDietaryTypes: dietaryTypes as DietaryType[] | null,
    pickupLatitude: record.pickupLatitude as number | null,
    pickupLongitude: record.pickupLongitude as number | null,
    pickupServiceRadiusKm: record.pickupServiceRadiusKm,
  };
}

export function useNgoPreferences() {
  const [preferences, setPreferences] = useState(DEFAULT_NGO_PREFERENCES);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    const loadPreferences = () => {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === null) {
          setPreferences(DEFAULT_NGO_PREFERENCES);
          setStorageError(null);
        } else {
          const parsed = parsePreferences(JSON.parse(stored));
          if (!parsed) {
            setStorageError(
              "Saved NGO settings are invalid. Review and save the settings again.",
            );
          } else {
            setPreferences(parsed);
            setStorageError(null);
          }
        }
      } catch {
        setStorageError(
          "Local NGO settings could not be read in this browser.",
        );
      } finally {
        setIsLoaded(true);
      }
    };

    loadPreferences();
    window.addEventListener("storage", loadPreferences);
    return () => window.removeEventListener("storage", loadPreferences);
  }, []);

  const savePreferences = useCallback((next: NgoPreferences) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setPreferences(next);
      setStorageError(null);
      return true;
    } catch {
      setStorageError("NGO settings could not be saved in this browser.");
      return false;
    }
  }, []);

  return { preferences, isLoaded, storageError, savePreferences };
}

type PreferenceMode = "unconfigured" | "any" | "selected";

function modeForList<T>(values: T[] | null): PreferenceMode {
  if (values === null) return "unconfigured";
  return values.length === 0 ? "any" : "selected";
}

function unavailableLocationMessage(reason: LocationUnavailableReason) {
  switch (reason) {
    case "permission_denied":
      return "Location permission was denied.";
    case "unsupported":
      return "This browser does not support location.";
    case "position_unavailable":
      return "The device could not determine a location.";
    case "timeout":
      return "Location was not returned in time.";
    case "invalid_position":
      return "The device returned invalid coordinates.";
    default:
      return "The device location is currently unavailable.";
  }
}

function NgoPreferencesForm({
  preferences,
  storageError,
  savePreferences,
}: {
  preferences: NgoPreferences;
  storageError: string | null;
  savePreferences: (preferences: NgoPreferences) => boolean;
}) {
  const [capacity, setCapacity] = useState(
    preferences.maxServingsPerPickup?.toString() ?? "",
  );
  const [radius, setRadius] = useState(
    preferences.pickupServiceRadiusKm?.toString() ?? "",
  );
  const [latitude, setLatitude] = useState(
    preferences.pickupLatitude?.toString() ?? "",
  );
  const [longitude, setLongitude] = useState(
    preferences.pickupLongitude?.toString() ?? "",
  );
  const [categoryMode, setCategoryMode] = useState<PreferenceMode>(
    modeForList(preferences.preferredFoodCategories),
  );
  const [categories, setCategories] = useState<FoodCategory[]>(
    preferences.preferredFoodCategories ?? [],
  );
  const [dietaryMode, setDietaryMode] = useState<PreferenceMode>(
    modeForList(preferences.acceptedDietaryTypes),
  );
  const [dietaryTypes, setDietaryTypes] = useState<DietaryType[]>(
    preferences.acceptedDietaryTypes ?? [],
  );
  const [locationError, setLocationError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function captureCurrentLocation() {
    setLocationError(null);
    try {
      const result = await captureDonationLocation();
      if (result.point) {
        setLatitude(result.point.latitude.toString());
        setLongitude(result.point.longitude.toString());
      } else {
        setLocationError(unavailableLocationMessage(result.reason));
      }
    } catch (error) {
      setLocationError(
        error instanceof Error
          ? error.message
          : "The device location could not be read.",
      );
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(false);

    const parsedCapacity = capacity.trim() ? Number(capacity) : null;
    const parsedRadius = radius.trim() ? Number(radius) : null;
    const parsedLatitude = latitude.trim() ? Number(latitude) : null;
    const parsedLongitude = longitude.trim() ? Number(longitude) : null;

    if (
      (parsedCapacity !== null &&
        (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0)) ||
      (parsedRadius !== null &&
        (!Number.isFinite(parsedRadius) ||
          parsedRadius <= 0 ||
          parsedRadius > 500))
    ) {
      setFormError("Enter a positive whole-number capacity and a radius up to 500 km.");
      return;
    }
    if (
      (parsedLatitude === null) !== (parsedLongitude === null) ||
      (parsedLatitude !== null &&
        !hasValidCoordinates(parsedLatitude, parsedLongitude))
    ) {
      setFormError("Enter both valid pickup-point coordinates or leave both blank.");
      return;
    }
    if (categoryMode === "selected" && categories.length === 0) {
      setFormError("Select at least one preferred food category.");
      return;
    }
    if (dietaryMode === "selected" && dietaryTypes.length === 0) {
      setFormError("Select at least one accepted dietary type.");
      return;
    }

    const next: NgoPreferences = {
      maxServingsPerPickup: parsedCapacity,
      pickupServiceRadiusKm: parsedRadius,
      pickupLatitude: parsedLatitude,
      pickupLongitude: parsedLongitude,
      preferredFoodCategories:
        categoryMode === "unconfigured"
          ? null
          : categoryMode === "any"
            ? []
            : categories,
      acceptedDietaryTypes:
        dietaryMode === "unconfigured"
          ? null
          : dietaryMode === "any"
            ? []
            : dietaryTypes,
    };

    setSaved(savePreferences(next));
  }

  return (
    <form className="ngo-preferences-form" onSubmit={handleSubmit}>
      <div className="ngo-preferences-grid">
        <label>
          Maximum servings per pickup
          <input
            type="number"
            min="1"
            step="1"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            placeholder="Not configured"
          />
        </label>

        <div className="ngo-preference-field">
          <span>Preferred food categories</span>
          <select
            value={categoryMode}
            onChange={(event) =>
              setCategoryMode(event.target.value as PreferenceMode)
            }
          >
            <option value="unconfigured">Not configured</option>
            <option value="any">No category restriction</option>
            <option value="selected">Choose categories</option>
          </select>
          {categoryMode === "selected" && (
            <div className="ngo-preference-options">
              {FOOD_CATEGORIES.map((category) => (
                <label key={category}>
                  <input
                    type="checkbox"
                    checked={categories.includes(category)}
                    onChange={(event) =>
                      setCategories((current) =>
                        event.target.checked
                          ? [...current, category]
                          : current.filter((value) => value !== category),
                      )
                    }
                  />
                  {category}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="ngo-preference-field">
          <span>Accepted dietary types</span>
          <select
            value={dietaryMode}
            onChange={(event) =>
              setDietaryMode(event.target.value as PreferenceMode)
            }
          >
            <option value="unconfigured">Not configured</option>
            <option value="any">No dietary restriction</option>
            <option value="selected">Choose accepted types</option>
          </select>
          {dietaryMode === "selected" && (
            <div className="ngo-preference-options">
              {(["vegetarian", "non_vegetarian"] as const).map((type) => (
                <label key={type}>
                  <input
                    type="checkbox"
                    checked={dietaryTypes.includes(type)}
                    onChange={(event) =>
                      setDietaryTypes((current) =>
                        event.target.checked
                          ? [...current, type]
                          : current.filter((value) => value !== type),
                      )
                    }
                  />
                  {type === "vegetarian" ? "Vegetarian" : "Non-vegetarian"}
                </label>
              ))}
            </div>
          )}
        </div>

        <label>
          Pickup service radius (km)
          <input
            type="number"
            min="0.1"
            max="500"
            step="0.1"
            value={radius}
            onChange={(event) => setRadius(event.target.value)}
            placeholder="Not configured"
          />
        </label>

        <label>
          Pickup point latitude
          <input
            type="number"
            min="-90"
            max="90"
            step="any"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            placeholder="Not configured"
          />
        </label>

        <label>
          Pickup point longitude
          <input
            type="number"
            min="-180"
            max="180"
            step="any"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            placeholder="Not configured"
          />
        </label>
      </div>

      <div className="button-row ngo-preferences-actions">
        <button
          className="button button-secondary"
          type="button"
          onClick={() => void captureCurrentLocation()}
        >
          Use current location
        </button>
        <button className="button button-primary" type="submit">
          Save on this device
        </button>
      </div>

      <p className="ngo-preferences-note">
        Settings stay in this browser and are not sent to Firestore. Use your
        organization&apos;s pickup point; current location is requested only
        when you choose the button.
      </p>
      {locationError && <p className="form-error" role="alert">{locationError}</p>}
      {formError && <p className="form-error" role="alert">{formError}</p>}
      {storageError && <p className="form-error" role="alert">{storageError}</p>}
      {saved && <p className="form-success" role="status">Settings saved on this device.</p>}
    </form>
  );
}

export function NgoPreferencesPanel({
  preferences,
  isLoaded,
  storageError,
  savePreferences,
}: {
  preferences: NgoPreferences;
  isLoaded: boolean;
  storageError: string | null;
  savePreferences: (preferences: NgoPreferences) => boolean;
}) {
  return (
    <section className="form-panel ngo-preferences-panel" aria-labelledby="ngo-preferences-title">
      <div className="section-heading">
        <div>
          <h2 id="ngo-preferences-title">Matching preferences</h2>
          <p>Optional settings clarify compatibility; they never auto-reject a listing.</p>
        </div>
      </div>
      {!isLoaded ? (
        <p className="form-note" role="status">Loading this browser&apos;s settings…</p>
      ) : (
        <NgoPreferencesForm
          key={JSON.stringify(preferences)}
          preferences={preferences}
          storageError={storageError}
          savePreferences={savePreferences}
        />
      )}
    </section>
  );
}
