import DecemberDiscovery from "../explore/DecemberDiscovery";
import { useLayoutEffect, useRef, useState } from "react";
import { homeCollections, homePicks } from "../../data/mockPlaces";
import { BrowseCategories, PlaceAttribution, PlaceCard, PlanShortcuts } from "../explore/DiscoveryCards";
import { discoveryOccasions, exploreAreaLabel, exploreResultsId, exploreUrl, readExploreFilters, type ExploreArea, type OccasionChoice } from "../explore/discovery";
import { CustomOccasionInput, OccasionChoices, OutingFilters } from "../explore/OutingFinder";
import { placesUrl, usePlaceRequest, type PlaceResults } from "../explore/places";
import AppIcon from "./AppIcon";
import { formatArea, nearbyFilters, type Coordinates, type Preferences } from "./preferences";
import type { SavedPlaces } from "./savedPlaces";

const homeHeadings = [
  { lead: "Where to", emphasis: "today?", filters: null },
  {
    lead: "Find a December",
    emphasis: "hangout",
    filters: { occasion: "hangout", category: "event_venue" },
    accessory: "/images/editorial/december-santa-hat.webp",
  },
  { lead: "Spend an afternoon", emphasis: "out with friends", filters: { occasion: "hangout" } },
  { lead: "Plan a day out", emphasis: "the whole family can enjoy", filters: { occasion: "family" } },
] as const;

type DashboardProps = {
  navigate: (href: string) => void;
  preferences: Preferences;
  coordinates: Coordinates | null;
  onEditPreferences: () => void;
  onLocate: (refresh: boolean) => Promise<void>;
  saved: SavedPlaces;
};

export default function Dashboard({ navigate, preferences, coordinates, onEditPreferences, onLocate, saved }: DashboardProps) {
  const filters = nearbyFilters(preferences, coordinates);
  const result = usePlaceRequest<PlaceResults>(filters ? placesUrl(filters) : null);
  const state = preferences.state;
  const city = state ? preferences.city : "";
  const area = formatArea(preferences) || (coordinates ? "Device location" : "");
  const livePlaces = result.data?.places ?? [];
  const showingLive = livePlaces.length > 0;
  const [restoredFilters] = useState(() => {
    const savedSearch = window.history.state?.outingSearch;
    return typeof savedSearch === "string" ? readExploreFilters(savedSearch) : null;
  });
  const [chosenOccasion, setOccasion] = useState<OccasionChoice | null>(restoredFilters?.occasion ?? null);
  const occasion = chosenOccasion ?? discoveryOccasions.find(({ id }) => id === preferences.occasion)?.id ?? "";
  const [customOccasion, setCustomOccasion] = useState(restoredFilters?.customOccasion ?? "");
  const [chosenArea, setChosenArea] = useState<ExploreArea | null>(restoredFilters);
  const [areaPickerOpen, setAreaPickerOpen] = useState(false);
  const [manualIdea, setManualIdea] = useState(0);
  const areaTrigger = useRef<HTMLButtonElement>(null);
  const outingArea = chosenArea ?? { state, area: city, near: preferences.location === "device" && coordinates !== null };
  const outingFilters = { ...outingArea, occasion, customOccasion };
  const outingHref = exploreUrl(outingFilters);
  useLayoutEffect(() => {
    const outingSearch = new URL(outingHref, window.location.href).search;
    window.history.replaceState({ ...window.history.state, outingSearch }, "");
  }, [outingHref]);

  return (
    <div className="app-home">
      <header className="app-intro">
        <h1 className="editorial-title home-ideas-title">
          <span className="home-ideas-slot">
            {homeHeadings.map((heading, index) => {
              const { lead, emphasis, filters: ideaFilters } = heading;
              const destination = exploreUrl(ideaFilters ? { ...outingArea, ...ideaFilters } : {
                ...outingFilters, category: preferences.interests[0] ?? "",
              });
              return (
                <a data-selected={index === manualIdea} href={`${destination}#${exploreResultsId}`} key={lead}>
                  <span>{lead} <em>{emphasis}</em></span>
                  {"accessory" in heading ? (
                    <img alt="" className="home-idea-accessory" decoding="async" src={heading.accessory} />
                  ) : null}
                </a>
              );
            })}
          </span>
        </h1>
        <button className="home-ideas-next text-link" onClick={() => {
          setManualIdea((index) => (index + 1) % homeHeadings.length);
        }} type="button">Next idea</button>
      </header>
      <form className="outing-finder" onSubmit={(event) => {
        event.preventDefault();
        if (occasion === "custom" && !customOccasion.trim()) return;
        navigate(`${outingHref}#${exploreResultsId}`);
      }}>
        <OccasionChoices onChange={setOccasion} tourTarget="home-occasion" value={occasion} />
        {occasion === "custom" ? <CustomOccasionInput onChange={setCustomOccasion} value={customOccasion} /> : null}
        <div className="outing-finder-actions">
          <button aria-expanded={areaPickerOpen} aria-haspopup="dialog" className="outing-area-button" onClick={() => setAreaPickerOpen(true)} ref={areaTrigger} type="button">
            <AppIcon name="pin" /><span><strong>Choose an area</strong><span>{exploreAreaLabel(outingArea)}</span></span>
          </button>
          <button className="pill-button dark-button" type="submit">Show me ideas <AppIcon name="arrow" /></button>
        </div>
      </form>
      {areaPickerOpen ? <OutingFilters initialArea={outingArea} onApply={setChosenArea} onClose={() => {
        setAreaPickerOpen(false);
        areaTrigger.current?.focus({ preventScroll: true });
      }} onLocate={onLocate} /> : null}
      <DecemberDiscovery saved={saved} />
      <section aria-busy={result.loading} aria-labelledby="nearby-title" className="app-block home-discovery">
        <div className="home-discovery-heading mb-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="app-section-title" id="nearby-title">{showingLive ? "Outings near you" : "Outing ideas"}</h2>
            <button className="text-link" onClick={onEditPreferences} type="button">Edit preferences</button>
          </div>
          <p className="text-sm">{showingLive ? area : "Sample outings from our Lagos guides."}</p>
        </div>
        {result.loading ? (
          <div role="status">
            <span className="sr-only">Finding outings near you…</span>
            <div aria-hidden="true" className="app-feed">
              {[0, 1, 2].map((index) => <div className="app-feed-skeleton motion-safe:animate-pulse" key={index} />)}
            </div>
          </div>
        ) : (
          <>
            {showingLive ? <PlaceAttribution source="google" /> : null}
            <ul aria-label={showingLive ? "Nearby outings" : "Sample outings from Lagos"} className="app-feed" tabIndex={0}>
              {(showingLive ? livePlaces : homePicks).map((place) => <PlaceCard key={place.id} place={place} saved={saved} />)}
            </ul>
            {result.code === "not_configured" && area ? (
              <p className="mt-2 text-sm text-[var(--muted)]" role="status">{area} selected. Live nearby suggestions are still being set up.</p>
            ) : result.error ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm" role="status">
                <p>{result.error}</p>
                <button className="text-link" onClick={result.retry} type="button">Retry suggestions</button>
              </div>
            ) : result.data?.areaUnmatched ? (
              <p className="mt-2 text-sm" role="status">We couldn’t find that area. Try a nearby town in Edit preferences.</p>
            ) : null}
          </>
        )}
      </section>
      <PlanShortcuts exploreHref={exploreUrl({ state, area: city })} onChooseArea={onEditPreferences} />
      <BrowseCategories filters={outingFilters} />
      {homeCollections.map(({ id, title, description, places }) => (
        <section aria-labelledby={`collection-${id}`} className="app-block home-collection" data-collection={id} key={id}>
          <div>
            <h2 className="app-section-title" id={`collection-${id}`}>{title}</h2>
            <p>{description}</p>
          </div>
          <ul aria-label={title} className="app-feed home-collection-places" tabIndex={0}>
            {places.map((place) => <PlaceCard key={place.id} place={place} saved={saved} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}
