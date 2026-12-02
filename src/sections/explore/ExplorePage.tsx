import { useEffect, useRef, useState, type FormEvent } from "react";
import AppIcon from "../app/AppIcon";
import type { PlanStop } from "../app/plan";
import { BrowseCategories, LagosPicks } from "./DiscoveryCards";
import { areas, categories, exploreUrl } from "./discovery";
import PlaceDetails from "./PlaceDetails";
import { placesUrl, usePlaceRequest, type PlaceSummary } from "./places";
import "./explore.css";

export default function ExplorePage({ placeId, search, navigate, onPlanVisit }: {
  placeId: string;
  search: string;
  navigate: (href: string) => void;
  onPlanVisit: (stop: PlanStop) => void;
}) {
  useEffect(() => {
    document.title = "Explore Lagos · Wakaday";
  }, []);

  return (
    <div className="explore-page">
      {placeId ? <PlaceDetails onPlanVisit={onPlanVisit} placeId={placeId} /> : <PlaceSearch navigate={navigate} searchString={search} />}
    </div>
  );
}

function PlaceSearch({ navigate, searchString }: { navigate: (href: string) => void; searchString: string }) {
  const params = new URLSearchParams(searchString);
  const query = params.get("q")?.trim() ?? "";
  const selectedArea = params.get("area") ?? "";
  const selectedCategory = params.get("category") ?? "";
  const area = areas.includes(selectedArea) ? selectedArea : "";
  const category = categories.some(({ id }) => id === selectedCategory) ? selectedCategory : "";
  const activeCategory = categories.find(({ id }) => id === category)?.label;
  const search = new URLSearchParams({ q: query, area, category });
  const result = usePlaceRequest<{ places?: PlaceSummary[] }>(query || category ? placesUrl(search) : null);
  const places = result.data?.places ?? [];

  const [text, setText] = useState(query);
  const [draftArea, setDraftArea] = useState(area);
  const [draftCategory, setDraftCategory] = useState(category);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const filterDialog = useRef<HTMLDialogElement>(null);
  const filterClose = useRef<HTMLButtonElement>(null);

  function openFilters() {
    searchInput.current?.blur();
    setDraftArea(area);
    setDraftCategory(category);
    filterDialog.current?.showModal();
    filterClose.current?.focus();
    setFiltersOpen(true);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>, nextArea: string, nextCategory: string) {
    event.preventDefault();
    filterDialog.current?.close();
    navigate(exploreUrl({ q: text.trim(), area: nextArea, category: nextCategory }));
  }

  return (
    <>
      <header className="app-intro">
        <h1 className="editorial-title">Explore <em>Lagos.</em></h1>
        <p>Find places by name or browse by what you’re in the mood for.</p>
      </header>
      <div className="explore-search-row">
        <form className="app-search" onSubmit={(event) => submitSearch(event, area, category)}>
          <label className="app-search-field" htmlFor="place-query">
            <AppIcon name="search" />
            <span className="sr-only">Place name</span>
            <input id="place-query" maxLength={120} onChange={(event) => setText(event.target.value)} placeholder="Try Nike Art Gallery" ref={searchInput} type="search" value={text} />
          </label>
          <button aria-label="Search places" className="app-search-submit" type="submit"><AppIcon name="arrow" /></button>
        </form>
        <button aria-controls="place-filters" aria-expanded={filtersOpen} aria-haspopup="dialog" className="explore-filter-button" onClick={openFilters} ref={filterTrigger} type="button">
          <AppIcon name="filter" /> <span>Filters</span>
        </button>
      </div>
      {area || activeCategory ? (
        <div aria-label="Active filters" className="explore-filter-summary">
          {area ? <span>{area}</span> : null}
          {activeCategory ? <span>{activeCategory}</span> : null}
          <a href={exploreUrl({ q: query })}>Clear filters</a>
        </div>
      ) : null}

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
        <form className="explore-filter-form" onSubmit={(event) => submitSearch(event, draftArea, draftCategory)}>
          <div className="explore-filter-heading">
            <h2 className="app-section-title" id="filter-title">Filter places</h2>
            <button aria-label="Close filters" className="explore-filter-close" onClick={() => filterDialog.current?.close()} ref={filterClose} type="button"><AppIcon name="close" /></button>
          </div>
          <fieldset className="explore-filter-options">
            <legend>Area</legend>
            {["", ...areas].map((value) => (
              <label key={value}>
                <input checked={draftArea === value} className="sr-only" name="area" onChange={() => setDraftArea(value)} type="radio" value={value} />
                <span>{value || "All Lagos"}</span>
              </label>
            ))}
          </fieldset>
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

      {query || category ? (
        <section aria-label="Search results" aria-busy={result.loading} className="explore-results">
          {result.loading ? <p role="status">Searching Lagos…</p> : null}
          {result.error ? (
            <div className="explore-search-error">
              <p role="alert">{result.error}</p>
              <button className="pill-button dark-button" onClick={result.retry} type="button">Try again</button>
            </div>
          ) : null}
          {result.data ? (
            <>
              <div className="explore-results-heading">
                <h2 className="app-section-title">Places found</h2>
                <img alt="Google Maps" className="explore-attribution" src="/google-maps-attribution.svg" />
              </div>
              {places.length ? (
                <ul className="travel-guide-grid">
                  {places.map((place) => (
                    <li className="explore-result" key={place.id}>
                      <a className="travel-guide-card explore-result-link" href={`/app/explore/${encodeURIComponent(place.id)}?${search}`}>
                        <div>
                          {place.primaryTypeDisplayName ? <p className="section-kicker">{place.primaryTypeDisplayName.text}</p> : null}
                          <h3>{place.displayName?.text ?? "Unnamed place"} <AppIcon name="arrow" /></h3>
                          {place.formattedAddress ? <p>{place.formattedAddress}</p> : null}
                        </div>
                      </a>
                      {place.attributions?.length ? (
                        <p className="explore-credit">
                          {place.attributions.map(({ provider, providerUri }) => providerUri
                            ? <a href={providerUri} key={providerUri}>{provider ?? "Data source"}</a>
                            : <span key={provider}>{provider}</span>)}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : <p role="status">No places found. Try another name, area, or category.</p>}
            </>
          ) : null}
        </section>
      ) : null}
      <BrowseCategories area={area} selected={category} />
      <LagosPicks />
    </>
  );
}
