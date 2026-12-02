import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { destinations } from "../../data/destinations";

const countries = new Intl.DisplayNames(["en"], { type: "region" });
const placeSuggestions = [
  { name: "Lagos", region: "Lagos State, Nigeria" },
  { name: "Abuja", region: "Federal Capital Territory, Nigeria" },
  { name: "Calabar", region: "Cross River State, Nigeria" },
  { name: "Kano", region: "Kano State, Nigeria" },
  { name: "Accra", region: "Ghana" },
  { name: "Nairobi", region: "Kenya" },
  ...destinations.map(({ name, region }) => ({ name, region })),
  ...["NG", "GH", "KE", "ZA", "CL", "BR", "US", "CA", "GB", "FR", "IT", "PT", "JP", "TH", "NZ", "TR", "MV"].map(
    (code) => ({ name: countries.of(code) ?? code, region: "Country" }),
  ),
];

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function TripPickerDialog({ id, title, onClose, children }: {
  id?: string;
  title: string;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    element?.querySelector<HTMLElement>("[data-picker-focus]")?.focus();
  }, []);

  return (
    <dialog
      aria-labelledby="trip-picker-heading"
      className="trip-picker-dialog"
      id={id}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      onClose={onClose}
      ref={dialog}
    >
      <div className="trip-picker-sheet">
        <div className="trip-picker-heading">
          <h3 id="trip-picker-heading">{title}</h3>
          <button aria-label="Close picker" className="picker-icon-button" onClick={close} type="button">×</button>
        </div>
        {children(close)}
      </div>
    </dialog>
  );
}

export function DestinationPicker({ onSelect }: { onSelect: (name: string) => void }) {
  const [query, setQuery] = useState("");
  const search = normalizeSearch(query);
  const matches = search
    ? placeSuggestions.filter(({ name, region }) => normalizeSearch(`${name} ${region}`).includes(search))
    : placeSuggestions;
  const customPlace = query.trim();
  const canUseCustom = customPlace && !matches.some(({ name }) => normalizeSearch(name) === search);

  return (
    <>
      <input
        aria-label="Search cities or countries"
        autoComplete="off"
        className="picker-search"
        data-picker-focus
        maxLength={80}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          const exactMatch = matches.find(({ name }) => normalizeSearch(name) === search);
          if (exactMatch) onSelect(exactMatch.name);
          else if (matches.length === 1 && matches[0]) onSelect(matches[0].name);
          else if (customPlace) onSelect(customPlace);
        }}
        placeholder="Search cities or countries"
        type="search"
        value={query}
      />
      <p className="picker-list-label">{search ? "Search results" : "Suggested destinations"}</p>
      <ul className="picker-destinations">
        {matches.map(({ name, region }) => (
          <li key={name}>
            <button className="picker-destination" onClick={() => onSelect(name)} type="button">
              <span><strong>{name}</strong><small>{region}</small></span>
              <span aria-hidden="true" className="diagonal-arrow" />
            </button>
          </li>
        ))}
        {canUseCustom && (
          <li>
            <button className="picker-destination" onClick={() => onSelect(customPlace)} type="button">
              <span><strong>Use “{customPlace}”</strong><small>Custom destination</small></span>
              <span aria-hidden="true" className="diagonal-arrow" />
            </button>
          </li>
        )}
      </ul>
    </>
  );
}

const monthFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
export const travelDateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });
const weekdayNames = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function dayAt(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day));
}

function dayKey(day: Date) {
  return day.toISOString().slice(0, 10);
}

export function TravelDatePicker({ value, onSelect }: {
  value: string;
  onSelect: (value: string) => void;
}) {
  const today = new Date();
  const todayKey = dayKey(dayAt(today.getFullYear(), today.getMonth(), today.getDate()));
  const [activeDay, setActiveDay] = useState(() => new Date(`${value || todayKey}T00:00:00Z`));
  const dates = useRef<HTMLDivElement>(null);
  const focusActiveDay = useRef(false);
  const year = activeDay.getUTCFullYear();
  const month = activeDay.getUTCMonth();
  const firstWeekday = (dayAt(year, month, 1).getUTCDay() + 6) % 7;
  const daysInMonth = dayAt(year, month + 1, 0).getUTCDate();

  useLayoutEffect(() => {
    if (!focusActiveDay.current) return;
    focusActiveDay.current = false;
    dates.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [activeDay]);

  function shiftMonth(step: number) {
    const lastDay = dayAt(year, month + step + 1, 0).getUTCDate();
    return dayAt(year, month + step, Math.min(activeDay.getUTCDate(), lastDay));
  }

  function handleDayKeys(event: KeyboardEvent<HTMLButtonElement>) {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const shift = offsets[event.key];
    const nextDay = shift !== undefined
      ? dayAt(year, month, activeDay.getUTCDate() + shift)
      : event.key === "PageUp" ? shiftMonth(-1) : event.key === "PageDown" ? shiftMonth(1) : undefined;
    if (!nextDay) return;
    event.preventDefault();
    focusActiveDay.current = true;
    setActiveDay(nextDay);
  }

  return (
    <>
      <div className="calendar-toolbar">
        <button aria-label="Previous month" className="picker-icon-button" onClick={() => setActiveDay(shiftMonth(-1))} type="button">←</button>
        <strong aria-live="polite" id="calendar-month">{monthFormat.format(activeDay)}</strong>
        <button aria-label="Next month" className="picker-icon-button" onClick={() => setActiveDay(shiftMonth(1))} type="button">→</button>
      </div>
      <div aria-hidden="true" className="calendar-grid calendar-weekdays">
        {weekdayNames.map((day) => <span key={day}>{day}</span>)}
      </div>
      <div aria-labelledby="calendar-month" className="calendar-grid" ref={dates} role="group">
        {Array.from({ length: firstWeekday }, (_, index) => <span aria-hidden="true" key={`blank-${index}`} />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = dayAt(year, month, index + 1);
          const key = dayKey(day);
          const current = key === dayKey(activeDay);
          return (
            <button
              aria-current={key === todayKey ? "date" : undefined}
              aria-label={travelDateFormat.format(day)}
              aria-pressed={value === key}
              className="calendar-day"
              data-date={key}
              data-picker-focus={current || undefined}
              key={key}
              onClick={() => onSelect(key)}
              onKeyDown={handleDayKeys}
              tabIndex={current ? 0 : -1}
              type="button"
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <button className="calendar-today" onClick={() => onSelect(todayKey)} type="button">Choose today</button>
    </>
  );
}
