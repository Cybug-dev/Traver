import { randleCentre } from "../../data/destinations";
import { isNigeriaState, type NigeriaState } from "../../data/nigeria";

export const exploreResultsId = "explore-results-title";
export const customOccasionLimit = 80;

export const categories = [
  { id: "restaurant", label: "Restaurants" },
  { id: "cafe", label: "Cafés" },
  { id: "park", label: "Parks" },
  { id: "art_gallery", label: "Art galleries" },
  { id: "event_venue", label: "Events & venues" },
  { id: "hotel", label: "Hotels" },
] as const;

export const discoveryOccasions = [
  { id: "date", label: "Date night", planLabel: "Date" },
  { id: "picnic", label: "Picnic", planLabel: "Picnic" },
  { id: "family", label: "Family day", planLabel: "Family day" },
  { id: "hangout", label: "Hangout", planLabel: "Hangout" },
  { id: "birthday", label: "Birthday", planLabel: "Birthday" },
  { id: "solo", label: "Solo day", planLabel: "Solo day" },
] as const;

export type DiscoveryOccasion = (typeof discoveryOccasions)[number]["id"];
export type OccasionChoice = DiscoveryOccasion | "custom" | "";
export type ExploreArea = { state: NigeriaState | ""; area: string; near: boolean };
export type ExploreFilters = ExploreArea & { q: string; category: string; occasion: OccasionChoice; customOccasion: string };

const customOccasionMatches = [
  { words: /\b(anniversar(?:y|ies)|proposals?|engagements?)\b/, occasion: "date", description: "dinner and drinks" },
  { words: /\b(graduations?|celebrations?|birthdays?|parties|party)\b/, occasion: "birthday", description: "restaurants and event venues" },
  { words: /\b(reunions?|get togethers?|catch ups?)\b/, occasion: "hangout", description: "places to meet and catch up" },
  { words: /\b(picnics?|outdoor lunch)\b/, occasion: "picnic", description: "parks and outdoor spots" },
  { words: /\b(family|outing with kids)\b/, occasion: "family", description: "parks and family attractions" },
  { words: /\b(solo|on my own)\b/, occasion: "solo", description: "places to visit on your own" },
] as const;

export function matchCustomOccasion(description: string) {
  const words = description.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
  const matches = customOccasionMatches.filter((option) => option.words.test(words));
  return matches.length === 1 ? matches[0] : undefined;
}

export function exploreAreaLabel({ state, area, near }: ExploreArea) {
  if (near) return "Near me";
  if (area && state && area.toLowerCase() !== state.toLowerCase()) return `${area}, ${state}`;
  return area || state || "Anywhere in Nigeria";
}

export const editorialPicks = [
  {
    name: "La Campagne Tropicana",
    area: "Ibeju-Lekki",
    kind: "Beach resort",
    image: "/images/editorial/la-campagne-tropicana-grounds.webp",
  },
  {
    name: randleCentre.name,
    area: randleCentre.region,
    kind: "Arts & culture",
    image: randleCentre.image,
  },
  {
    name: "Johnson Jakande Tinubu Park",
    area: "Ikeja",
    kind: "Outdoor hangout",
    image: "/images/editorial/jjt-park-ikeja.webp",
  },
] as const;

export function readExploreFilters(search: string): ExploreFilters {
  const params = new URLSearchParams(search);
  const near = params.get("near") === "1";
  const selectedState = params.get("state");
  const selectedOccasion = params.get("occasion");
  return {
    q: (params.get("q") ?? "").trim().slice(0, 120),
    category: categories.find(({ id }) => id === params.get("category"))?.id ?? "",
    occasion: selectedOccasion === "custom" ? "custom" : discoveryOccasions.find(({ id }) => id === selectedOccasion)?.id ?? "",
    customOccasion: selectedOccasion === "custom" ? (params.get("customOccasion") ?? "").trim().slice(0, customOccasionLimit) : "",
    near,
    state: !near && isNigeriaState(selectedState) ? selectedState : "",
    area: near ? "" : (params.get("area") ?? "").trim().slice(0, 80),
  };
}

export function exploreUrl(filters?: Partial<ExploreFilters>) {
  const query = new URLSearchParams();
  if (filters?.q) query.set("q", filters.q);
  if (filters?.near) query.set("near", "1");
  else {
    if (filters?.state) query.set("state", filters.state);
    if (filters?.area) query.set("area", filters.area);
  }
  if (filters?.category) query.set("category", filters.category);
  if (filters?.occasion) query.set("occasion", filters.occasion);
  const custom = filters?.customOccasion?.trim().slice(0, customOccasionLimit);
  if (filters?.occasion === "custom" && custom) query.set("customOccasion", custom);
  return query.size ? `/app/explore?${query}` : "/app/explore";
}
