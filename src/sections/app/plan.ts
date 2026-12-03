import { mockPlaces, type MockPlace } from "../../data/mockPlaces";
import type { PlaceCredit, PlacePhoto, PlaceSummary } from "../explore/places";

export type PlanStop = {
  name: string;
  area?: string;
  placeId?: string;
  source?: "geoapify";
  photo?: PlacePhoto;
  attributions?: PlaceCredit[];
};

export function planStopFromPlace(place: MockPlace | PlaceSummary): PlanStop {
  const stop: PlanStop = { name: place.name, ...(place.address ? { area: place.address } : {}) };
  if (!("source" in place)) return stop;

  const photo = place.photos?.[0];
  return {
    ...stop,
    placeId: place.id,
    ...(place.source === "geoapify" ? { source: place.source } : {}),
    ...(photo ? { photo } : {}),
    ...(place.attributions ? { attributions: place.attributions } : {}),
  };
}

export function planStopGuide(stop: PlanStop) {
  if (stop.placeId) return undefined;
  const name = stop.name.toLowerCase();
  return mockPlaces.find((place) => name === place.name.toLowerCase() || name === place.aliases?.toLowerCase());
}

const budgetCategories = [
  { id: "transport", label: "Transport" },
  { id: "food", label: "Food and drinks" },
  { id: "entry", label: "Entry fees" },
  { id: "stay", label: "Accommodation" },
  { id: "extras", label: "Extras" },
] as const;

type BudgetCategory = typeof budgetCategories[number]["id"];
export type BudgetEstimate = { low: string; high: string };
type AmountRange = { low: number; high: number };
type PlanBudget = {
  estimates: Partial<Record<BudgetCategory, BudgetEstimate>>;
  splitEvenly: boolean;
};

export type PlanDraft = {
  title: string;
  occasion: string;
  date: string;
  time: string;
  groupSize: number;
  stops: PlanStop[];
  notes: string;
  checklist: { text: string; done: boolean }[];
  budget: PlanBudget;
};

export const initialPlan: PlanDraft = {
  title: "",
  occasion: "",
  date: "",
  time: "",
  groupSize: 1,
  stops: [],
  notes: "",
  checklist: [],
  budget: { estimates: {}, splitEvenly: false },
};

export function planHandoffHref(location: string, date: string) {
  return `/app/plan#${new URLSearchParams({ place: location.trim(), date })}`;
}

export function readPlanHandoff(hash: string): PlanDraft | null {
  const params = new URLSearchParams(hash.slice(1));
  const place = params.get("place")?.trim() ?? "";
  const date = params.get("date") ?? "";
  if (!place || place.length > 80 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;

  return { ...initialPlan, date, stops: [{ name: place }] };
}

export const occasions = [
  { label: "Picnic", tasks: ["Pack snacks and water", "Bring a picnic mat"] },
  { label: "Date", tasks: ["Check if we need a reservation", "Share the meetup time"] },
  { label: "Hangout", tasks: ["Confirm who’s coming", "Agree on a meetup spot"] },
  { label: "Family day", tasks: ["Pack snacks and water", "Check what’s available for kids"] },
  { label: "Birthday", tasks: ["Confirm the guest count", "Check if we need a reservation"] },
  { label: "Solo day", tasks: ["Check transport for the way home", "Check if I need a ticket"] },
] as const;

export function formatPlanTime(time: string) {
  if (!time) return "";
  const hours = Number(time.slice(0, 2));
  return `${hours % 12 || 12}:${time.slice(3)} ${hours < 12 ? "AM" : "PM"}`;
}

export function stopKey(stop: PlanStop) {
  return stop.placeId ? `${stop.source ?? "google"}:${stop.placeId}` : planStopGuide(stop)?.id ?? stop.name.toLowerCase();
}

export function stopDirectionsUrl(stop: PlanStop) {
  const params = new URLSearchParams({
    api: "1",
    destination: stop.area?.toLowerCase().includes(stop.name.toLowerCase()) ? stop.area : [stop.name, stop.area].filter(Boolean).join(", "),
  });
  if (stop.placeId && stop.source !== "geoapify") params.set("destination_place_id", stop.placeId);
  return `https://www.google.com/maps/dir/?${params}`;
}

export function addPlanStop(plan: PlanDraft, stop: PlanStop) {
  return plan.stops.some((item) => stopKey(item) === stopKey(stop))
    ? plan
    : { ...plan, stops: [...plan.stops, stop] };
}

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", trailingZeroDisplay: "stripIfInteger" });

function readKobo(value: string) {
  const text = value.trim();
  if (!text) return null;
  if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return NaN;
  const [whole, fraction = ""] = text.replaceAll(",", "").split(".");
  const kobo = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(kobo) && kobo <= Number.MAX_SAFE_INTEGER / budgetCategories.length ? kobo : NaN;
}

export function summarizeBudget(estimates: PlanBudget["estimates"]) {
  const categories = budgetCategories.map(({ id, label }) => {
    const { low = "", high = "" } = estimates[id] ?? {};
    const minimum = readKobo(low);
    const maximum = readKobo(high);
    const lowError = Number.isNaN(minimum) ? "Enter a naira amount with up to two decimal places." : "";
    let highError = Number.isNaN(maximum) ? "Enter a naira amount with up to two decimal places." : "";
    if (!highError && maximum !== null) {
      if (minimum === null) highError = "Enter a low estimate first.";
      else if (maximum < minimum) highError = "Enter an amount at or above the low estimate.";
    }
    const range = minimum !== null && !lowError && !highError ? { low: minimum, high: maximum ?? minimum } : null;
    return { id, label, low, high, lowError, highError, range };
  });

  let total: AmountRange | null = null;
  let unpriced = 0;
  let invalid = 0;
  for (const { range, lowError, highError } of categories) {
    if (range) {
      total ??= { low: 0, high: 0 };
      total.low += range.low;
      total.high += range.high;
    } else if (lowError || highError) invalid += 1;
    else unpriced += 1;
  }
  const status = [
    unpriced ? `${unpriced} ${unpriced === 1 ? "cost" : "costs"} unpriced` : "",
    invalid ? `${invalid} ${invalid === 1 ? "estimate" : "estimates"} to check` : "",
  ].filter(Boolean).join(" · ");
  return { categories, total, status };
}

export function formatBudgetRange({ low, high }: AmountRange, people = 1) {
  const start = naira.format(Math.round(low / people) / 100);
  const end = naira.format(Math.round(high / people) / 100);
  return start === end ? start : `${start}–${end}`;
}
