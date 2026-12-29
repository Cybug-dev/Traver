import DecemberDiscovery from "./DecemberDiscovery";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { exploreCollections, findMockPlaces, guideOccasionNote } from "../../data/mockPlaces";
import AppIcon from "../app/AppIcon";
import { formatArea, nearbyFilters, type Coordinates, type Preferences } from "../app/preferences";
import type { PlanStop } from "../app/plan";
import type { SavedPlaces } from "../app/savedPlaces";
import { BrowseCategories, PlaceAttribution, PlaceCard } from "./DiscoveryCards";
import { categories, exploreAreaLabel, exploreResultsId, exploreUrl, matchCustomOccasion, readExploreFilters, type DiscoveryOccasion } from "./discovery";
import { CustomOccasionInput, OccasionChoices, OutingFilters } from "./OutingFinder";
import PlaceDetails from "./PlaceDetails";
import { formatExploreFallbackStatus, selectExploreResults } from "./placeErrors";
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
  preferences: Preferences;
  search: string;
  navigate: (href: string) => void;
  saved: SavedPlaces;
};

export default function ExplorePage({ placeId, search, navigate, onPlanVisit, preferences, saved, coordinates, onLocate }: ExploreSearchProps & {
  placeId: string;
  onPlanVisit: (stop: PlanStop) => void;
}) {
  useEffect(() => {
    if (!placeId) document.title = "Explore Nigeria · Wakaday";
  }, [placeId]);

  return (
    <div className="explore-page">
      {placeId ? <PlaceDetails onPlanVisit={onPlanVisit} placeId={placeId} saved={saved} search={search} /> : <PlaceSearch coordinates={coordinates} navigate={navigate} onLocate={onLocate} preferences={preferences} saved={saved} search={search} />}
    </div>
  );
}

function SearchEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="explore-empty">
      <div aria-hidden="true" className="explore-empty-art">
        <span><AppIcon name="search" /></span>
        <span><AppIcon name="pin" /></span>
      </div>
      {children}
    </div>
  );
}

function PlaceSearch({ coordinates, navigate, onLocate, preferences, saved, search }: ExploreSearchProps) {
  const filters = readExploreFilters(search);
  const { q, state, area, category, occasion, customOccasion, near } = filters;
  const [customInput, setCustomInput] = useState({ source: customOccasion, value: customOccasion });
  if (customInput.source !== customOccasion) setCustomInput({ source: customOccasion, value: customOccasion });

  const activeCategory = categories.find(({ id }) => id === category)?.label;
  const hasArea = Boolean(state || area || near);
  const hasScope = Boolean(category || hasArea);
  const isCustom = occasion === "custom" && Boolean(customOccasion);
  const customMatch = isCustom ? matchCustomOccasion(customOccasion) : undefined;
  const effectiveOccasion = occasion === "custom" ? customMatch?.occasion ?? "" : occasion;
  const unmatchedCustom = isCustom && !customMatch;
  const filtered = Boolean(q || effectiveOccasion || isCustom || hasScope);
  const needsLocation = near && !coordinates;
  const request = new URLSearchParams({ q, state, area, category, occasion: effectiveOccasion });
  if (near && coordinates) {
    request.set("near", "1");
    request.set("lat", coordinates.latitude.toFixed(3));
    request.set("lng", coordinates.longitude.toFixed(3));
  }
  const prefNearby = !filtered ? nearbyFilters(preferences, coordinates) : null;
  const prefArea = formatArea(preferences) || (coordinates ? "Near you" : "");
  const requestUrl = filtered
    ? (!unmatchedCustom && !needsLocation ? placesUrl(request) : null)
    : (prefNearby ? placesUrl(prefNearby) : null);

  const result = usePlaceRequest<PlaceResults>(requestUrl);
  const matches = result.data?.places ?? [];
  const guideMatches = findMockPlaces({ ...filters, occasion: effectiveOccasion });
  // Broaden the occasion only. Explicit filters still apply to every result.
  const tryBroader = unmatchedCustom || Boolean(effectiveOccasion && !result.loading && !matches.length && !guideMatches.length);
  const broaderRequest = new URLSearchParams(request);
  broaderRequest.delete("occasion");
  const broader = usePlaceRequest<PlaceResults>(
    tryBroader && (hasScope || q) && !needsLocation && !result.error ? placesUrl(broaderRequest) : null,
  );
  const loading = result.loading || broader.loading;
  const failure = broader.error ? broader : result;
  const unavailable = Boolean(failure.error);
  const livePlaces = tryBroader ? broader.data?.places ?? [] : matches;
  const fallbackSamples = !filtered || needsLocation || loading || livePlaces.length ? []
    : tryBroader ? findMockPlaces({ ...filters, occasion: "" }) : guideMatches;
  const { live: places, fallback: samples, items: displayedPlaces } = selectExploreResults(livePlaces, fallbackSamples);
  const shown = displayedPlaces.length;
  const showBroader = tryBroader && shown > 0;
  const count = `${shown} ${shown === 1 ? "place" : "places"}`;
  const categoryFilters = hasArea ? filters : {
    ...filters,
    state: preferences.state,
    area: preferences.city,
    near: preferences.location === "device" && coordinates !== null,
  };

  const occasionTitle = isCustom ? `Ideas for “${customOccasion}”` : effectiveOccasion ? outingTitles[effectiveOccasion] : "";
  const title = q ? `Results for “${q}”`
    : occasionTitle || activeCategory || (filtered ? "Places to go" : prefNearby ? "Places near you" : "Browse Lagos guides");
  const activeFilters = [
    q && occasionTitle,
    activeCategory !== title && activeCategory,
    hasArea ? exploreAreaLabel(filters) : (prefNearby && prefArea ? prefArea : ""),
  ].filter(Boolean).join(" · ");
  const fallbackBanner = unavailable
    ? formatExploreFallbackStatus({
      errorKind: failure.errorKind ?? "other",
      errorTitle: failure.errorTitle,
      errorMessage: failure.error,
      categoryId: category,
      fallbackCount: samples.length,
      isBroader: showBroader,
    })
    : null;

  let status = "";
  if (loading) status = "Finding places…";
  else if (needsLocation) status = "Choose an area or enable your location to see nearby places.";
  else if (showBroader && !unavailable) {
    const reason = unmatchedCustom ? "We couldn’t match that occasion." : "We couldn’t find an exact match for this outing.";
    status = `${reason} Showing ${count} as broader suggestions${samples.length ? " from our Lagos guides" : ""}.`;
  } else if (shown && !unavailable) {
    status = samples.length ? `${count} from our Lagos guides` : `${count} found`;
  } else if ((filtered || prefNearby) && !unavailable) {
    status = result.data?.areaUnmatched || broader.data?.areaUnmatched
      ? "We couldn’t find that area. Try a nearby town."
      : unmatchedCustom ? "We couldn’t match that occasion or find other places with these filters."
        : "We couldn’t find any places with these filters.";
  }

  const [filterSearch, setFilterSearch] = useState<string | null>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const filtersButton = useRef<HTMLButtonElement>(null);
  const filtersOpen = filterSearch === search;
  if (filterSearch !== null && !filtersOpen) setFilterSearch(null);

  function openFilters(event: MouseEvent<HTMLButtonElement>) {
    filterTrigger.current = event.currentTarget;
    setFilterSearch(search);
  }

  return (
    <>
      <div className="explore-search-deck" id="explore-filters" tabIndex={-1}>
        <header className="app-intro">
          <h1 className="editorial-title">Explore <em>Nigeria.</em></h1>
        </header>
        <OccasionChoices onChange={(next) => navigate(exploreUrl({ ...filters, occasion: next }))} value={occasion} />
        {occasion === "custom" ? (
          <form className="outing-custom-form" onSubmit={(event) => {
            event.preventDefault();
            if (!customInput.value.trim()) return;
            navigate(exploreUrl({ ...filters, customOccasion: customInput.value }));
          }}>
            <CustomOccasionInput onChange={(value) => setCustomInput({ source: customOccasion, value })} value={customInput.value} />
            <button className="pill-button accent-button" type="submit">Find ideas</button>
          </form>
        ) : null}
        <div className="outing-explore-controls" data-tour="explore-discovery">
          <button aria-expanded={filtersOpen} aria-haspopup="dialog" className="explore-filter-button" onClick={openFilters} ref={filtersButton} type="button">
            <AppIcon name="filter" /> Filters
          </button>
          <details className="outing-search-disclosure" open={Boolean(q)}>
            <summary><AppIcon name="search" /> Search by name</summary>
            <form aria-label="Search by name" className="app-search outing-name-search" onSubmit={(event) => {
              event.preventDefault();
              const name = String(new FormData(event.currentTarget).get("q") ?? "").trim();
              navigate(exploreUrl({ ...filters, q: name }));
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

      <BrowseCategories filters={categoryFilters} />
      {!filtered && !occasion ? <DecemberDiscovery saved={saved} showCards /> : null}

      {filtersOpen ? <OutingFilters category={category} initialArea={filters} onApply={(nextArea, nextCategory) => {
        navigate(exploreUrl({ ...filters, ...nextArea, category: nextCategory }));
        filtersButton.current?.focus({ preventScroll: true });
      }} onClose={() => {
        setFilterSearch(null);
        (filterTrigger.current?.isConnected ? filterTrigger.current : filtersButton.current)?.focus({ preventScroll: true });
      }} onLocate={onLocate} /> : null}

      <section aria-labelledby={exploreResultsId} className="app-block explore-results-section" id="explore-results">
        <div className="explore-results-heading">
          <div className="explore-results-title-group">
            <h2 className="app-section-title" id={exploreResultsId} tabIndex={-1}>{title}</h2>
            {(activeFilters || (shown > 0 && !loading)) ? (
              <div className="explore-results-meta">
                {activeFilters ? <span>{activeFilters}</span> : null}
                {shown > 0 && !loading ? <span>{count}{samples.length ? " · Lagos guides" : ""}</span> : null}
                {places.length ? <PlaceAttribution source={places[0]?.source ?? "google"} /> : null}
              </div>
            ) : null}
          </div>
          {(filtered || occasion) && (shown > 0 || loading || !filtered || unavailable) ? (
            <a className="explore-clear-link" href="/app/explore">Clear filters</a>
          ) : null}
        </div>

        {fallbackBanner ? (
          <div className="explore-status-banner" data-kind={failure.errorKind ?? "other"} role="status">
            <span aria-hidden="true" className="explore-status-icon">
              <AppIcon name={failure.errorKind === "offline" ? "wifiOff" : "compass"} />
            </span>
            <div className="explore-status-copy">
              <p className="explore-status-title">{fallbackBanner.title}</p>
              <p className="explore-status-desc">{fallbackBanner.description}</p>
            </div>
            {failure.errorKind !== "not_configured" ? (
              <button className="explore-status-retry" disabled={loading} onClick={failure.retry} type="button">
                <AppIcon name="refresh" />
                <span>{loading ? "Retrying…" : "Retry"}</span>
              </button>
            ) : null}
          </div>
        ) : status ? (
          <p aria-atomic="true" className="explore-result-status" role="status">
            {loading ? <span aria-hidden="true" className="app-spinner" /> : null}
            {status}
          </p>
        ) : null}

        {shown > 0 ? (
          <>
            {!showBroader && customMatch ? <p className="explore-custom-note">Ideas based on {customMatch.description}. Check with the venue about your plans.</p> : null}
            <ul aria-label={showBroader ? "Broader suggestions" : samples.length ? "Lagos guide suggestions" : "Matching places"} className="explore-results-grid explore-reveal" key={search} tabIndex={0}>
              {displayedPlaces.map((place) => (
                <PlaceCard key={place.id} occasionNote={samples.length && !showBroader && !isCustom ? guideOccasionNote(place.id, effectiveOccasion) : ""} place={place} saved={saved} search={search} />
              ))}
            </ul>
          </>
        ) : filtered ? (
          !loading && <div className="explore-panel">
            <SearchEmpty>
              <div className="explore-recovery-actions">
                {unavailable && failure.errorKind !== "not_configured" ? (
                  <button className="pill-button dark-button" onClick={failure.retry} type="button">Try again</button>
                ) : unavailable ? (
                  <a className="pill-button dark-button" href="/app/explore">Browse Lagos guides</a>
                ) : (
                  <button aria-haspopup="dialog" className="pill-button dark-button" onClick={openFilters} type="button">Change area</button>
                )}
                {unavailable && failure.errorKind === "not_configured" ? null : <a className="text-link" href="/app/explore">{unavailable ? "Browse Lagos guides" : "Clear filters"}</a>}
              </div>
            </SearchEmpty>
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
