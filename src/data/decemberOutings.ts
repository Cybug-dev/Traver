const seasonStart = Date.parse("2026-12-01T00:00:00+01:00");

const decemberOutings = [
  {
    name: "Evergreen Christmas World",
    venue: "Wonderland, Ikoyi",
    search: "Wonderland 11 Bayo Kuku Road Ikoyi",
    dates: "12 Dec 2026 – 8 Jan 2027",
    hideAt: "2027-01-09T00:00:00+01:00",
    description: "Take the family for Christmas lights, Santa’s grotto, or a movie outdoors. Check the schedule for what’s on the day you pick.",
    details: "https://sprinkleandsparkleluxe.com/evergreen-christmas-world",
  },
  {
    name: "Christmas Wonder Week",
    venue: "The Atrium Lagos, Ikeja",
    search: "The Atrium Lagos Omole Phase 1",
    dates: "Selected days, 14 Dec 2026 – 8 Jan 2027",
    hideAt: "2027-01-09T00:00:00+01:00",
    description: "KidzPaint has a holiday camp with gingerbread houses, painted stockings, and other crafts. Pick an Ikeja session that suits your child.",
    details: "https://kidzpaint.company/christmas-camp-lagos",
  },
  {
    name: "Lagos feat. Paris",
    venue: "J. Randle Centre, Onikan",
    search: "J. Randle Centre Onikan",
    dates: "11 Dec 2026 · 7 pm",
    hideAt: "2026-12-12T00:00:00+01:00",
    description: "An open-air night of live music with Adekunle Gold and Tayc. Make it a date or get a few friends together.",
    details: "https://www.jrandlecentre.com/event/lagos-feat-paris/",
  },
] as const;

export function upcomingDecemberOutings(now = Date.now()) {
  if (now < seasonStart) return [];
  return decemberOutings.filter(({ hideAt }) => now < Date.parse(hideAt));
}
