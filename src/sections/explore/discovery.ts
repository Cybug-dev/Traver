import { randleCentre } from "../../data/destinations";

export const areas = ["Ikeja", "Lekki", "Victoria Island", "Ikoyi", "Yaba", "Surulere"];

export const categories = [
  { id: "restaurant", label: "Restaurants" },
  { id: "cafe", label: "Cafés" },
  { id: "park", label: "Parks" },
  { id: "art_gallery", label: "Art galleries" },
  { id: "event_venue", label: "Events & venues" },
  { id: "hotel", label: "Hotels" },
] as const;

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

export function exploreUrl(filters?: { q?: string; area?: string; category?: string }) {
  const query = new URLSearchParams();
  if (filters?.q) query.set("q", filters.q);
  if (filters?.area) query.set("area", filters.area);
  if (filters?.category) query.set("category", filters.category);
  return query.size ? `/app/explore?${query}` : "/app/explore";
}
