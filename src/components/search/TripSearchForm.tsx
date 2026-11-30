import { useState, type FormEvent } from "react";
import { destinations } from "../../data/destinations";

const tripDateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

type TripSearchFormProps = {
  location: string;
  onLocationChange: (location: string) => void;
  onExplore: (destinationIndex: number) => void;
};

export default function TripSearchForm({ location, onLocationChange, onExplore }: TripSearchFormProps) {
  const [date, setDate] = useState("");
  const [draft, setDraft] = useState<{ location: string; date: string; formattedDate: string }>();

  const visibleDraft = draft?.location === location && draft.date === date ? draft : undefined;
  const matchIndex = visibleDraft
    ? destinations.findIndex((place) => place.name.toLowerCase() === visibleDraft.location.trim().toLowerCase())
    : -1;
  const match = destinations[matchIndex];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsedDate = form.querySelector<HTMLInputElement>("#travel-date")?.valueAsDate;
    if (!parsedDate) return;
    setDraft({ location, date, formattedDate: tripDateFormat.format(parsedDate) });
  }

  return (
    <section aria-labelledby="planner-heading" className="planner-wrap page-shell" id="trip-search">
      <form className="planner" onSubmit={handleSubmit}>
        <div className="planner-heading">
          <span className="section-kicker">The trip planner</span>
          <h2 id="planner-heading">Where to?</h2>
        </div>
        <label className="planner-field">
          <span>Destination</span>
          <input
            autoComplete="off"
            id="trip-location"
            name="location"
            onChange={(event) => { onLocationChange(event.target.value); setDraft(undefined); }}
            maxLength={80}
            pattern=".*\S.*"
            placeholder="e.g. Patagonia"
            required
            type="text"
            value={location}
          />
        </label>
        <label className="planner-field">
          <span>Travel date</span>
          <input
            id="travel-date"
            name="date"
            onChange={(event) => { setDate(event.target.value); setDraft(undefined); }}
            required
            type="date"
            value={date}
          />
        </label>
        <button className="pill-button dark-button planner-button" type="submit">
          Plan my trip <span aria-hidden="true" className="diagonal-arrow" />
        </button>
      </form>
      <div aria-live="polite" className="planner-result" role="status">
        {visibleDraft && (
          <div>
            <p><strong>Trip idea:</strong> {visibleDraft.location.trim()} on {visibleDraft.formattedDate}. This is a draft itinerary, with no booking.</p>
            {match && (
              <a href="#destinations" onClick={() => onExplore(matchIndex)}>Read our {match.name} guide <span aria-hidden="true" className="diagonal-arrow" /></a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
