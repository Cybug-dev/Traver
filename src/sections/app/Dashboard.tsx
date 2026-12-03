import { homeCollections, homePicks } from "../../data/mockPlaces";
import { BrowseCategories, PlaceAttribution, PlaceCard, PlanShortcuts } from "../explore/DiscoveryCards";
import { exploreUrl } from "../explore/discovery";
import { placesUrl, usePlaceRequest, type PlaceResults } from "../explore/places";
import AppIcon from "./AppIcon";
import { formatArea, nearbyFilters, type Coordinates, type Preferences } from "./preferences";
import type { SavedPlaces } from "./savedPlaces";

type DashboardProps = {
  navigate: (href: string) => void;
  preferences: Preferences;
  coordinates: Coordinates | null;
  onEditPreferences: () => void;
  saved: SavedPlaces;
};

export default function Dashboard({ navigate, preferences, coordinates, onEditPreferences, saved }: DashboardProps) {
  const filters = nearbyFilters(preferences, coordinates);
  const result = usePlaceRequest<PlaceResults>(filters ? placesUrl(filters) : null);
  const state = preferences.state;
  const city = state ? preferences.city : "";
  const area = formatArea(preferences) || (coordinates ? "Device location" : "");
  const livePlaces = result.data?.places ?? [];
  const showingLive = livePlaces.length > 0;

  return (
    <div className="app-home">
      <header className="app-intro">
        <h1 className="editorial-title">Where to <em>today?</em></h1>
        <p>Find somewhere to go in Nigeria, from a quick catch-up to a full day out.</p>
      </header>
      <form action="/app/explore" className="app-search" method="get" onSubmit={(event) => {
        event.preventDefault();
        navigate(exploreUrl({ q: String(new FormData(event.currentTarget).get("q") ?? "").trim(), state, area: city }));
      }}>
        <label className="app-search-field">
          <AppIcon name="search" />
          <span className="sr-only">Find a place in Nigeria</span>
          <input maxLength={120} name="q" placeholder="Search for a place" type="search" />
        </label>
        <button aria-label="Search places" className="app-search-submit" type="submit"><AppIcon name="arrow" /></button>
      </form>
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
      <BrowseCategories area={city} state={state} />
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
