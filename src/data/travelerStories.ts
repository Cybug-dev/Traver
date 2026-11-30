import type { destinations } from "./destinations";

type TravelerStory = {
  id: string;
  destinationId: (typeof destinations)[number]["id"];
  region: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  paragraphs: readonly string[];
};

export const travelerStories: readonly [TravelerStory, ...TravelerStory[]] = [
  {
    id: "before-the-balloons-rise",
    destinationId: "cappadocia",
    region: "Cappadocia, Türkiye",
    title: "Before the balloons rise",
    summary: "An early morning among the valleys, with time to watch the landscape change.",
    image: "/images/hero/balloon-landscape.webp",
    imageAlt: "A hot-air balloon lifting above the rocky landscape of Cappadocia",
    paragraphs: [
      "The first reason to go out early is the light. In Cappadocia, a valley that looked like one solid shape in the dark starts to show its layers as the sun comes over the ridge. If the balloons are flying, you can watch them lift one at a time until the sky looks much bigger than it did a minute ago.",
      "Pick an overlook you can reach comfortably in the dark and bring something warm to wear. There is no need to chase the balloons to make the morning count. Staying in one spot gives you time to see the shadows shorten and the footpaths come into view.",
      "Later, take those same valleys at walking pace. A trail that looked short from above can fill a morning with stops. Leave enough time to get back for lunch without having to hurry the last stretch.",
    ],
  },
  {
    id: "where-the-wind-goes",
    destinationId: "patagonia",
    region: "Patagonia, Chile",
    title: "Where the wind goes",
    summary: "A lakeside walk in Patagonia with the day left open to the weather.",
    image: "/images/editorial/patagonia.webp",
    imageAlt: "The peaks of Torres del Paine above a blue lake at sunset",
    paragraphs: [
      "A lakeshore in Patagonia can set the pace for a whole day. When the clouds drop, the nearest grass and stones become the view. When the clouds lift again, the ridgeline can suddenly make the same path feel much smaller.",
      "Pick a walk with a comfortable turnaround point and pack a layer you can reach without unpacking your bag. Check conditions with park staff before taking a longer trail. If the wind changes your plans, an extra hour near the water is still time well spent.",
      "Give yourself a little time at the end to look back at the route. What looked like a short bend in the shore may be the part you remember most clearly.",
    ],
  },
  {
    id: "a-day-without-a-clock",
    destinationId: "maldives",
    region: "Maldives",
    title: "A day without a clock",
    summary: "A quieter island itinerary, starting with the simple pleasure of getting to the water.",
    image: "/images/hero/overwater-boardwalk.webp",
    imageAlt: "A boardwalk stretching between overwater bungalows in the Maldives",
    paragraphs: [
      "Start by finding a good place to get to the water. Ask locally about safe swimming and snorkeling conditions, then give yourself a stretch of time with no onward plans. A short walk to the jetty and a long lunch can be enough to anchor the day.",
      "Leave a different kind of room in the schedule on arrival day. Boats and flights can make an island transfer longer than it looks on a map. Confirm the route with your accommodation and save the things you most want to do for a day when you are already there.",
      "When the light changes, take one more walk along the same shore. The view you passed in a hurry in the morning may be just where you want to end the day.",
    ],
  },
];
