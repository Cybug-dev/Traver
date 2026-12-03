import { useLayoutEffect, useRef, useState } from "react";
import { StatePicker } from "../../components/search/TripPickers";
import AppIcon from "../app/AppIcon";
import { categories, discoveryOccasions, exploreAreaLabel, type DiscoveryOccasion, type ExploreArea } from "./discovery";

export function OccasionChoices({ value, onChange, includeAny = false }: {
  value: DiscoveryOccasion | "";
  onChange: (occasion: DiscoveryOccasion | "") => void;
  includeAny?: boolean;
}) {
  return (
    <fieldset className="outing-occasions">
      <legend>What are you planning?</legend>
      {(includeAny ? [{ id: "", label: "Any occasion" } as const, ...discoveryOccasions] : discoveryOccasions).map(({ id, label }) => (
        <label key={id}>
          <input checked={value === id} className="sr-only" name="occasion" onChange={() => onChange(id)} type="radio" value={id} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function OutingFilters({ initialArea, category, onLocate, onApply, onClose }: {
  initialArea: ExploreArea;
  category?: string;
  onLocate: (refresh: boolean) => Promise<void>;
  onApply: (area: ExploreArea, category: string) => void;
  onClose: () => void;
}) {
  const [area, setArea] = useState(initialArea);
  const [selectedCategory, setSelectedCategory] = useState(category ?? "");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const hasCategoryFilter = category !== undefined;

  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    closeButton.current?.focus();
  }, []);

  async function useLocation() {
    setError("");
    setLocating(true);
    try {
      await onLocate(area.near);
      setArea({ state: "", area: "", near: true });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We couldn’t find your location. Pick an area below.");
    } finally {
      setLocating(false);
    }
  }

  return (
    <dialog aria-labelledby="outing-filters-title" className="app-dialog explore-filter-dialog" id="outing-filters" onClick={(event) => {
      if (event.target === event.currentTarget) dialog.current?.close();
    }} onClose={(event) => {
      if (event.target === event.currentTarget) onClose();
    }} ref={dialog}>
      <form className="explore-filter-form" onSubmit={(event) => {
        event.preventDefault();
        if (locating) return;
        onApply({ ...area, area: area.area.trim() }, selectedCategory);
        dialog.current?.close();
      }}>
        <div className="explore-filter-heading">
          <h2 className="app-section-title" id="outing-filters-title">{hasCategoryFilter ? "Filter places" : "Choose an area"}</h2>
          <button aria-label="Close filters" className="explore-filter-close" onClick={() => dialog.current?.close()} ref={closeButton} type="button"><AppIcon name="close" /></button>
        </div>
        <fieldset className="min-w-0" disabled={locating}>
          <div className="outing-location-row">
            <button className="pill-button accent-button" onClick={() => void useLocation()} type="button"><AppIcon name="pin" /> {area.near ? "Refresh my location" : "Use my location"}</button>
            <p aria-live="polite">{locating ? "Finding your location…" : exploreAreaLabel(area)}</p>
          </div>
          {error ? <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-800" role="alert">
            {error} You can also choose a state and town below.
            {window.self !== window.top ? <> <a className="font-bold underline" href={window.location.href} rel="noopener noreferrer" target="_blank">Open Wakaday in a new tab</a>.</> : null}
          </p> : null}
          <div className="app-setup-fields">
            <StatePicker includeAll onSelect={(state) => setArea({ state, area: "", near: false })} value={area.state} />
            <label>
              <span>Town or city (optional)</span>
              <input maxLength={80} onChange={(event) => setArea({ state: area.state, area: event.target.value, near: false })} placeholder="e.g. Ikeja" value={area.area} />
            </label>
          </div>
        </fieldset>
        {hasCategoryFilter ? (
          <fieldset className="explore-filter-options">
            <legend>Category</legend>
            {[{ id: "", label: "All categories" }, ...categories].map(({ id, label }) => (
              <label key={id}>
                <input checked={selectedCategory === id} className="sr-only" name="category" onChange={() => setSelectedCategory(id)} type="radio" value={id} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <button className="pill-button dark-button" disabled={locating} type="submit">{hasCategoryFilter ? "Apply filters" : "Use this area"}</button>
      </form>
    </dialog>
  );
}
