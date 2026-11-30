export const destinations = [
  {
    id: "patagonia",
    name: "Patagonia",
    region: "Southern Chile",
    setting: "Mountain country",
    image: "/images/editorial/patagonia.webp",
    position: "65% 49%",
    description: "Follow the lakeshore through wind-shaped grasslands and watch granite peaks come into view. Leave room in the day for the weather to change.",
    ideas: [
      { title: "Make the peaks your first stop", copy: "Start near Lago Pehoé for views across the water toward the Paine Massif. On a clear morning, linger long enough to see the light move across the peaks." },
      { title: "Leave room for the wind", copy: "Bring layers and have a shorter lakeside walk in mind. Ask about trail conditions before you commit to a longer route." },
    ],
  },
  {
    id: "cappadocia",
    name: "Cappadocia",
    region: "Central Türkiye",
    setting: "Desert valleys",
    image: "/images/hero/balloon-landscape.webp",
    position: "50% 57%",
    description: "Start before sunrise, when balloons rise over the valleys. Spend the rest of the day on foot among the region’s rock-cut villages and trails.",
    ideas: [
      { title: "Set the alarm for sunrise", copy: "Start with a valley overlook. If weather keeps the balloons grounded, the ridgelines and changing light still make the early start worthwhile." },
      { title: "Spend the afternoon on foot", copy: "Choose one trail near Göreme and give yourself time to explore the rock formations. Pack water and shade for the stretches out in the open." },
    ],
  },
  {
    id: "maldives",
    name: "Maldives",
    region: "Indian Ocean",
    setting: "Island escapes",
    image: "/images/hero/overwater-boardwalk.webp",
    position: "50% 60%",
    description: "Trade the road for a boardwalk, then head for the water. An unhurried morning with a snorkel and a long lunch can be a whole itinerary.",
    ideas: [
      { title: "Choose an island before the itinerary", copy: "Think about whether you want a quiet beach, time on the water, or a walkable village. Keep that priority in mind when you compare places to stay." },
      { title: "Give the first day to arrivals", copy: "Confirm the onward boat or flight with your accommodation and leave time for the transfer. Save a swim or a sunset walk for when you have settled in." },
    ],
  },
] as const;
