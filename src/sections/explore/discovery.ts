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
    author: "Isaacayodele32",
    credit: "https://commons.wikimedia.org/wiki/File:La_Campagne_Tropicana_Beach_Resort_003.jpg",
  },
  {
    name: "Terra Kulture",
    area: "Victoria Island",
    kind: "Arts & culture",
    image: "/images/editorial/terra-kulture-live.webp",
    author: "Cameron Edy",
    credit: "https://commons.wikimedia.org/wiki/File:230128-N-DK722-2016_-_NAVEUR-NAVAF_Band_performs_at_Terra_Kulture_Hall_in_Lagos.jpg",
  },
  {
    name: "Johnson Jakande Tinubu Park",
    area: "Ikeja",
    kind: "Outdoor hangout",
    image: "/images/editorial/jjt-park-ikeja.webp",
    author: "ReoMartins",
    credit: "https://commons.wikimedia.org/wiki/File:Johnson_Jakande_Tinubu_Park_34.jpg",
  },
] as const;

export function exploreUrl(filters?: { q?: string; area?: string; category?: string }) {
  const query = new URLSearchParams();
  if (filters?.q) query.set("q", filters.q);
  if (filters?.area) query.set("area", filters.area);
  if (filters?.category) query.set("category", filters.category);
  return query.size ? `/app/explore?${query}` : "/app/explore";
}
