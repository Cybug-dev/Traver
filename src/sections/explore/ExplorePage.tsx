import { useEffect, useRef, useState, type FormEvent } from "react";
import { StatePicker } from "../../components/search/TripPickers";
import { exploreCollections, findMockPlaces } from "../../data/mockPlaces";
import { isNigeriaState } from "../../data/nigeria";
import AppIcon from "../app/AppIcon";
import type { PlanStop } from "../app/plan";
import type { SavedPlaces } from "../app/savedPlaces";
import { BrowseCategories, PlaceAttribution, PlaceCard } from "./DiscoveryCards";
import { categories, exploreUrl } from "./discovery";
import PlaceDetails from "./PlaceDetails";
import { placesUrl, usePlaceRequest, type PlaceResults } from "./places";
import "./explore.css";

export default function ExplorePage({ placeId, search, navigate, onPlanVisit, saved }: {
  placeId: string;
  search: string;
  navigate: (href: string) => void;
  onPlanVisit: (stop: PlanStop) => void;
  saved: SavedPlaces;
}) {
  useEffect(() => {
    if (!placeId) document.title = "Explore Nigeria · Wakaday";
  }, [placeId]);

  return (
    <div className="explore-page">
      {placeId ? <PlaceDetails onPlanVisit={onPlanVisit} placeId={placeId} saved={saved} search={search} /> : <PlaceSearch navigate={navigate} saved={saved} searchString={search} />}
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

function PlaceSearch({ navigate, saved, searchString }: { navigate: (href: string) => void; saved: SavedPlaces; searchString: string }) {
  const params = new URLSearchParams(searchString);
  const query = params.get("q")?.trim() ?? "";
  const selectedState = params.get("state");
  const selectedCategory = params.get("category") ?? "";
  const state = isNigeriaState(selectedState) ? selectedState : "";
  const area = (params.get("area") ?? "").trim().slice(0, 80);
  const category = categories.some(({ id }) => id === selectedCategory) ? selectedCategory : "";
  const activeCategory = categories.find(({ id }) => id === category)?.label;
  const search = new URLSearchParams({ q: query, state, area, category });
  const hasLookup = Boolean(query || category);
  const filtered = Boolean(query || category || state || area);
  const result = usePlaceRequest<PlaceResults>(hasLookup ? placesUrl(search) : null);
  const places = result.data?.places ?? [];
  const samples = findMockPlaces({ q: query, state, area, category });
  const showSamples = filtered && !result.loading && samples.length > 0 && !places.length;
  const showStatus = hasLookup && !showSamples && !places.length;

  const [text, setText] = useState("");
  const [draftState, setDraftState] = useState<typeof state>(state);
  const [draftArea, setDraftArea] = useState(area);
  const [draftCategory, setDraftCategory] = useState(category);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const filterDialog = useRef<HTMLDialogElement>(null);
  const filterClose = useRef<HTMLButtonElement>(null);

  function openFilters() {
    searchInput.current?.blur();
    setDraftState(state);
    setDraftArea(area);
    setDraftCategory(category);
    filterDialog.current?.showModal();
    filterClose.current?.focus();
    setFiltersOpen(true);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>, nextQuery: string, nextState: string, nextArea: string, nextCategory: string) {
    event.preventDefault();
    filterDialog.current?.close();
    setText("");
    navigate(exploreUrl({ q: nextQuery, state: nextState, area: nextArea.trim(), category: nextCategory }));
  }

  return (
    <>
      <div className="explore-search-deck">
        <header className="app-intro">
          <h1 className="editorial-title">Explore <em>Nigeria.</em></h1>
          <p>Find a place by name, or narrow it down by area and category.</p>
        </header>
        <div className="explore-search-row">
          <form className="app-search" onSubmit={(event) => submitSearch(event, text.trim() || query, state, area, category)}>
            <label className="app-search-field" htmlFor="place-query">
              <AppIcon name="search" />
              <span className="sr-only">Place name</span>
              <input autoComplete="off" id="place-query" maxLength={120} onChange={(event) => setText(event.target.value)} placeholder="Search for a place" ref={searchInput} type="search" value={text} />
            </label>
            <button aria-label="Search places" className="app-search-submit" type="submit"><AppIcon name="arrow" /></button>
          </form>
          <button aria-controls="place-filters" aria-expanded={filtersOpen} aria-haspopup="dialog" aria-label="Filters" className="explore-filter-button" onClick={openFilters} ref={filterTrigger} type="button">
            <AppIcon name="filter" /> <span>Filters</span>
          </button>
        </div>
        {query || state || area || activeCategory ? (
          <div aria-label="Active filters" className="explore-filter-summary">
            {query ? <span>“{query}”</span> : null}
            {area ? <span>{area}</span> : null}
            {state ? <span>{state}</span> : null}
            {activeCategory ? <span>{activeCategory}</span> : null}
            {query ? <a href={exploreUrl({ state, area, category })}>Clear search</a> : null}
            {state || area || activeCategory ? <a href={exploreUrl({ q: query })}>Clear filters</a> : null}
          </div>
        ) : null}
      </div>
      <BrowseCategories area={area} selected={category} state={state} />

      <dialog
        aria-labelledby="filter-title"
        className="app-dialog explore-filter-dialog"
        id="place-filters"
        onClick={(event) => { if (event.target === event.currentTarget) filterDialog.current?.close(); }}
        onClose={() => {
          setFiltersOpen(false);
          filterTrigger.current?.focus({ preventScroll: true });
        }}
        ref={filterDialog}
      >
        <form className="explore-filter-form" onSubmit={(event) => submitSearch(event, text.trim() || query, draftState, draftArea, draftCategory)}>
          <div className="explore-filter-heading">
            <h2 className="app-section-title" id="filter-title">Filter places</h2>
            <button aria-label="Close filters" className="explore-filter-close" onClick={() => filterDialog.current?.close()} ref={filterClose} type="button"><AppIcon name="close" /></button>
          </div>
          <div className="app-setup-fields">
            <StatePicker includeAll onSelect={(nextState) => {
              setDraftState(nextState);
              setDraftArea("");
            }} value={draftState} />
            <label>
              <span>Town or city (optional)</span>
              <input maxLength={80} onChange={(event) => setDraftArea(event.target.value)} placeholder="e.g. Enugu" value={draftArea} />
            </label>
          </div>
          <fieldset className="explore-filter-options">
            <legend>Category</legend>
            {[{ id: "", label: "All categories" }, ...categories].map(({ id, label }) => (
              <label key={id}>
                <input checked={draftCategory === id} className="sr-only" name="category" onChange={() => setDraftCategory(id)} type="radio" value={id} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <button className="pill-button dark-button" type="submit">Apply filters</button>
        </form>
      </dialog>

      {places.length ? (
        <section aria-labelledby="search-results-title" className="app-block">
          <div className="explore-results-heading">
            <h2 className="app-section-title" id="search-results-title">Search results</h2>
            <PlaceAttribution source="google" />
          </div>
          <ul aria-label="Search results" className="app-feed explore-carousel explore-result-cards" tabIndex={0}>
            {places.map((place) => <PlaceCard key={place.id} place={place} saved={saved} search={searchString} />)}
          </ul>
        </section>
      ) : showStatus ? (
        <section aria-label="Search results" className="explore-results">
          <h2 className="app-section-title mb-3">Search results</h2>
          {result.loading ? (
            <div className="explore-search-loading" role="status">
              <span aria-hidden="true" className="app-spinner" />
              <p>Searching for places…</p>
            </div>
          ) : result.error && result.code !== "not_configured" ? (
            <div className="explore-search-error">
              <p role="status">{result.error}</p>
              <button className="pill-button dark-button" onClick={result.retry} type="button">Try again</button>
            </div>
          ) : (
            <SearchEmpty description={result.code === "not_configured" ? "Try a different name or browse the Lagos collections." : "Try another name, area, or category."} />
          )}
        </section>
      ) : null}
      {showSamples ? (
        <section aria-labelledby="explore-guides-title" className="app-block">
          <div className="explore-results-heading">
            <div>
              <h2 className="app-section-title" id="explore-guides-title">Matching guide places</h2>
              <p className="text-sm">From Wakaday’s Lagos guides.</p>
            </div>
          </div>
          <ul aria-label="Matching guide places" className="app-feed explore-carousel explore-result-cards" tabIndex={0}>
            {samples.map((place) => <PlaceCard key={place.id} place={place} saved={saved} search={searchString} />)}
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
      )) : !hasLookup ? (
        <section aria-label="Search results" className="explore-results">
          <SearchEmpty description="No guide places match this area. Try a place name or change your filters." />
        </section>
      ) : null}
    </>
  );
}
