import type { AppIconName } from "./AppIcon";

const tourKey = "wakaday.productTour.v1";

export type TourOutcome = "dismissed" | "completed";
type TourStep = {
  title: string;
  description: string;
  route?: string;
  target?: string;
  icon?: AppIconName;
  area?: string;
  missingTargetCopy?: string;
  closing?: string;
};

export const productTourSteps: readonly TourStep[] = [
  {
    title: "Your next outing starts here.",
    description: "Not sure where to go? Wakaday helps you find great places and make better plans.",
  },
  {
    route: "/app",
    target: "home-occasion",
    icon: "compass",
    area: "Home",
    title: "Find your kind of outing",
    description: "Planning a date, picnic, or hangout? Pick what you’re in the mood for. Choose an area if you’d like to narrow the ideas down.",
  },
  {
    route: "/app/explore",
    target: "explore-discovery",
    icon: "search",
    area: "Explore",
    title: "Discover places",
    description: "In Explore, browse places by occasion or use Filters to narrow your search by area and category.",
  },
  {
    route: "/app/explore",
    target: "save-controls",
    icon: "bookmark",
    area: "Explore",
    title: "Save places for later",
    description: "Use the bookmark for places you want to visit and the heart for favorites. You can use either one or both.",
    missingTargetCopy: "When a place card appears, look for the bookmark and heart beside its photo.",
  },
  {
    route: "/app/plan",
    target: "plan-date",
    icon: "calendar",
    area: "Plan",
    title: "Plan an outing",
    description: "Start with the Date field under Outing details. Then add places to visit and use the checklist or budget to organise the rest.",
  },
  {
    route: "/app/saved",
    target: "saved-collections",
    icon: "heart",
    area: "Saved",
    title: "Your saved collection",
    description: "Your saved places live here. Search, sort, and revisit your favorites whenever you want.",
    closing: "You’re all set! Ready to plan your next Wakaday?",
  },
];

export function readTourOutcome(): TourOutcome | null {
  try {
    const value = localStorage.getItem(tourKey);
    if (value === "dismissed" || value === "completed") return value;
  } catch {
    // The app still remembers the decision for the current visit.
  }
  return null;
}

export function writeTourOutcome(outcome: TourOutcome) {
  try {
    localStorage.setItem(tourKey, outcome);
  } catch {
    // Browser storage is optional for guest sessions.
  }
}
