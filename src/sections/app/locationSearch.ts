import { nigeriaStates } from "../../data/nigeriaStates.js";
import type { NigeriaState } from "../../data/nigeria";

export type LocationSuggestion = {
  id: string;
  title: string;
  subtitle: string;
  state: NigeriaState | "";
  city: string;
  kind: "local" | "live";
  placeId?: string;
};

type CuratedArea = {
  city: string;
  state: NigeriaState;
  keywords?: string;
};

const curatedAreas: readonly CuratedArea[] = [
  // Lagos neighbourhoods, towns, and local areas
  { city: "Victoria Island", state: "Lagos", keywords: "VI" },
  { city: "Ikoyi", state: "Lagos" },
  { city: "Lekki", state: "Lagos", keywords: "Lekki Phase 1" },
  { city: "Ikeja", state: "Lagos", keywords: "Allen Opebi Alausa" },
  { city: "Yaba", state: "Lagos", keywords: "Sabo Akoka" },
  { city: "Surulere", state: "Lagos", keywords: "Bode Thomas" },
  { city: "Lagos Island", state: "Lagos", keywords: "Onikan Marina" },
  { city: "Ikate", state: "Lagos", keywords: "Elegushi" },
  { city: "Ajah", state: "Lagos", keywords: "Sangotedo" },
  { city: "Ibeju-Lekki", state: "Lagos" },
  { city: "Alimosho", state: "Lagos", keywords: "Akowonjo Egbeda Shasha" },
  { city: "Egbeda", state: "Lagos", keywords: "Alimosho" },
  { city: "Gbagada", state: "Lagos" },
  { city: "Maryland", state: "Lagos" },
  { city: "Magodo", state: "Lagos" },
  { city: "Ogudu", state: "Lagos" },
  { city: "Festac Town", state: "Lagos", keywords: "Amuwo Odofin" },
  { city: "Ikorodu", state: "Lagos" },
  { city: "Badagry", state: "Lagos" },
  { city: "Epe", state: "Lagos" },
  { city: "Apapa", state: "Lagos" },

  // Abuja / FCT districts and towns
  { city: "Wuse", state: "Federal Capital Territory", keywords: "Abuja Wuse 2" },
  { city: "Wuse 2", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Maitama", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Garki", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Asokoro", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Gwarinpa", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Utako", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Jabi", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Central Business District", state: "Federal Capital Territory", keywords: "Abuja CBD" },
  { city: "Kubwa", state: "Federal Capital Territory", keywords: "Abuja" },
  { city: "Lugbe", state: "Federal Capital Territory", keywords: "Abuja" },

  // Major Nigerian cities and towns across states
  { city: "Ibadan", state: "Oyo", keywords: "Bodija Akobo Ring Road Dugbe" },
  { city: "Bodija", state: "Oyo", keywords: "Ibadan" },
  { city: "Ogbomoso", state: "Oyo" },
  { city: "Port Harcourt", state: "Rivers", keywords: "GRA Rumuola Trans Amadi" },
  { city: "New GRA", state: "Rivers", keywords: "Port Harcourt" },
  { city: "Abeokuta", state: "Ogun" },
  { city: "Sagamu", state: "Ogun" },
  { city: "Ijebu-Ode", state: "Ogun" },
  { city: "Ota", state: "Ogun", keywords: "Sango Ota" },
  { city: "Kano", state: "Kano", keywords: "Nassarawa Sabon Gari" },
  { city: "Kaduna", state: "Kaduna", keywords: "Barnawa" },
  { city: "Zaria", state: "Kaduna" },
  { city: "Enugu", state: "Enugu", keywords: "Independence Layout New Haven" },
  { city: "Nsukka", state: "Enugu" },
  { city: "Benin City", state: "Edo", keywords: "GRA Ugbowo" },
  { city: "Calabar", state: "Cross River" },
  { city: "Uyo", state: "Akwa Ibom" },
  { city: "Owerri", state: "Imo" },
  { city: "Awka", state: "Anambra" },
  { city: "Onitsha", state: "Anambra" },
  { city: "Nnewi", state: "Anambra" },
  { city: "Asaba", state: "Delta" },
  { city: "Warri", state: "Delta" },
  { city: "Ilorin", state: "Kwara" },
  { city: "Akure", state: "Ondo" },
  { city: "Ado-Ekiti", state: "Ekiti" },
  { city: "Osogbo", state: "Osun" },
  { city: "Ile-Ife", state: "Osun" },
  { city: "Jos", state: "Plateau" },
  { city: "Umuahia", state: "Abia" },
  { city: "Aba", state: "Abia" },
  { city: "Makurdi", state: "Benue" },
  { city: "Minna", state: "Niger" },
  { city: "Lokoja", state: "Kogi" },
  { city: "Bauchi", state: "Bauchi" },
  { city: "Yola", state: "Adamawa" },
  { city: "Sokoto", state: "Sokoto" },
  { city: "Katsina", state: "Katsina" },
  { city: "Lafia", state: "Nasarawa" },
  { city: "Yenagoa", state: "Bayelsa" },
  { city: "Abakaliki", state: "Ebonyi" },
  { city: "Gombe", state: "Gombe" },
  { city: "Jalingo", state: "Taraba" },
  { city: "Gusau", state: "Zamfara" },
  { city: "Dutse", state: "Jigawa" },
  { city: "Damaturu", state: "Yobe" },
  { city: "Birnin Kebbi", state: "Kebbi" },
];

export function stateDisplayName(state: NigeriaState) {
  return state === "Federal Capital Territory" ? "Abuja (FCT)" : state;
}

export function normalizeLocationText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function searchLocalLocations(query: string, limit = 8): LocationSuggestion[] {
  const normalized = normalizeLocationText(query);

  const areaItems: LocationSuggestion[] = curatedAreas.map(({ city, state }) => ({
    id: `local:${state}:${city}`,
    title: city,
    subtitle: `${stateDisplayName(state)}, Nigeria`,
    state,
    city,
    kind: "local",
  }));

  const stateItems: LocationSuggestion[] = nigeriaStates.map((state) => ({
    id: `local:state:${state}`,
    title: stateDisplayName(state),
    subtitle: state === "Federal Capital Territory" ? "Territory · Nigeria" : "State · Nigeria",
    state,
    city: "",
    kind: "local",
  }));

  if (!normalized) {
    return areaItems.slice(0, Math.min(limit, 6));
  }

  const scored: { item: LocationSuggestion; score: number }[] = [];

  for (let i = 0; i < curatedAreas.length; i += 1) {
    const entry = curatedAreas[i]!;
    const item = areaItems[i]!;
    const titleNorm = normalizeLocationText(entry.city);
    const haystack = normalizeLocationText(`${entry.city} ${entry.state} ${stateDisplayName(entry.state)} ${entry.keywords ?? ""}`);
    if (!haystack.includes(normalized)) continue;
    const score = titleNorm === normalized ? 0 : titleNorm.startsWith(normalized) ? 1 : 2;
    scored.push({ item, score });
  }

  for (let i = 0; i < nigeriaStates.length; i += 1) {
    const state = nigeriaStates[i]!;
    const item = stateItems[i]!;
    const labelNorm = normalizeLocationText(stateDisplayName(state));
    const stateNorm = normalizeLocationText(state);
    if (!labelNorm.includes(normalized) && !stateNorm.includes(normalized)) continue;
    const score = labelNorm === normalized || stateNorm === normalized ? 0 : labelNorm.startsWith(normalized) ? 1 : 3;
    scored.push({ item, score });
  }

  scored.sort((a, b) => a.score - b.score || a.item.title.localeCompare(b.item.title));
  return scored.slice(0, limit).map(({ item }) => item);
}

export function inferStateFromLabel(secondaryText: string): NigeriaState | "" {
  const parts = secondaryText
    .split(",")
    .map((part) => normalizeLocationText(part))
    .filter((part) => Boolean(part) && part !== "nigeria");

  for (const part of parts) {
    if (part === "abuja" || part === "fct" || part.includes("federal capital territory")) {
      return "Federal Capital Territory";
    }
    const exact = nigeriaStates.find((state) => normalizeLocationText(state) === part);
    if (exact) return exact;
  }

  for (const part of parts) {
    const wordMatch = nigeriaStates.find((state) => {
      const escaped = normalizeLocationText(state).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(part);
    });
    if (wordMatch) return wordMatch;
  }

  return "";
}

export function mergeLocationSuggestions(
  local: LocationSuggestion[],
  liveAreas: { id: string; mainText: string; secondaryText: string; label: string }[],
  limit = 8,
): LocationSuggestion[] {
  const seen = new Set(local.map((item) => normalizeLocationText(`${item.title} ${item.state || item.subtitle}`)));
  const combined = [...local];

  for (const area of liveAreas) {
    const inferredState = inferStateFromLabel(area.secondaryText) || inferStateFromLabel(area.mainText);
    const dedupeKey = normalizeLocationText(`${area.mainText} ${inferredState || area.secondaryText}`);
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    combined.push({
      id: `live:${area.id}`,
      placeId: area.id,
      title: area.mainText,
      subtitle: area.secondaryText || "Nigeria",
      state: inferredState,
      city: inferredState && normalizeLocationText(area.mainText) === normalizeLocationText(inferredState) ? "" : area.mainText,
      kind: "live",
    });
    if (combined.length >= limit) break;
  }

  return combined.slice(0, limit);
}

export async function fetchLiveLocationSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<{
  areas: { id: string; mainText: string; secondaryText: string; label: string }[];
  unavailableReason?: "offline" | "unconfigured" | "error";
}> {
  if (query.trim().length < 2) return { areas: [] };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { areas: [], unavailableReason: "offline" };
  }

  try {
    const response = await fetch(`/api/places?${new URLSearchParams({ areaQuery: query.trim() })}`, signal ? { signal } : undefined);
    const payload = (await response.json().catch(() => null)) as {
      areas?: { id: string; mainText: string; secondaryText: string; label: string }[];
      code?: string;
    } | null;
    if (!response.ok) {
      return {
        areas: [],
        unavailableReason: payload?.code === "not_configured" ? "unconfigured" : "error",
      };
    }
    return { areas: Array.isArray(payload?.areas) ? payload.areas : [] };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return { areas: [], unavailableReason: "error" };
  }
}

export async function resolveManualSuggestion(
  suggestion: LocationSuggestion,
  signal?: AbortSignal,
): Promise<{ state: NigeriaState; city: string } | null> {
  if (suggestion.kind === "local") {
    return suggestion.state ? { state: suggestion.state, city: suggestion.city } : null;
  }

  if (suggestion.placeId && (typeof navigator === "undefined" || navigator.onLine)) {
    try {
      const response = await fetch(`/api/places?${new URLSearchParams({ areaId: suggestion.placeId })}`, signal ? { signal } : undefined);
      if (response.ok) {
        const data = (await response.json()) as { state?: NigeriaState; city?: string };
        if (data.state) {
          return { state: data.state, city: (data.city ?? "").trim().slice(0, 80) };
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
    }
  }

  if (suggestion.state) {
    return { state: suggestion.state, city: suggestion.city.trim().slice(0, 80) };
  }
  return null;
}
