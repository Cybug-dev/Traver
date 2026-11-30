import { useState, type FormEvent } from "react";
import { destinations } from "../../data/destinations";
import { DestinationPicker, TravelDatePicker, travelDateFormat, TripPickerDialog } from "./TripPickers";

type TripSearchFormProps = {
  location: string;
  onLocationChange: (location: string) => void;
  onExplore: (destinationIndex: number) => void;
};

export default function TripSearchForm({ location, onLocationChange, onExplore }: TripSearchFormProps) {
  const [date, setDate] = useState("");
  const [picker, setPicker] = useState<"destination" | "date" | null>(null);
  const [draft, setDraft] = useState<{ location: string; date: string }>();

  const formattedDate = date ? travelDateFormat.format(new Date(`${date}T00:00:00Z`)) : "";
  const visibleDraft = draft?.location === location && draft.date === date ? draft : undefined;
  const matchIndex = visibleDraft
    ? destinations.findIndex((place) => place.name.toLowerCase() === visibleDraft.location.toLowerCase())
    : -1;
  const match = destinations[matchIndex];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!location) setPicker("destination");
    else if (!date) setPicker("date");
    else setDraft({ location, date });
  }

  return (
    <section aria-labelledby="planner-heading" className="planner-wrap page-shell" id="trip-search">
      <form className="planner" onSubmit={handleSubmit}>
        <div className="planner-heading">
          <span className="section-kicker">The trip planner</span>
          <h2 id="planner-heading">Where to?</h2>
        </div>
        <button
          aria-expanded={picker === "destination"}
          aria-haspopup="dialog"
          className="planner-field"
          onClick={() => setPicker("destination")}
          type="button"
        >
          <span className="planner-field-label">Destination</span>
          <span className={location ? "planner-field-value" : "planner-field-value planner-placeholder"}>
            {location || "Search places"}
          </span>
          <span aria-hidden="true" className="planner-field-icon search-icon" />
        </button>
        <button
          aria-expanded={picker === "date"}
          aria-haspopup="dialog"
          className="planner-field"
          onClick={() => setPicker("date")}
          type="button"
        >
          <span className="planner-field-label">Travel date</span>
          <span className={date ? "planner-field-value" : "planner-field-value planner-placeholder"}>
            {formattedDate || "Choose a date"}
          </span>
          <span aria-hidden="true" className="planner-field-icon date-icon" />
        </button>
        <button className="pill-button dark-button planner-button" type="submit">
          Plan my trip <span aria-hidden="true" className="diagonal-arrow" />
        </button>
      </form>
      {picker && (
        <TripPickerDialog title={picker === "destination" ? "Find your destination" : "Choose a travel date"} onClose={() => setPicker(null)}>
          {(close) => picker === "destination" ? (
            <DestinationPicker onSelect={(name) => { onLocationChange(name); setDraft(undefined); close(); }} />
          ) : (
            <TravelDatePicker value={date} onSelect={(value) => { setDate(value); setDraft(undefined); close(); }} />
          )}
        </TripPickerDialog>
      )}
      <div aria-live="polite" className="planner-result" role="status">
        {visibleDraft && (
          <div>
            <p><strong>Trip idea:</strong> {visibleDraft.location} on {formattedDate}. This is a draft itinerary, with no booking.</p>
            {match && (
              <a href="#destinations" onClick={() => onExplore(matchIndex)}>Read our {match.name} guide <span aria-hidden="true" className="diagonal-arrow" /></a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
