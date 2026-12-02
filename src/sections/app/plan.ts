export type PlanStop = {
  name: string;
  area?: string;
  placeId?: string;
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
};

export const occasions = [
  { label: "Picnic", tasks: ["Pack snacks and water", "Bring a picnic mat"] },
  { label: "Date", tasks: ["Check if we need a reservation", "Share the meetup time"] },
  { label: "Hangout", tasks: ["Confirm who’s coming", "Agree on a meetup spot"] },
  { label: "Family day", tasks: ["Pack snacks and water", "Check what’s available for kids"] },
] as const;

export function formatPlanTime(time: string) {
  if (!time) return "";
  const hours = Number(time.slice(0, 2));
  return `${hours % 12 || 12}:${time.slice(3)} ${hours < 12 ? "AM" : "PM"}`;
}

export function stopKey(stop: PlanStop) {
  return stop.placeId ? `google:${stop.placeId}` : stop.name.toLowerCase();
}

export function addPlanStop(plan: PlanDraft, stop: PlanStop) {
  return plan.stops.some((item) => stopKey(item) === stopKey(stop))
    ? plan
    : { ...plan, stops: [...plan.stops, stop] };
}
