import { chickenRepublic, freedomPark, jjtPark, nikeArtGallery, tamberma, type EditorialPhoto, type LagosDestination } from "./destinations";

type TravelerStory = {
  id: string;
  place: LagosDestination;
  title: string;
  summary: string;
  paragraphs: readonly string[];
  photo?: EditorialPhoto;
};

const alimoshoFoodRun: TravelerStory = {
  id: "a-food-run-in-alimosho",
  place: chickenRepublic,
  title: "A food run in Alimosho",
  summary: "Chicken and rice, shawarma, or pizza to share. Pick a spot around Shasha and Egbeda and keep it easy.",
  paragraphs: [
    "For a quick catch-up or a low-key food date, try Chicken Republic on Akowonjo Road or Shawarma Republic & Grills just off Shasha Road. Share the pin so everybody goes to the same branch.",
    "If the group wants pizza, look up Domino’s Pizza in Egbeda. Kilimanjaro Egbeda is another easy option for a meal. Check the current menu and prices, then pick whatever works for everyone.",
  ],
  photo: {
    image: "/images/editorial/pizza-night.webp",
    imageAlt: "A sliced pizza on a wooden table",
    position: "50% 55%",
    photoCaption: "Sample pizza",
  },
};

const ikejaParkDay: TravelerStory = {
  id: "a-park-day-in-ikeja",
  place: jjtPark,
  title: "A park day in Ikeja",
  summary: "Meet at JJT Park, get some air, and find a bite nearby if you feel like staying out.",
  paragraphs: [
    "If everyone wants to catch up somewhere outdoors, meet at Johnson Jakande Tinubu Park in Ikeja. Leave room for traffic and start with a walk when everyone arrives.",
    "Check the park rules before bringing food or making big group plans. You can always make a nearby spot your second stop for snacks or lunch.",
  ],
  photo: {
    image: "/images/editorial/jjt-park-flags.webp",
    imageAlt: "Flags around a plaza at Johnson Jakande Tinubu Park",
    position: "50% 48%",
  },
};

export const featuredStories = [alimoshoFoodRun, ikejaParkDay] as const;

export const travelerStories: readonly TravelerStory[] = [
  ...featuredStories,
  {
    id: "an-art-afternoon-in-lekki",
    place: nikeArtGallery,
    title: "An art afternoon in Lekki",
    summary: "Start at Nike Art Gallery, then find lunch nearby if you feel like staying out.",
    paragraphs: [
      "If everyone’s throwing ideas into the group chat, try picking just one main stop. Nike Art Gallery is a good place to start. Give yourselves time to look around, then compare which pieces you’d put in your living room.",
      "Once you’ve had your fill of art, find a spot to eat nearby. Pick somewhere that works for everyone’s budget and leave the rest of the afternoon open.",
    ],
  },
  {
    id: "an-afternoon-at-freedom-park",
    place: freedomPark,
    title: "An afternoon at Freedom Park",
    summary: "A Lagos Island walk, with room for a show if there’s one on.",
    paragraphs: [
      "Set a time to meet at Freedom Park and give yourself room for the drive. Once you’re in, take a walk through the gardens and see what catches your eye.",
      "If you’re going for a show, check the event time and ticket details first. On a quieter day, a walk and a bite nearby can be the whole plan.",
    ],
  },
  {
    id: "dinner-on-victoria-island",
    place: tamberma,
    title: "Dinner on Victoria Island",
    summary: "A simple plan for a catch-up dinner where everyone knows what to expect.",
    paragraphs: [
      "Start with the headcount. Once you know who’s coming, share the menu and agree on roughly what everyone’s comfortable spending. Leave room for drinks, rides, and anything you might order for the table.",
      "Check with Tamberma about a table, drop the map pin in the group chat, and settle on a time that gives everyone a chance to get there.",
    ],
  },
];
