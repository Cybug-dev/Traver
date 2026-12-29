import { useLayoutEffect, useRef, useState } from "react";
import type { MockPlace } from "../../data/mockPlaces";
import type { Collection, SavedPlaces } from "../app/savedPlaces";
import AppIcon, { type AppIconName } from "../app/AppIcon";
import { categories, exploreUrl, type ExploreFilters } from "./discovery";
import { placesUrl, type PlaceCredit, type PlacePhoto, type PlaceSource, type PlaceSummary } from "./places";

function categoryIconFor(place: Pick<PlaceSummary, "category"> & { categoryId?: string }): AppIconName {
  const id = "categoryId" in place ? place.categoryId : undefined;
  if (id === "restaurant" || id === "cafe" || id === "park" || id === "art_gallery" || id === "event_venue" || id === "hotel") {
    return id;
  }
  const label = place.category?.toLowerCase() ?? "";
  if (/(caf[eé]|coffee|bakery|tea|bistro)/.test(label)) return "cafe";
  if (/(hotel|resort|lodg|inn|stay|motel|guest\s*house)/.test(label)) return "hotel";
  if (/(park|garden|beach|nature|picnic|reserve|zoo)/.test(label)) return "park";
  if (/(gallery|museum|art|culture|theatre|theater)/.test(label)) return "art_gallery";
  if (/(event|venue|hall|club|lounge|arena|cinema)/.test(label)) return "event_venue";
  if (/(restaurant|dining|kitchen|grill|food|eatery|bar)/.test(label)) return "restaurant";
  return "pin";
}

function FallbackMotif({ icon }: { icon: AppIconName }) {
  switch (icon) {
    case "restaurant":
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <path d="M126 30h94M148 30v88M202 30v88M148 72h54" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case "cafe":
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <path d="M156 26c10 14-10 26 0 40M176 22c10 14-10 26 0 40M124 88h92a34 34 0 0 1-68 0" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case "park":
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <path d="M108 104c28-36 56-36 84 0s42 18 56 4M136 112c22-22 44-22 66 0" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case "art_gallery":
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <rect height="68" rx="2" stroke="currentColor" strokeWidth="1" width="54" x="140" y="18" />
          <rect height="52" rx="2" stroke="currentColor" strokeWidth="1" width="42" x="174" y="34" />
        </svg>
      );
    case "event_venue":
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <path d="M138 118V48a24 24 0 0 1 48 0v70M186 118V56a20 20 0 0 1 40 0v62" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case "hotel":
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <path d="M148 118V34a28 28 0 0 1 56 0v84M148 64h56M148 90h56" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" className="place-fallback-motif" fill="none" viewBox="0 0 240 120">
          <path d="M180 12v96M132 60h96M180 30a30 30 0 1 1 0 60 30 30 0 0 1 0-60Z" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
  }
}

function PlaceFallbackArt({ icon, label, role }: { icon: AppIconName; label?: string; role?: "img" }) {
  return (
    <div
      aria-label={role ? label : undefined}
      aria-hidden={role ? undefined : true}
      className="place-picture-fallback"
      data-category={icon}
      role={role}
    >
      <FallbackMotif icon={icon} />
      <div className="place-fallback-mark">
        <span aria-hidden="true" className="place-fallback-badge">
          <AppIcon name={icon} />
        </span>
        {role && label ? <span className="place-fallback-label">{label}</span> : null}
      </div>
    </div>
  );
}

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

export function PlacePicture({
  photo,
  name,
  compact = false,
  fallbackIcon = "pin",
  showFallbackLabel = true,
}: {
  photo: PlacePhoto;
  name: string;
  compact?: boolean;
  fallbackIcon?: AppIconName;
  showFallbackLabel?: boolean;
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const imgRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setStatus("loaded");
    }
  }, [photo.ref]);

  if (status === "error") {
    return <PlaceFallbackArt icon={fallbackIcon} {...(showFallbackLabel ? { label: "Photo unavailable", role: "img" as const } : {})} />;
  }
  return (
    <img
      alt={name}
      data-loaded={status === "loaded"}
      decoding="async"
      loading="lazy"
      onError={() => setStatus("error")}
      onLoad={() => setStatus("loaded")}
      ref={imgRef}
      src={placesUrl(compact ? { photo: photo.ref, size: "card" } : { photo: photo.ref })}
    />
  );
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
  const label = wishlist
    ? (selected ? `Remove ${place.name} from wishlist` : `Add ${place.name} to wishlist`)
    : (selected ? `Remove ${place.name} from favorites` : `Favorite ${place.name}`);
  return (
    <button
      aria-label={label}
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
  const fallbackIcon = categoryIconFor(place);
  const placePath = `/app/explore/${encodeURIComponent(place.id)}`;
  const savedParams = savedView ? new URLSearchParams(search) : null;
  if (savedView && savedParams) {
    savedParams.delete("view");
    savedParams.set("fromSaved", savedView);
  }
  const exploreQuery = !savedView && search ? (search.startsWith("?") ? search : `?${search}`) : "";
  const placeHref = savedParams ? `${placePath}?${savedParams}` : `${placePath}${exploreQuery}`;
  const noteId = occasionNote ? `place-note-${place.id}` : undefined;

  return (
    <li className="app-pick" data-saved-card={savedView ? "true" : undefined}>
      <a aria-describedby={noteId} aria-label={`View details for ${place.name}`} className="app-pick-link" href={placeHref}>
        <div className="app-pick-image">
          {image ? <img alt={image.imageAlt} data-loaded="true" decoding="async" loading="lazy" src={image.image} style={{ objectPosition: image.position }} />
            : photo ? <PlacePicture compact={Boolean(savedView)} fallbackIcon={fallbackIcon} key={photo.ref} name={place.name} photo={photo} showFallbackLabel={false} />
            : <PlaceFallbackArt icon={fallbackIcon} />}
        </div>
        <div className="app-pick-copy">
          {place.category && !savedView ? <p className="app-pick-category">{place.category}</p> : null}
          <h3>{place.name}</h3>
          {place.address ? <p className="app-pick-address"><AppIcon name="pin" /><span>{place.address}</span></p> : null}
          {occasionNote ? <p className="explore-occasion-note" id={noteId}>{occasionNote}</p> : null}
        </div>
      </a>
      {savedView ? (
        <div className="place-collections" data-tour="save-controls">
          <CollectionButton collection="wishlist" focusUndo={savedView === "wishlist"} place={place} saved={saved} />
          <CollectionButton collection="favorites" focusUndo={savedView === "favorites"} place={place} saved={saved} />
        </div>
      ) : (
        <div className="app-pick-bar">
          <div className="place-collections" data-tour="save-controls">
            <CollectionButton collection="wishlist" place={place} saved={saved} />
            <CollectionButton collection="favorites" place={place} saved={saved} />
          </div>
          <a aria-hidden="true" className="app-pick-arrow" href={placeHref} tabIndex={-1}>
            <span>View place</span>
            <AppIcon name="arrow" />
          </a>
        </div>
      )}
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
