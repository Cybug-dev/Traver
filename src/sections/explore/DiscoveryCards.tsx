import { useState } from "react";
import type { MockPlace } from "../../data/mockPlaces";
import type { Collection, SavedPlaces } from "../app/savedPlaces";
import AppIcon from "../app/AppIcon";
import { categories, exploreUrl, type ExploreFilters } from "./discovery";
import { placesUrl, type PlaceCredit, type PlacePhoto, type PlaceSource, type PlaceSummary } from "./places";

export function PlaceAttribution({ source = "geoapify" }: { source?: PlaceSource }) {
  if (source === "google") return <img alt="Google Maps" className="explore-attribution" src="/google-maps-attribution.svg" />;

  return (
    <p className="explore-credit">
      <a href="https://www.geoapify.com/" rel="noopener noreferrer" target="_blank">Powered by Geoapify</a>
      <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer" target="_blank">© OpenStreetMap contributors</a>
    </p>
  );
}

export function PhotoCredits({ photo, sources = [] }: { photo?: PlacePhoto; sources?: PlaceCredit[] }) {
  const credits = [
    ...(photo?.authors ?? []),
    ...sources.flatMap(({ provider, providerUri }) => provider ? [{ name: provider, url: providerUri }] : []),
  ];
  if (!credits.length) return null;
  return <div className="explore-credit px-3 pb-3">{credits.map(({ name, url }, index) => url
    ? <a href={url} key={`${name}-${index}`} rel="noopener noreferrer" target="_blank">{name}</a>
    : <span key={`${name}-${index}`}>{name}</span>)}</div>;
}

export function PlacePicture({ photo, name, compact = false }: { photo: PlacePhoto; name: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <div aria-label="Photo unavailable" className="place-picture-placeholder" role="img"><AppIcon name="pin" /></div>
  ) : <img alt={name} decoding="async" loading="lazy" onError={() => setFailed(true)} src={placesUrl(compact ? { photo: photo.ref, size: "card" } : { photo: photo.ref })} />;
}

export function BrowseCategories({ filters }: { filters: Partial<ExploreFilters> }) {
  return (
    <section aria-labelledby="browse-title" className="app-block">
      <h2 className="app-section-title" id="browse-title">Browse by category</h2>
      <ul className="app-categories">
        {categories.map(({ id, label }) => (
          <li key={id}>
            <a aria-current={filters.category === id ? "true" : undefined} href={exploreUrl({ ...filters, category: id })}>
              <span className="app-category-icon"><AppIcon name={id} /></span>
              <span>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CollectionButton({ place, saved, collection, focusUndo = false }: {
  place: Pick<PlaceSummary, "id" | "name">;
  saved: SavedPlaces;
  collection: Collection;
  focusUndo?: boolean;
}) {
  const selected = saved.membership[collection].has(place.id);
  const wishlist = collection === "wishlist";
  return (
    <button
      aria-label={wishlist ? `Wishlist for ${place.name}` : `Favorite ${place.name}`}
      aria-pressed={selected}
      className="place-favorite"
      onClick={() => saved.toggle(collection, place.id, focusUndo)}
      title={selected ? `Remove from ${collection}` : `Add to ${collection}`}
      type="button"
    >
      <AppIcon name={wishlist ? "bookmark" : "heart"} />
    </button>
  );
}

export function FavoriteButton({ place, saved }: { place: Pick<PlaceSummary, "id" | "name">; saved: SavedPlaces }) {
  return <CollectionButton collection="favorites" place={place} saved={saved} />;
}

export function PlaceCard({ place, saved, search = "", savedView, occasionNote = "" }: {
  place: MockPlace | PlaceSummary;
  saved: SavedPlaces;
  search?: string;
  savedView?: Collection;
  occasionNote?: string;
}) {
  const sample = "gallery" in place ? place : null;
  const image = sample?.gallery[0];
  const photo = "photos" in place ? place.photos?.[0] : undefined;
  const credits = "attributions" in place ? place.attributions : undefined;
  const placePath = `/app/explore/${encodeURIComponent(place.id)}`;
  const savedParams = savedView ? new URLSearchParams(search) : null;
  if (savedView && savedParams) {
    savedParams.delete("view");
    savedParams.set("fromSaved", savedView);
  }
  const placeHref = savedParams ? `${placePath}?${savedParams}` : placePath;
  const noteId = occasionNote ? `place-note-${place.id}` : undefined;

  return (
    <li className="app-pick">
      <a aria-describedby={noteId} aria-label={place.name} className="app-pick-link" href={placeHref}>
        <div className="app-pick-image">
          {image ? <img alt={image.imageAlt} decoding="async" loading="lazy" src={image.image} style={{ objectPosition: image.position }} />
            : photo ? <PlacePicture compact={Boolean(savedView)} key={photo.ref} name={place.name} photo={photo} />
            : <div aria-hidden="true" className="place-picture-placeholder"><AppIcon name="pin" /></div>}
          {place.category && !savedView ? <span className="app-pick-kind">{place.category}</span> : null}
        </div>
        <div className="app-pick-copy">
          <div>
            <h3>{place.name}</h3>
            {place.address ? <p><AppIcon name="pin" /><span>{place.address}</span></p> : null}
            {occasionNote ? <p className="explore-occasion-note" id={noteId}>{occasionNote}</p> : null}
          </div>
          {!savedView ? <span aria-hidden="true" className="app-pick-arrow"><AppIcon name="arrow" /></span> : null}
        </div>
      </a>
      <div className="place-collections" data-tour="save-controls">
        <CollectionButton collection="wishlist" focusUndo={savedView === "wishlist"} place={place} saved={saved} />
        <CollectionButton collection="favorites" focusUndo={savedView === "favorites"} place={place} saved={saved} />
      </div>
      {savedView && "source" in place ? <PlaceAttribution source={place.source} /> : null}
      <PhotoCredits {...(photo ? { photo } : {})} {...(credits ? { sources: credits } : {})} />
    </li>
  );
}

export function PlanShortcuts({ exploreHref = "/app/explore", onChooseArea }: {
  exploreHref?: string;
  onChooseArea: () => void;
}) {
  const place = (
    <>
      <span className="app-category-icon"><AppIcon name="search" /></span>
      <span><strong>Find a place</strong><small>Look up your next stop</small></span>
      <AppIcon name="arrow" />
    </>
  );

  return (
    <section aria-labelledby="plan-shortcuts-title" className="app-block">
      <h2 className="app-section-title" id="plan-shortcuts-title">Start a plan</h2>
      <div className="plan-shortcuts">
        <a href="/app/plan#plan-date">
          <span className="app-category-icon"><AppIcon name="calendar" /></span>
          <span><strong>Pick a date</strong><small>Open the outing calendar</small></span>
          <AppIcon name="arrow" />
        </a>
        <a href={exploreHref}>{place}</a>
        <button onClick={onChooseArea} type="button">
          <span className="app-category-icon"><AppIcon name="pin" /></span>
          <span><strong>Location settings</strong><small>Update your saved area</small></span>
          <AppIcon name="arrow" />
        </button>
      </div>
    </section>
  );
}
