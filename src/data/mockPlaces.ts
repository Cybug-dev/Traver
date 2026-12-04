import { chickenRepublic, freedomPark, jjtPark, nikeArtGallery, randleCentre, tamberma, type EditorialPhoto, type LagosDestination } from "./destinations";
import type { DiscoveryOccasion, ExploreFilters } from "../sections/explore/discovery";

export type MockPlace = {
  id: string;
  name: string;
  address: string;
  category: string;
  categoryId: string;
  description: string;
  visitTip?: string;
  gallery: readonly EditorialPhoto[];
  aliases?: string;
};

function fromGuide(guide: LagosDestination, categoryId: string, visitTip?: string): MockPlace {
  return {
    id: `guide-${guide.id}`,
    name: guide.name,
    address: `${guide.region}, Lagos`,
    category: guide.setting,
    categoryId,
    description: guide.description,
    ...(visitTip ? { visitTip } : {}),
    gallery: [{ image: guide.image, imageAlt: guide.imageAlt, position: guide.position, ...(guide.photoCaption ? { photoCaption: guide.photoCaption } : {}) }],
  };
}

const park = fromGuide(jjtPark, "park", "Check the park’s rules before bringing food or organising a group gathering.");
const ikeja: MockPlace = {
  ...park,
  aliases: "Johnson Jakande Tinubu Park",
  gallery: [...park.gallery, {
    image: "/images/editorial/jjt-park-flags.webp",
    imageAlt: "Flagpoles and palms at JJT Park in Ikeja",
    position: "50% 50%",
  }],
};
const gallery = fromGuide(nikeArtGallery, "art_gallery", "Ask the gallery whether tours or workshops are running on the day you visit.");
const freedom = fromGuide(freedomPark, "park", "Check Freedom Park’s event calendar if you’re going for a show. Entry and tickets can depend on the event.");
const chicken = fromGuide(chickenRepublic, "restaurant");
const restaurant = fromGuide(tamberma, "restaurant");
const culture: MockPlace = {
  id: `guide-${randleCentre.id}`,
  name: randleCentre.name,
  address: randleCentre.region,
  category: "Museum & culture",
  categoryId: "art_gallery",
  description: "The J. Randle Centre in Onikan is dedicated to Yorùbá culture and history.",
  gallery: [{ image: randleCentre.image, imageAlt: "The J. Randle Centre for Yorùbá Culture and History in Onikan", position: randleCentre.position }],
};
const resort: MockPlace = {
  id: "guide-la-campagne-tropicana",
  name: "La Campagne Tropicana",
  address: "Ibeju-Lekki, Lagos",
  category: "Beach resort",
  categoryId: "hotel",
  description: "A beach resort in Ibeju-Lekki for a day by the water or a longer stay.",
  visitTip: "If you’re going for the day, ask the resort what day access includes.",
  gallery: [
    { image: "/images/editorial/la-campagne-tropicana-beach.webp", imageAlt: "Beach at La Campagne Tropicana", position: "50% 50%" },
    { image: "/images/editorial/la-campagne-tropicana-grounds.webp", imageAlt: "Resort grounds at La Campagne Tropicana", position: "50% 50%" },
  ],
};
const conservation: MockPlace = {
  id: "guide-lekki-conservation-centre",
  name: "Lekki Conservation Centre",
  address: "Lekki, Lagos",
  category: "Nature reserve",
  categoryId: "park",
  description: "A nature reserve in Lekki for a walk away from the city streets.",
  visitTip: "Ask whether the trails and canopy walk are open before you visit.",
  gallery: [{ image: "/images/editorial/lekki-conservation-centre.webp", imageAlt: "Wooded grounds at Lekki Conservation Centre", position: "50% 55%" }],
};

export const ekoHotel: MockPlace = {
  id: "guide-eko-hotels-and-suites",
  name: "Eko Hotels & Suites",
  address: "Victoria Island, Lagos",
  category: "Hotel",
  categoryId: "hotel",
  description: "A Victoria Island hotel for dinner with friends or an overnight stay.",
  visitTip: "Check dining hours and whether you need a reservation before heading over.",
  gallery: [{
    image: "/images/editorial/eko-hotels-and-suites.webp",
    imageAlt: "Exterior of Eko Hotels & Suites on Victoria Island",
    position: "50% 50%",
    photoCaption: "Kaizenify via Wikimedia Commons · CC BY-SA 4.0",
  }],
};

export const homePicks = [ikeja, conservation, resort];
export const homeCollections = [
  { id: "outdoors", title: "Step outside", description: "A little daylight and room to stretch your legs.", places: [freedom, conservation] },
  { id: "culture", title: "Art & culture", description: "Take your time with a gallery or museum visit.", places: [gallery, culture] },
  { id: "food", title: "Meet over food", description: "From a quick lunch to dinner with friends.", places: [chicken, restaurant] },
] as const;

export const mockPlaces = [gallery, resort, freedom, chicken, conservation, restaurant, ikeja, culture, ekoHotel];

export const exploreCollections = [
  { id: "day-trips", title: "Make a day of it", description: "Give yourself time to explore these Lagos spots.", places: [resort, conservation, gallery] },
  { id: "short-outings", title: "A quick way out", description: "Easy stops for a free afternoon or a lunch break.", places: [ikeja, chicken, freedom] },
  { id: "island-stops", title: "On the island", description: "Go for an exhibition or meet up for dinner.", places: [culture, restaurant] },
] as const;

const occasionGuides: Record<DiscoveryOccasion, readonly { place: MockPlace; note?: string }[]> = {
  date: [{ place: restaurant, note: "Dinner and drinks in Victoria Island." }],
  picnic: [
    { place: ikeja, note: "Outdoor meetup with a food court. Check the rules if you’re bringing food." },
    { place: resort, note: "The resort offers beach picnics through its day pass. Ask what’s included." },
  ],
  family: [
    { place: ikeja, note: "A children’s playground and food court in the same park." },
    { place: conservation, note: "Nature trails and space to take a break in the Family Park." },
    { place: culture, note: "Interactive Yorùbá exhibitions for a museum visit together." },
    { place: resort, note: "Beach time and games with a day pass." },
  ],
  hangout: [{ place: freedom }, { place: chicken }, { place: restaurant }, { place: ikeja }],
  birthday: [{ place: restaurant }, { place: resort }],
  solo: [{ place: gallery }, { place: conservation }, { place: culture }, { place: freedom }],
};

export function guideOccasionNote(id: string, occasion: DiscoveryOccasion | "") {
  return occasion ? occasionGuides[occasion].find(({ place }) => place.id === id)?.note ?? "" : "";
}

export function findMockPlaces({ q, state, area, category, occasion = "", near = false }: Pick<ExploreFilters, "q" | "state" | "area" | "category"> & { occasion?: DiscoveryOccasion | ""; near?: boolean }) {
  if (near || (state && state !== "Lagos")) return [];
  return (occasion ? occasionGuides[occasion].map(({ place }) => place) : mockPlaces).filter((place) => {
    const text = [place.name, place.aliases, place.address, place.category].join(" ").toLowerCase();
    return (!area || place.address.toLowerCase().includes(area.toLowerCase()))
      && (!category || place.categoryId === category)
      && q.toLowerCase().split(/\s+/).every((word) => text.includes(word));
  });
}
