import { isNigeriaState, nigeriaStates, type NigeriaState } from "../../data/nigeria";
import { categories, discoveryOccasions } from "../explore/discovery";

export const outingOccasions = [
  { id: "browsing", label: "Just browsing" },
  ...discoveryOccasions.map(({ id, planLabel }) => ({ id, label: planLabel })),
] as const;

export type Interest = (typeof categories)[number]["id"];
export type OutingOccasion = (typeof outingOccasions)[number]["id"];
export type Coordinates = { latitude: number; longitude: number };

export function requestDeviceLocation(fresh = false): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext || !navigator.geolocation) {
      reject(new Error("Device location needs a secure browser tab."));
      return;
    }

    const timeoutMessage = "Your device took too long to find a location.";
    let finished = false;
    const deadline = window.setTimeout(() => finish(new Error(timeoutMessage)), 14000);

    function finish(result: Coordinates | Error) {
      if (finished) return;
      finished = true;
      window.clearTimeout(deadline);
      if (result instanceof Error) reject(result);
      else resolve(result);
    }

    function locate(retrying = false) {
      try {
        navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude } }) => {
          const withinNigeria = latitude >= 4 && latitude <= 14 && longitude >= 2.5 && longitude <= 15.2;
          finish(withinNigeria ? { latitude, longitude } : new Error("Your device appears to be outside Nigeria."));
        }, ({ code }) => {
          if (finished) return;
          if (!retrying && (code === 2 || code === 3)) {
            locate(true);
            return;
          }
          const message = code === 1 ? "Location access is blocked. Allow it in your browser’s site settings and try again."
            : code === 3 ? timeoutMessage
            : "Your device couldn’t find a location. Check that location services are on.";
          finish(new Error(message));
        }, { enableHighAccuracy: retrying, maximumAge: fresh && !retrying ? 0 : 120000, timeout: 6500 });
      } catch {
        finish(new Error("Your browser couldn’t start location services. Check permissions and try again."));
      }
    }

    locate();
  });
}

export type Preferences = {
  location: "manual" | "device" | "none";
  state: NigeriaState | "";
  city: string;
  interests: Interest[];
  occasion: OutingOccasion;
};

type NamedArea = Pick<Preferences, "state" | "city">;

export async function resolveDeviceArea(coordinates: Coordinates): Promise<NamedArea | null> {
  const params = new URLSearchParams({
    latitude: coordinates.latitude.toFixed(3),
    longitude: coordinates.longitude.toFixed(3),
    localityLanguage: "en",
  });
  const controller = new AbortController();
  const deadline = window.setTimeout(() => controller.abort(), 6000);
  let data;
  try {
    const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`, {
      credentials: "omit",
      referrerPolicy: "origin",
      signal: controller.signal,
    });
    if (!response.ok) return null;
    data = await response.json();
  } catch {
    return null;
  } finally {
    window.clearTimeout(deadline);
  }
  if (typeof data?.countryCode !== "string") return null;
  if (data.countryCode !== "NG") throw new Error("Your device appears to be outside Nigeria.");
  const normalize = (value: string) => value.toLowerCase().replace(/\bstate\b/g, "").replace(/[^a-z]/g, "");
  const administrative: { name?: string; isoCode?: string }[] = Array.isArray(data.localityInfo?.administrative) ? data.localityInfo.administrative : [];
  const codes = [data.principalSubdivisionCode, ...administrative.map((area) => area?.isoCode)];
  const names = [data.principalSubdivision, ...administrative.map((area) => area?.name)]
    .filter((value): value is string => typeof value === "string").map(normalize);
  const state = codes.includes("NG-FC") || names.some((name) => name.includes("federalcapitalterritory")) ? "Federal Capital Territory"
    : nigeriaStates.find((name) => names.includes(normalize(name)));
  if (!state) return null;
  const city = [data.locality, data.city].find((name) => typeof name === "string" && name.trim()) ?? "";
  return { state, city: city.trim().slice(0, 80) };
}

export function formatArea({ state, city }: NamedArea) {
  return city && state && city.toLowerCase() !== state.toLowerCase() ? `${city}, ${state}` : city || state;
}

const key = "wakaday.outingPreferences.v1";
export const defaultPreferences: Preferences = {
  location: "none", state: "", city: "", interests: [], occasion: "browsing",
};

export function readPreferences(): Preferences | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!saved || typeof saved !== "object") return null;
    const hasCurrentArea = saved.location !== "device" || saved.deviceAreaResolved === true;
    const state = hasCurrentArea && isNigeriaState(saved.state) ? saved.state : "";
    return {
      state,
      location: saved.location === "device" ? "device" : saved.location === "manual" && state ? "manual" : "none",
      city: hasCurrentArea && typeof saved.city === "string" ? saved.city.trim().slice(0, 80) : "",
      interests: Array.isArray(saved.interests) ? categories.map(({ id }) => id).filter((id) => saved.interests.includes(id)) : [],
      occasion: outingOccasions.find(({ id }) => id === saved.occasion)?.id ?? "browsing",
    };
  } catch {
    return null;
  }
}

export function savePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...preferences, deviceAreaResolved: preferences.location === "device" && Boolean(preferences.state) }));
  } catch {
    // Keep preferences in memory if browser storage is unavailable.
  }
}

export function nearbyFilters(preferences: Preferences | null, coordinates: Coordinates | null) {
  if (!preferences || preferences.location === "none") return null;

  const filters = {
    nearby: "1",
    interests: preferences.interests.join(","),
    occasion: preferences.occasion,
  };
  if (preferences.location === "device" && coordinates) {
    return {
      ...filters,
      lat: coordinates.latitude.toFixed(3),
      lng: coordinates.longitude.toFixed(3),
    };
  }
  return preferences.state ? { ...filters, state: preferences.state, area: preferences.city } : null;
}
