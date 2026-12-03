import { useEffect, useRef, useState } from "react";
import { exploreCollections, findMockPlaces, guideOccasionNote } from "../../data/mockPlaces";
import AppIcon from "../app/AppIcon";
import type { Coordinates } from "../app/preferences";
import type { PlanStop } from "../app/plan";
import type { SavedPlaces } from "../app/savedPlaces";
import { BrowseCategories, PlaceAttribution, PlaceCard } from "./DiscoveryCards";
import { categories, exploreAreaLabel, exploreUrl, readExploreFilters, type DiscoveryOccasion } from "./discovery";
import { OccasionChoices, OutingFilters } from "./OutingFinder";
import PlaceDetails from "./PlaceDetails";
import { placesUrl, usePlaceRequest, type PlaceResults } from "./places";
import "./explore.css";

const outingTitles: Partial<Record<DiscoveryOccasion, string>> = {
  date: "Date night ideas",
  picnic: "Picnic spots",
  family: "Family day ideas",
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
      <div role="status">
        <h3 className="explore-subtitle">No places found</h3>
        <p>{description}</p>
      </div>
      <a className="text-link" href="/app/explore">Browse all guide places</a>
    </div>
  );
}

function PlaceSearch({ coordinates, navigate, onLocate, saved, search }: ExploreSearchProps) {
  const filters = readExploreFilters(search);
  const { q, state, area, category, occasion, near } = filters;
  const activeCategory = categories.find(({ id }) => id === category)?.label;
  const hasArea = Boolean(state || area || near);
  const filtered = Boolean(q || category || occasion || hasArea);
  const needsLocation = near && !coordinates;
  const request = new URLSearchParams({ q, state, area, category, occasion });
  if (near && coordinates) {
    request.set("near", "1");
    request.set("lat", coordinates.latitude.toFixed(3));
    request.set("lng", coordinates.longitude.toFixed(3));
  }

  const result = usePlaceRequest<PlaceResults>(filtered && !needsLocation ? placesUrl(request) : null);
  const places = result.data?.places ?? [];
  const samples = findMockPlaces(filters);
  const showSamples = filtered && !result.loading && samples.length > 0 && !places.length;
  const outingTitle = (occasion && outingTitles[occasion]) || "Ideas for your outing";
  const title = q ? "Search results" : outingTitle;
  const emptyDescription = needsLocation ? "Choose an area or use your location in Filters."
    : result.code === "not_configured" ? "Live suggestions are unavailable here. Browse the Lagos guides, or try a different occasion or area."
    : "Try a different occasion, area or category.";

  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterTrigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <div className="explore-search-deck">
        <header className="app-intro">
          <h1 className="editorial-title">Explore <em>Nigeria.</em></h1>
        </header>
        <OccasionChoices includeAny onChange={(next) => navigate(exploreUrl({ ...filters, q: "", occasion: next }))} value={q ? "" : occasion} />
        <div className="outing-explore-controls">
          <div className="outing-explore-tools">
            <button aria-expanded={filtersOpen} aria-haspopup="dialog" className="explore-filter-button" onClick={() => setFiltersOpen(true)} ref={filterTrigger} type="button">
              <AppIcon name="filter" /> Filters <span aria-hidden="true">·</span> {exploreAreaLabel(filters)}
            </button>
            {activeCategory ? <span className="outing-active-category">{activeCategory}</span> : null}
            {hasArea || activeCategory ? <a className="text-link" href={exploreUrl({ q, occasion })}>Clear filters</a> : null}
          </div>
          <form aria-label="Search by name" className="app-search outing-name-search" onSubmit={(event) => {
            event.preventDefault();
            const name = String(new FormData(event.currentTarget).get("q") ?? "").trim();
            navigate(exploreUrl(name ? { q: name, state, area, near } : { ...filters, q: "" }));
          }} role="search">
            <label className="app-search-field">
              <AppIcon name="search" />
              <span className="sr-only">Place name</span>
              <input autoComplete="off" defaultValue={q} maxLength={120} name="q" placeholder="Search by name" type="search" />
            </label>
            <button aria-label="Search places" className="app-search-submit" type="submit"><AppIcon name="arrow" /></button>
          </form>
        </div>
        {q ? <a className="text-link" href={exploreUrl({ ...filters, q: "" })}>Clear name search</a> : null}
      </div>
      <BrowseCategories filters={filters} />

      {filtersOpen ? <OutingFilters category={category} initialArea={filters} onApply={(nextArea, nextCategory) => {
        navigate(exploreUrl({ ...filters, ...nextArea, category: nextCategory }));
      }} onClose={() => {
        setFiltersOpen(false);
        filterTrigger.current?.focus({ preventScroll: true });
      }} onLocate={onLocate} /> : null}

      {places.length ? (
        <section aria-labelledby="search-results-title" className="app-block">
          <div className="explore-results-heading">
            <h2 className="app-section-title" id="search-results-title">{title}</h2>
            <PlaceAttribution source="google" />
          </div>
          <ul aria-label={title} className="app-feed explore-carousel explore-result-cards" tabIndex={0}>
            {places.map((place) => <PlaceCard key={place.id} place={place} saved={saved} search={search} />)}
          </ul>
        </section>
      ) : filtered && !showSamples ? (
        <section aria-label={title} className="explore-results">
          <h2 className="app-section-title mb-3">{title}</h2>
          {result.loading ? (
            <div className="explore-search-loading" role="status">
              <span aria-hidden="true" className="app-spinner" />
              <p>{q ? "Searching for places…" : "Finding outing ideas…"}</p>
            </div>
          ) : result.error && result.code !== "not_configured" ? (
            <div className="explore-search-error">
              <p role="status">{result.error}</p>
              <button className="pill-button dark-button" onClick={result.retry} type="button">Try again</button>
            </div>
          ) : (
            <SearchEmpty description={emptyDescription} />
          )}
        </section>
      ) : null}
      {showSamples ? (
        <section aria-labelledby="explore-guides-title" className="app-block">
          <div className="explore-results-heading">
            <div>
              <h2 className="app-section-title" id="explore-guides-title">{occasion ? title : "Matching guide places"}</h2>
              <p className="text-sm">From Wakaday’s Lagos guides.</p>
            </div>
          </div>
          <ul aria-label="Matching guide places" className="app-feed explore-carousel explore-result-cards" tabIndex={0}>
            {samples.map((place) => <PlaceCard key={place.id} occasionNote={guideOccasionNote(place.id, occasion)} place={place} saved={saved} search={search} />)}
          </ul>
        </section>
      ) : !filtered ? exploreCollections.map(({ id, title, description, places: guidePlaces }) => (
        <section aria-labelledby={`explore-${id}`} className="app-block explore-collection" key={id}>
          <div className="explore-collection-heading">
            <h2 className="app-section-title" id={`explore-${id}`}>{title}</h2>
            <p>{description}</p>
          </div>
          <ul aria-label={title} className="app-feed explore-carousel" tabIndex={0}>
            {guidePlaces.map((place) => <PlaceCard key={place.id} place={place} saved={saved} />)}
          </ul>
        </section>
      )) : null}
    </>
  );
}
