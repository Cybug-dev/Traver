import { useEffect, useRef, useState, type MouseEvent } from "react";
import { exploreCollections, findMockPlaces, guideOccasionNote } from "../../data/mockPlaces";
import AppIcon from "../app/AppIcon";
import type { Coordinates } from "../app/preferences";
import type { PlanStop } from "../app/plan";
import type { SavedPlaces } from "../app/savedPlaces";
import { BrowseCategories, PlaceAttribution, PlaceCard } from "./DiscoveryCards";
import { categories, exploreAreaLabel, exploreResultsId, exploreUrl, matchCustomOccasion, readExploreFilters, type DiscoveryOccasion } from "./discovery";
import { CustomOccasionInput, OccasionChoices, OutingFilters } from "./OutingFinder";
import PlaceDetails from "./PlaceDetails";
import { placesUrl, usePlaceRequest, type PlaceResults } from "./places";
import "./explore.css";

const outingTitles: Record<DiscoveryOccasion, string> = {
  date: "Date night ideas",
  picnic: "Picnic spots",
  family: "Family day ideas",
  hangout: "Hangout ideas",
  birthday: "Birthday ideas",
  solo: "Solo day ideas",
};

type ExploreSearchProps = {
  coordinates: Coordinates | null;
  onLocate: (refresh: boolean) => Promise<void>;
  search: string;
  navigate: (href: string) => void;
  saved: SavedPlaces;
};

export default function ExplorePage({ placeId, search, navigate, onPlanVisit, saved, coordinates, onLocate }: ExploreSearchProps & {
  placeId: string;
  onPlanVisit: (stop: PlanStop) => void;
}) {
  useEffect(() => {
    if (!placeId) document.title = "Explore Nigeria · Wakaday";
  }, [placeId]);

  return (
    <div className="explore-page">
      {placeId ? <PlaceDetails onPlanVisit={onPlanVisit} placeId={placeId} saved={saved} search={search} /> : <PlaceSearch coordinates={coordinates} navigate={navigate} onLocate={onLocate} saved={saved} search={search} />}
    </div>
  );
}

function SearchEmpty({ description }: { description: string }) {
  return (
    <div className="explore-empty">
      <div aria-hidden="true" className="explore-empty-art">
        <span><AppIcon name="search" /></span>
        <span><AppIcon name="pin" /></span>
      </div>
      <div>
        <h3 className="explore-subtitle">No places found</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

function PlaceSearch({ coordinates, navigate, onLocate, saved, search }: ExploreSearchProps) {
  const filters = readExploreFilters(search);
  const { q, state, area, category, occasion, customOccasion, near } = filters;
  const [customInput, setCustomInput] = useState({ source: customOccasion, value: customOccasion });
  if (customInput.source !== customOccasion) setCustomInput({ source: customOccasion, value: customOccasion });
  const draftFilters = { ...filters, customOccasion: customInput.value };

  const activeCategory = categories.find(({ id }) => id === category)?.label;
  const hasArea = Boolean(state || area || near);
  const hasScope = Boolean(category || hasArea);
  const isCustom = occasion === "custom" && !q && Boolean(customOccasion);
  const customMatch = isCustom ? matchCustomOccasion(customOccasion) : undefined;
  const knownOccasion = occasion === "custom" ? customMatch?.occasion ?? "" : occasion;
  const effectiveOccasion = q ? "" : knownOccasion;
  const unmatchedCustom = isCustom && !customMatch;
  const filtered = Boolean(q || effectiveOccasion || isCustom || hasScope);
  const needsLocation = near && !coordinates;
  const request = new URLSearchParams({ q, state, area, category, occasion: effectiveOccasion });
  if (near && coordinates) {
    request.set("near", "1");
    request.set("lat", coordinates.latitude.toFixed(3));
    request.set("lng", coordinates.longitude.toFixed(3));
  }

  const result = usePlaceRequest<PlaceResults>(filtered && !unmatchedCustom && !needsLocation ? placesUrl(request) : null);
  const matches = result.data?.places ?? [];
  const guideMatches = findMockPlaces({ ...filters, occasion: effectiveOccasion });
  const noMatch = !result.loading && !matches.length && !guideMatches.length;
  const showBroader = unmatchedCustom || (Boolean(effectiveOccasion) && noMatch && !needsLocation);
  const broaderRequest = new URLSearchParams(request);
  broaderRequest.delete("occasion");
  const broader = usePlaceRequest<PlaceResults>(showBroader && hasScope && !needsLocation && !result.error ? placesUrl(broaderRequest) : null);
  const places = showBroader ? broader.data?.places ?? [] : matches;
  const samples = showBroader ? findMockPlaces({ ...filters, occasion: "" }) : guideMatches;
  const loading = result.loading || broader.loading;
  const showSamples = filtered && !loading && samples.length > 0 && !places.length;
  const failure = broader.error ? broader : result;
  const hardError = failure.error && failure.code !== "not_configured";
  const outingTitle = isCustom ? `Ideas for “${customOccasion}”` : effectiveOccasion ? outingTitles[effectiveOccasion] : "Places to go";
  const areaLabel = exploreAreaLabel(filters);
  const location = near ? " near you" : hasArea ? ` in ${areaLabel}` : "";
  const title = filtered ? `${q ? `Results for “${q}”` : outingTitle}${location}` : "Browse Lagos guides";
  const shown = showSamples ? samples.length : places.length;
  const placeCount = `${shown} ${shown === 1 ? "place" : "places"} shown`;
  const countSummary = showSamples ? `${placeCount} · Lagos guides` : placeCount;
  const status = loading ? "Finding places…"
    : needsLocation ? "Choose an area to see places nearby"
    : shown ? (showBroader ? `${countSummary} · Broader suggestions` : countSummary)
    : failure.error ? "Live suggestions unavailable" : "No places found";
  const emptyDescription = needsLocation ? "Choose an area or use your location in Filters."
    : failure.code === "not_configured" ? "Live suggestions are unavailable for this search. Explore all places to browse the Lagos guides."
    : "Try a different occasion, area or category.";
  const showRecovery = filtered && !loading && (showBroader || !shown);

  const [filterSearch, setFilterSearch] = useState<string | null>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const filtersOpen = filterSearch === search;
  if (filterSearch !== null && !filtersOpen) setFilterSearch(null);

  function openFilters(event: MouseEvent<HTMLButtonElement>) {
    filterTrigger.current = event.currentTarget;
    setFilterSearch(search);
  }

  function viewResults() {
    const heading = resultsHeading.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    <>
      <div className="explore-search-deck" id="explore-filters" tabIndex={-1}>
        <header className="app-intro">
          <h1 className="editorial-title">Explore <em>Nigeria.</em></h1>
        </header>
        <OccasionChoices onChange={(next) => navigate(exploreUrl({ ...draftFilters, q: "", occasion: next }))} value={q ? "" : occasion} />
        {occasion === "custom" && !q ? (
          <form className="outing-custom-form" onSubmit={(event) => {
            event.preventDefault();
            if (!customInput.value.trim()) return;
            navigate(exploreUrl(draftFilters));
          }}>
            <CustomOccasionInput onChange={(value) => setCustomInput({ source: customOccasion, value })} value={customInput.value} />
            <button className="pill-button accent-button" type="submit">Find ideas</button>
          </form>
        ) : null}
        <div className="outing-explore-controls">
          <button aria-expanded={filtersOpen} aria-haspopup="dialog" className="explore-filter-button" onClick={openFilters} type="button">
            <AppIcon name="filter" /> Filters
          </button>
          <details className="outing-search-disclosure" open={Boolean(q)}>
            <summary><AppIcon name="search" /> Search by name</summary>
            <form aria-label="Search by name" className="app-search outing-name-search" onSubmit={(event) => {
              event.preventDefault();
              const name = String(new FormData(event.currentTarget).get("q") ?? "").trim();
              navigate(exploreUrl(name ? { ...draftFilters, q: name, category: "", occasion: occasion === "custom" ? "custom" : "" } : { ...draftFilters, q: "" }));
            }} role="search">
              <label className="app-search-field">
                <AppIcon name="search" />
                <span className="sr-only">Place name</span>
                <input autoComplete="off" defaultValue={q} key={q} maxLength={120} name="q" placeholder="e.g. Freedom Park" type="search" />
              </label>
              <button aria-label="Search places" className="app-search-submit" type="submit"><AppIcon name="arrow" /></button>
            </form>
          </details>
        </div>
      </div>

      <BrowseCategories filters={draftFilters} />

      <div className={filtered ? "explore-results-feedback" : "sr-only"}>
        <p aria-atomic="true" role="status">
          {filtered ? <><strong>{title}</strong><span>{activeCategory ? `${activeCategory} · ` : ""}{status}</span></> : null}
        </p>
        {filtered ? (
          <div>
            <button aria-controls="explore-results" className="text-link" onClick={viewResults} type="button">View results</button>
            <a aria-label="Reset filters" className="text-link" href="/app/explore">Reset</a>
          </div>
        ) : null}
      </div>

      {filtersOpen ? <OutingFilters category={category} initialArea={filters} onApply={(nextArea, nextCategory) => {
        navigate(exploreUrl({ ...draftFilters, ...nextArea, category: nextCategory }));
      }} onClose={() => {
        setFilterSearch(null);
        filterTrigger.current?.focus({ preventScroll: true });
      }} onLocate={onLocate} /> : null}

      <section aria-busy={loading} aria-labelledby={exploreResultsId} className="app-block explore-results-section" id="explore-results">
        <div className="explore-results-heading">
          <div>
            <h2 className="app-section-title" id={exploreResultsId} ref={resultsHeading} tabIndex={-1}>{title}</h2>
            {shown ? <p>{placeCount}{showSamples ? " · Lagos guides" : ""}</p> : null}
          </div>
          {places.length ? <PlaceAttribution source="google" /> : null}
        </div>
        {showBroader && !loading ? (
          <div className="explore-panel explore-broader-note">
            <h3 className="explore-subtitle">Broader suggestions</h3>
            <p>{unmatchedCustom ? "We couldn’t identify a reliable match for that occasion." : "We couldn’t find an exact match for this outing."}
              {shown ? " Here are other places to consider." : null}</p>
          </div>
        ) : customMatch ? <p className="explore-custom-note">Ideas based on {customMatch.description}. Check with the venue about your plans.</p> : null}
        {showRecovery ? (
          <div className="explore-recovery-actions">
            <button aria-haspopup="dialog" className="text-link" onClick={openFilters} type="button">Change area</button>
            {hasScope ? <a className="text-link" href={exploreUrl({ ...draftFilters, q: "", state: "", area: "", near: false, category: "" })}>Clear filters</a> : null}
            <a className="text-link" href={`/app/explore#${exploreResultsId}`}>Explore all places</a>
          </div>
        ) : null}

        {places.length ? (
          <ul aria-label={showBroader ? "Broader places" : "Matching places"} className="app-feed explore-carousel explore-reveal" key={search} tabIndex={0}>
            {places.map((place) => <PlaceCard key={place.id} place={place} saved={saved} search={search} />)}
          </ul>
        ) : showSamples ? (
          <ul aria-label={showBroader ? "Broader guide places" : "Matching guide places"} className="app-feed explore-carousel explore-reveal" key={search} tabIndex={0}>
            {samples.map((place) => <PlaceCard key={place.id} occasionNote={showBroader || isCustom ? "" : guideOccasionNote(place.id, effectiveOccasion)} place={place} saved={saved} search={search} />)}
          </ul>
        ) : filtered ? (
          <div className="explore-panel">
            {loading ? (
              <div className="explore-search-loading">
                <span aria-hidden="true" className="app-spinner" />
                <p>{q ? "Searching for places…" : "Finding outing ideas…"}</p>
              </div>
            ) : hardError ? (
              <div className="explore-search-error">
                <p>{failure.error}</p>
                <button className="pill-button dark-button" onClick={failure.retry} type="button">Try again</button>
              </div>
            ) : <SearchEmpty description={emptyDescription} />}
          </div>
        ) : exploreCollections.map(({ id, title, description, places: guidePlaces }) => (
          <section aria-labelledby={`explore-${id}`} className="explore-collection" key={id}>
            <div className="explore-collection-heading">
              <h3 className="explore-subtitle" id={`explore-${id}`}>{title}</h3>
              <p>{description}</p>
            </div>
            <ul aria-label={title} className="app-feed explore-carousel explore-reveal" tabIndex={0}>
              {guidePlaces.map((place) => <PlaceCard key={place.id} place={place} saved={saved} />)}
            </ul>
          </section>
        ))}
      </section>
    </>
  );
}
