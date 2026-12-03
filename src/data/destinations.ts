export type EditorialPhoto = {
  image: string;
  imageAlt: string;
  position: string;
  photoCaption?: string;
};

export type LagosDestination = EditorialPhoto & {
  id: string;
  name: string;
  region: string;
  setting: string;
  description: string;
  ideas: readonly { title: string; copy: string }[];
};

export const chickenRepublic: LagosDestination = {
  id: "chicken-republic-akowonjo",
  name: "Chicken Republic",
  region: "Akowonjo Road, Alimosho",
  setting: "Quick bite",
  image: "/images/editorial/chicken-and-jollof.webp",
  imageAlt: "A table with plates of jollof rice and chicken",
  position: "50% 72%",
  photoCaption: "Sample jollof and chicken",
  description: "Meet for a quick chicken-and-rice lunch on Akowonjo Road, near Shasha and Egbeda. This is an easy one when everyone just wants to eat and catch up.",
  ideas: [
    { title: "Pick an easy time to meet", copy: "Send the Akowonjo Road pin to whoever’s coming. If it’s a lunch break, keep the plan to one stop." },
    { title: "Decide what you feel like eating", copy: "Try Shawarma Republic & Grills off Shasha Road if you’re in the mood for shawarma, or look up Kilimanjaro in Egbeda for another quick meal." },
  ],
};

export const jjtPark: LagosDestination = {
  id: "jjt-park-ikeja",
  name: "JJT Park",
  region: "Ikeja",
  setting: "Park & hangout",
  image: "/images/editorial/jjt-park-ikeja.webp",
  imageAlt: "Walking paths and green space at Johnson Jakande Tinubu Park in Ikeja",
  position: "47% 50%",
  description: "Johnson Jakande Tinubu Park is a public green space in Ikeja. Go for a walk, find somewhere to sit, or meet up when the group wants fresh air.",
  ideas: [
    { title: "Give yourself an easy afternoon", copy: "Meet at the park entrance and take a walk at your own pace. Check the park rules before bringing food or planning anything for a big group." },
    { title: "Pick a nearby backup", copy: "If it looks like rain, choose a place to eat around Ikeja so you can still meet up." },
  ],
};

const classicDestinations = [
  {
    id: "nike-art-gallery",
    name: "Nike Art Gallery",
    region: "Lekki",
    setting: "Art & culture",
    image: "/images/editorial/nike-art-gallery.webp",
    imageAlt: "A row of sculptures outside Nike Art Gallery in Lekki",
    position: "48% 46%",
    description: "Take your time with the paintings, textiles, and sculptures. It’s an easy pick for a solo afternoon or a date in Lekki.",
    ideas: [
      { title: "Give yourself time to look around", copy: "Pick a floor to start with and take it at your own pace. If you’d like a tour or a workshop, ask the gallery what’s on before you go." },
      { title: "Make lunch the next stop", copy: "If you’re meeting a friend, pick a spot to eat nearby. That gives you somewhere to sit and compare what caught your eye." },
    ],
  },
  {
    id: "tamberma",
    name: "Tamberma",
    region: "Victoria Island",
    setting: "Food & drinks",
    image: "/images/editorial/tamberma-restaurant.webp",
    imageAlt: "The entrance to Tamberma Restaurant & Bar in Victoria Island",
    position: "50% 43%",
    description: "Pick Tamberma Restaurant & Bar when the plan is to catch up over food. It’s a spot to keep in mind for dinner or a birthday on Victoria Island.",
    ideas: [
      { title: "Check the menu together", copy: "Ask for the current menu and check options for anyone with dietary needs. A rough food and transport budget makes it easier for everyone to say yes." },
      { title: "Confirm the table", copy: "If you’re going with a group, contact the restaurant to check seating and whether to reserve a table." },
    ],
  },
  {
    id: "freedom-park",
    name: "Freedom Park",
    region: "Lagos Island",
    setting: "Open-air hangout",
    image: "/images/editorial/freedom-park.webp",
    imageAlt: "A paved path between trees at Freedom Park in Lagos",
    position: "50% 55%",
    description: "Go for a walk in the gardens or pick a day when there’s a show. Freedom Park is an easy starting point for an afternoon on Lagos Island.",
    ideas: [
      { title: "See what’s on", copy: "Check Freedom Park’s event calendar if you want music or a performance. Look up entry and ticket details for the day you pick." },
      { title: "Choose a meeting point", copy: "Send the entrance pin to whoever’s coming and leave some time for traffic. If rain is in the forecast, pick a nearby indoor backup." },
    ],
  },
] as const satisfies readonly LagosDestination[];

export const [nikeArtGallery, tamberma, freedomPark] = classicDestinations;
export const featuredDestinations = [chickenRepublic, jjtPark, freedomPark] as const;
export const destinations: readonly LagosDestination[] = [...featuredDestinations, nikeArtGallery, tamberma];

export const randleCentre = {
  id: "j-randle-centre",
  name: "J. Randle Centre",
  region: "Onikan, Lagos Island",
  image: "/images/editorial/j-randle-centre.webp",
  position: "47% 55%",
} as const;
