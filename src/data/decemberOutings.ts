const seasonStart = Date.parse("2026-12-01T00:00:00+01:00");
const seasonEnd = Date.parse("2027-01-01T00:00:00+01:00");

const decemberOutings = [
  {
    name: "Evergreen Christmas World",
    venue: "Wonderland, Ikoyi",
    search: "Wonderland Fantasy Land 42 Alfred Rewane Ikoyi",
    dates: "12 Dec 2026 – 8 Jan 2027",
    hideAt: "2027-01-09T00:00:00+01:00",
    description: "Take the family for Christmas lights, Santa’s grotto, or a movie outdoors. Check the schedule for what’s on the day you pick.",
    details: "https://sprinkleandsparkleluxe.com/evergreen-christmas-world",
    photo: {
      src: "https://connectciti-uploads.lon1.cdn.digitaloceanspaces.com/listing-uploads/gallery/2024/12/20181213_174150.jpg",
      alt: "Christmas decorations outside Fantasy Land in Ikoyi",
      caption: "Fantasy Land, Ikoyi · Archive photo",
      width: 680,
      height: 510,
    },
  },
  {
    name: "Christmas Wonder Week",
    venue: "The Atrium Lagos, Ikeja",
    search: "The Atrium Lagos Omole Phase 1",
    dates: "Selected days, 14 Dec 2026 – 8 Jan 2027",
    hideAt: "2027-01-09T00:00:00+01:00",
    description: "KidzPaint has a holiday camp with gingerbread houses, painted stockings, and other crafts. Pick an Ikeja session that suits your child.",
    details: "https://kidzpaint.company/christmas-camp-lagos",
    photo: {
      src: "https://www.crystalbeds.com.ng/images/960x490/atrium-0201.jpg",
      alt: "Reception and seating in the Atrium Lagos lobby",
      caption: "The Atrium Lagos lobby",
      width: 960,
      height: 490,
    },
  },
  {
    name: "Lagos feat. Paris",
    venue: "J. Randle Centre, Onikan",
    search: "J. Randle Centre Onikan",
    dates: "11 Dec 2026 · 7 pm",
    hideAt: "2026-12-12T00:00:00+01:00",
    description: "An open-air night of live music with Adekunle Gold and Tayc. Make it a date or get a few friends together.",
    details: "https://www.jrandlecentre.com/event/lagos-feat-paris/",
    photo: {
      src: "/images/editorial/j-randle-centre.webp",
      alt: "Exterior of the J. Randle Centre in Onikan",
      caption: "J. Randle Centre, Onikan",
      width: 1680,
      height: 944,
    },
  },
] as const;

export function upcomingDecemberOutings(now = Date.now()) {
  if (now < seasonStart || now >= seasonEnd) return [];
  return decemberOutings.filter(({ hideAt }) => now < Date.parse(hideAt));
}

export function nextDecemberOutingUpdate(now: number) {
  if (now < seasonStart) return seasonStart;
  if (now >= seasonEnd) return null;
  const expiries = decemberOutings.map(({ hideAt }) => Date.parse(hideAt)).filter((expiry) => expiry > now);
  return Math.min(seasonEnd, ...expiries);
}
