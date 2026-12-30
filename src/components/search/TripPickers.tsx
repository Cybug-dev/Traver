import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { destinations } from "../../data/destinations";
import { nigeriaStates, type NigeriaState } from "../../data/nigeria";

const placeSuggestions = [
  ...destinations.map(({ name, region }) => ({ name, region })),
  { name: "Ikeja", region: "Lagos" },
  { name: "Lekki", region: "Lagos" },
  { name: "Victoria Island", region: "Lagos" },
  ...nigeriaStates.map((name) => ({ name, region: "Nigeria" })),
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
        aria-label="Search for a place"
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
        placeholder="Try Nike Art Gallery"
        type="search"
        value={query}
      />
      <p className="picker-list-label">{search ? "Search results" : "Suggestions in Nigeria"}</p>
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
              <span><strong>Use “{customPlace}”</strong><small>Add a place in Nigeria</small></span>
              <span aria-hidden="true" className="diagonal-arrow" />
            </button>
          </li>
        )}
      </ul>
    </>
  );
}

export function StatePicker({ value, onSelect, includeAll = false }: {
  value: NigeriaState | "";
  onSelect: (state: NigeriaState | "") => void;
  includeAll?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const search = normalizeSearch(query);
  const stateLabel = (state: NigeriaState) => state === "Federal Capital Territory" ? "Abuja (FCT)" : state;
  const options = nigeriaStates.filter((state) => normalizeSearch(`${state} ${stateLabel(state)}`).includes(search));
  const label = value ? stateLabel(value) : includeAll ? "All Nigeria" : "Choose a state";

  return (
    <div className="setup-state-field">
      <span>State or territory</span>
      <button aria-expanded={open} aria-haspopup="dialog" aria-label={`State or territory: ${label}`} className="setup-state-trigger" onClick={() => {
        setQuery("");
        setOpen(true);
      }} type="button">
        <span>{label}</span>
        <svg aria-hidden="true" className="setup-state-chevron" fill="none" focusable="false" height="16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="16">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <TripPickerDialog title="Choose a state or territory" onClose={() => setOpen(false)}>
          {(close) => {
            function select(state: NigeriaState | "") {
              onSelect(state);
              close();
            }

            return (
              <>
                <input aria-label="Search states" autoComplete="off" className="picker-search" data-picker-focus onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  if (options.length === 1 && options[0]) select(options[0]);
                }} placeholder="Search states or Abuja" type="search" value={query} />
                {options.length || (includeAll && !search) ? (
                  <ul className="picker-destinations mt-3">
                    {includeAll && !search ? <li><button className="picker-destination" onClick={() => select("")} type="button">All Nigeria</button></li> : null}
                    {options.map((state) => <li key={state}><button aria-current={value === state ? "true" : undefined} className="picker-destination" onClick={() => select(state)} type="button">{stateLabel(state)}</button></li>)}
                  </ul>
                ) : <p className="mt-3" role="status">No states match that search.</p>}
              </>
            );
          }}
        </TripPickerDialog>
      ) : null}
    </div>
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
