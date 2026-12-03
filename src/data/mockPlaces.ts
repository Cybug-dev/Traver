import { chickenRepublic, freedomPark, jjtPark, nikeArtGallery, randleCentre, tamberma, type EditorialPhoto, type LagosDestination } from "./destinations";

export type MockPlace = {
  id: string;
  name: string;
  address: string;
  category: string;
  categoryId: string;
  description: string;
  ideas: LagosDestination["ideas"];
  gallery: readonly EditorialPhoto[];
  aliases?: string;
};

function fromGuide(guide: LagosDestination, categoryId: string): MockPlace {
  return {
    id: `guide-${guide.id}`,
    name: guide.name,
    address: `${guide.region}, Lagos`,
    category: guide.setting,
    categoryId,
    description: guide.description,
    ideas: guide.ideas,
    gallery: [{ image: guide.image, imageAlt: guide.imageAlt, position: guide.position, ...(guide.photoCaption ? { photoCaption: guide.photoCaption } : {}) }],
  };
}

const park = fromGuide(jjtPark, "park");
const ikeja: MockPlace = {
  ...park,
  aliases: "Johnson Jakande Tinubu Park",
  gallery: [...park.gallery, {
    image: "/images/editorial/jjt-park-flags.webp",
    imageAlt: "Flagpoles and palms at JJT Park in Ikeja",
    position: "50% 50%",
  }],
};
const gallery = fromGuide(nikeArtGallery, "art_gallery");
const freedom = fromGuide(freedomPark, "park");
const chicken = fromGuide(chickenRepublic, "restaurant");
const restaurant = fromGuide(tamberma, "restaurant");
const culture: MockPlace = {
  id: `guide-${randleCentre.id}`,
  name: randleCentre.name,
  address: randleCentre.region,
  category: "Museum & culture",
  categoryId: "event_venue",
  description: "The J. Randle Centre in Onikan is dedicated to Yorùbá culture and history. It’s a good stop when you want to spend a little time with Lagos history.",
  ideas: [{ title: "Check the current exhibitions", copy: "Look up opening days and ticket details before you make the trip." }],
  gallery: [{ image: randleCentre.image, imageAlt: "The J. Randle Centre for Yorùbá Culture and History in Onikan", position: randleCentre.position }],
};
const resort: MockPlace = {
  id: "guide-la-campagne-tropicana",
  name: "La Campagne Tropicana",
  address: "Ibeju-Lekki, Lagos",
  category: "Beach resort",
  categoryId: "hotel",
  description: "A beach resort in Ibeju-Lekki for a day by the water or a longer stay. It suits a group that wants one destination for most of the day.",
  ideas: [{ title: "Decide between a day out and an overnight stay", copy: "Ask about day access, what’s included, and the last time for arrivals before you set off." }],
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
  description: "Take a break from the city at this nature reserve in Lekki. It’s a good pick for a walk and some fresh air.",
  ideas: [{ title: "Check access before setting out", copy: "Bring water and comfortable shoes. Ask about current trail and canopy-walk access before going." }],
  gallery: [{ image: "/images/editorial/lekki-conservation-centre.webp", imageAlt: "Wooded grounds at Lekki Conservation Centre", position: "50% 55%" }],
};

export const homePicks = [ikeja, conservation, resort];
export const homeCollections = [
  { id: "outdoors", title: "Step outside", description: "A little daylight and room to stretch your legs.", places: [freedom, conservation] },
  { id: "culture", title: "Art & culture", description: "Take your time with a gallery or museum visit.", places: [gallery, culture] },
  { id: "food", title: "Meet over food", description: "From a quick lunch to dinner with friends.", places: [chicken, restaurant] },
] as const;

export const mockPlaces = [gallery, resort, freedom, chicken, conservation, restaurant, ikeja, culture];

export const exploreCollections = [
  { id: "day-trips", title: "Make a day of it", description: "Give yourself time to explore these Lagos spots.", places: [resort, conservation, gallery] },
  { id: "short-outings", title: "A quick way out", description: "Easy stops for a free afternoon or a lunch break.", places: [ikeja, chicken, freedom] },
  { id: "island-stops", title: "On the island", description: "Go for an exhibition or meet up for dinner.", places: [culture, restaurant] },
] as const;

export function findMockPlaces({ q, state, area, category }: { q: string; state: string; area: string; category: string }) {
  if (state && state !== "Lagos") return [];
  return mockPlaces.filter((place) => {
    const text = [place.name, place.aliases, place.address, place.category].join(" ").toLowerCase();
    return (!area || place.address.toLowerCase().includes(area.toLowerCase()))
      && (!category || place.categoryId === category)
      && q.toLowerCase().split(/\s+/).every((word) => text.includes(word));
  });
}
