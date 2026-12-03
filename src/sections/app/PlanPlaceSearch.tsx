import { useRef, useState } from "react";
import { TripPickerDialog } from "../../components/search/TripPickers";
import { findMockPlaces } from "../../data/mockPlaces";
import { PhotoCredits, PlaceAttribution, PlacePicture } from "../explore/DiscoveryCards";
import { placesUrl, usePlaceRequest, type PlaceResults } from "../explore/places";
import AppIcon from "./AppIcon";
import { planStopFromPlace, planStopGuide, stopKey, type PlanStop } from "./plan";

export function PlanPlacePhoto({ stop, cover = false }: { stop: PlanStop; cover?: boolean }) {
  const image = planStopGuide(stop)?.gallery[0];
  if (cover && !image && !stop.photo) return null;

  const picture = stop.photo ? <PlacePicture name={cover ? stop.name : ""} photo={stop.photo} />
    : image ? <img alt={cover ? image.imageAlt : ""} decoding="async" loading="lazy" src={image.image} style={{ objectPosition: image.position }} />
    : <AppIcon name="pin" />;

  return cover ? (
    <figure className="plan-review-photo">
      {picture}
      <figcaption>
        {stop.name}
        {image?.photoCaption ? <small>{image.photoCaption}</small> : null}
      </figcaption>
    </figure>
  ) : <span aria-hidden="true" className="plan-place-thumbnail">{picture}</span>;
}

export default function PlanPlaceSearch({ continuing = false, hasStop, onSelect }: {
  continuing?: boolean;
  hasStop: (stop: PlanStop) => boolean;
  onSelect: (stop: PlanStop) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [requested, setRequested] = useState("");
  const name = query.trim();
  const searching = open && Boolean(requested) && requested === name;
  const live = usePlaceRequest<PlaceResults>(searching ? placesUrl({ q: requested }) : null);
  const liveStops = (live.data?.places ?? []).map(planStopFromPlace);
  const guides = findMockPlaces({ q: name, state: "", area: "", category: "" }).map(planStopFromPlace);
  const stops = [...liveStops, ...guides];
  const manualStop = { name };
  const exactMatch = stops.some((stop) => stop.name.toLowerCase() === name.toLowerCase())
    || Boolean(planStopGuide(manualStop));

  return (
    <>
      <button aria-expanded={open} aria-haspopup="dialog" className={continuing ? "pill-button dark-button plan-stop-action" : "plan-schedule-button"} onClick={() => setOpen(true)} ref={trigger} type="button">
        <AppIcon name={continuing ? "pin" : "search"} />
        {continuing ? "Add another stop" : <span><strong>Search or add a place</strong><span>Find a venue or enter an address</span></span>}
      </button>
      {open ? (
        <TripPickerDialog title="Add a place" onClose={() => {
          setOpen(false);
          setQuery("");
          setRequested("");
          trigger.current?.focus({ preventScroll: true });
        }}>
          {(close) => (
            <>
              <form className="plan-place-search-form" onSubmit={(event) => {
                event.preventDefault();
                if (name.length < 2 || live.loading) return;
                if (searching) live.retry();
                else setRequested(name);
              }}>
                <input aria-label="Search for a place" autoComplete="off" className="picker-search" data-picker-focus maxLength={120} onChange={(event) => setQuery(event.target.value)} placeholder="Try JJT Park or Nike Art Gallery" type="search" value={query} />
                <button className="plan-option" disabled={name.length < 2 || live.loading} type="submit">Search</button>
              </form>
              {live.loading ? <p className="picker-list-label" role="status">Searching for places…</p> : null}
              {live.error && live.code !== "not_configured" ? <p className="mt-3 text-sm" role="status">{live.error}</p> : null}
              {stops.length ? (
                <>
                  <p className="picker-list-label">{name ? "Matching places" : "Suggested places"}</p>
                  {liveStops.length ? <PlaceAttribution source="google" /> : null}
                  <ul className="picker-destinations" aria-label="Places">
                    {stops.map((stop) => {
                      const added = hasStop(stop);
                      const caption = planStopGuide(stop)?.gallery[0]?.photoCaption;
                      return (
                        <li key={stopKey(stop)}>
                          <button className="picker-destination plan-place-result" disabled={added} onClick={() => { onSelect(stop); close(); }} type="button">
                            <PlanPlacePhoto stop={stop} />
                            <span className="plan-place-result-copy">
                              <strong>{stop.name}</strong>
                              {stop.area ? <small>{stop.area}</small> : null}
                              {caption ? <small>{caption}</small> : null}
                              {added ? <small>Already in your plan</small> : null}
                            </span>
                            <AppIcon name="arrow" />
                          </button>
                          <PhotoCredits {...(stop.photo ? { photo: stop.photo } : {})} {...(stop.attributions ? { sources: stop.attributions } : {})} />
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : name && !live.loading && !live.error ? <p className="mt-3 text-sm" role="status">No matching places. You can add it by name below.</p> : null}
              {name && !exactMatch && !hasStop(manualStop) ? (
                <button className="picker-destination plan-place-result mt-2" onClick={() => { onSelect(manualStop); close(); }} type="button">
                  <PlanPlacePhoto stop={manualStop} />
                  <span className="plan-place-result-copy"><strong>Add “{name}” manually</strong><small>Use this name or address</small></span>
                  <AppIcon name="arrow" />
                </button>
              ) : null}
            </>
          )}
        </TripPickerDialog>
      ) : null}
    </>
  );
}
