import { useEffect, type KeyboardEvent } from "react";
import { mockPlaces, type MockPlace } from "../../data/mockPlaces";
import AppIcon from "../app/AppIcon";
import { planStopFromPlace, type PlanStop } from "../app/plan";
import type { SavedPlaces } from "../app/savedPlaces";
import { FavoriteButton, PhotoCredits, PlaceAttribution, PlacePicture } from "./DiscoveryCards";
import { placesUrl, usePlaceRequest, type PlaceDetailsData } from "./places";

type PlaceDetailsProps = {
  placeId: string;
  search: string;
  saved: SavedPlaces;
  onPlanVisit: (stop: PlanStop) => void;
};

function moveGallery(event: KeyboardEvent<HTMLUListElement>) {
  const track = event.currentTarget;
  if (event.target !== track) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    track.scrollBy({ left: event.key === "ArrowRight" ? track.clientWidth : -track.clientWidth });
  } else if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    track.scrollTo({ left: event.key === "End" ? track.scrollWidth : 0 });
  }
}

function PlaceGallery({ place, saved }: { place: MockPlace | PlaceDetailsData; saved: SavedPlaces }) {
  const sample = "gallery" in place ? place : null;
  const photos = "source" in place ? place.photos ?? [] : [];
  const total = sample?.gallery.length ?? photos.length;
  const attributions = "source" in place ? place.attributions : undefined;

  return (
    <section aria-label={`Photos of ${place.name}`} className="place-gallery">
      <div className="place-gallery-hero">
        {total ? (
          <ul aria-label="Place photos" className="place-gallery-track" data-multiple={total > 1} onKeyDown={moveGallery} tabIndex={total > 1 ? 0 : undefined}>
            {sample ? sample.gallery.map((image) => (
              <li key={image.image}>
                <div className="place-gallery-image"><img alt={image.imageAlt} src={image.image} style={{ objectPosition: image.position }} /></div>
                {image.photoCaption ? <p className="mt-1 text-xs">{image.photoCaption}</p> : null}
              </li>
            )) : photos.map((photo, index) => (
              <li key={photo.ref}>
                <div className="place-gallery-image"><PlacePicture name={`${place.name}, photo ${index + 1}`} photo={photo} /></div>
                <PhotoCredits photo={photo} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="place-gallery-image"><div className="place-picture-placeholder"><AppIcon name="pin" /><span>Photos unavailable</span></div></div>
        )}
        <FavoriteButton place={place} saved={saved} />
      </div>
      {attributions ? <PhotoCredits sources={attributions} /> : null}
    </section>
  );
}

export default function PlaceDetails({ placeId, onPlanVisit, saved, search }: PlaceDetailsProps) {
  const sample = mockPlaces.find((place) => place.id === placeId);
  const result = usePlaceRequest<PlaceDetailsData>(sample ? null : placesUrl({ id: placeId }));
  const place = sample ?? result.data;
  const returnParams = new URLSearchParams(search);
  const savedView = returnParams.get("fromSaved");
  const fromSaved = savedView === "wishlist" || savedView === "favorites";
  returnParams.delete("fromSaved");
  if (savedView === "favorites") returnParams.set("view", "favorites");
  const backHref = fromSaved ? (returnParams.size ? `/app/saved?${returnParams}` : "/app/saved") : `/app/explore${search}`;
  const backLabel = fromSaved ? "Back to Saved places" : "Back to Explore";

  useEffect(() => {
    document.title = place ? `${place.name} · Wakaday` : "Place details · Wakaday";
  }, [place]);

  if (result.loading && !place) {
    return (
      <div aria-label="Loading place details" className="explore-detail" role="status">
        <span className="sr-only">Loading place details…</span>
        <div className="place-gallery-image explore-skeleton-media" />
        <div className="place-detail-body">
          <div className="place-overview">
            <span className="explore-skeleton-line explore-skeleton-eyebrow" />
            <span className="explore-skeleton-line explore-skeleton-detail-title" />
            <span className="explore-skeleton-line explore-skeleton-address" />
            <div className="place-primary-actions">
              <span className="explore-skeleton-button" />
              <span className="explore-skeleton-button" />
            </div>
          </div>
          <div className="explore-panel place-visit-panel">
            <span className="explore-skeleton-line explore-skeleton-title short" />
            <span className="explore-skeleton-line explore-skeleton-address" />
            <span className="explore-skeleton-line explore-skeleton-address short" />
          </div>
        </div>
      </div>
    );
  }
  if (!place) return (
    <div className="explore-search-error explore-results">
      <p role="alert">{result.error ?? "This place is unavailable."}</p>
      <div className="flex flex-wrap gap-2">
        <button
          aria-busy={result.isRetrying}
          aria-label={result.isRetrying ? "Retrying" : "Try again"}
          className="pill-button dark-button explore-retry-pill"
          data-retrying={result.isRetrying ? "true" : undefined}
          disabled={result.isRetrying}
          onClick={result.retry}
          type="button"
        >
          {result.isRetrying ? <span aria-hidden="true" className="app-spinner explore-retry-spinner" /> : null}
          <span className={result.isRetrying ? "explore-retry-label-hidden" : undefined}>Try again</span>
        </button>
        <a className="pill-button accent-button" href={backHref}>{backLabel}</a>
      </div>
    </div>
  );

  const live = "source" in place ? place : null;
  const name = place.name;
  const isSaved = saved.membership.wishlist.has(placeId);
  const mapQuery = new URLSearchParams({
    api: "1",
    query: place.address?.toLowerCase().includes(name.toLowerCase()) ? place.address : [name, place.address].filter(Boolean).join(", "),
  });

  return (
    <article className="explore-detail">
      <a className="text-link place-back" href={backHref}><AppIcon name="back" /> {backLabel}</a>
      {result.error ? (
        <div className="explore-status-banner" data-kind={result.errorKind ?? "other"} role="status">
          <span aria-hidden="true" className="explore-status-icon">
            <AppIcon name={result.errorKind === "offline" ? "wifiOff" : "compass"} />
          </span>
          <div className="explore-status-copy">
            <p className="explore-status-title">{result.errorTitle || "Showing cached details"}</p>
            <p className="explore-status-desc">{result.error}</p>
          </div>
          {result.errorKind !== "not_configured" ? (
            <button
              aria-busy={result.isRetrying}
              aria-label={result.isRetrying ? "Retrying" : "Retry"}
              className="explore-status-retry"
              data-retrying={result.isRetrying ? "true" : undefined}
              disabled={result.isRetrying}
              onClick={result.retry}
              type="button"
            >
              {result.isRetrying ? <span aria-hidden="true" className="app-spinner explore-retry-spinner" /> : <AppIcon name="refresh" />}
              <span className={result.isRetrying ? "explore-retry-label-hidden" : undefined}>Retry</span>
            </button>
          ) : null}
        </div>
      ) : null}
      <PlaceGallery key={placeId} place={place} saved={saved} />
      <div className="place-detail-body">
        <section aria-labelledby="place-name" className="place-overview">
          <header>
            <div className="place-detail-tags">
              {place.category ? <span>{place.category}</span> : null}
              {sample ? <span>Lagos guide</span> : null}
              {live?.rating !== undefined ? <span>Rated {live.rating} / 5 on Google</span> : null}
            </div>
            <h1 className="editorial-title" id="place-name">{name}</h1>
            {place.address ? <p className="place-address"><AppIcon name="pin" /> {place.address}</p> : null}
          </header>
          <div className="place-primary-actions">
            <button className="pill-button dark-button" onClick={() => onPlanVisit(planStopFromPlace(place))} type="button"><AppIcon name="calendar" /> Add to plan</button>
            <button aria-pressed={isSaved} className="place-wishlist-control" onClick={() => saved.toggle("wishlist", placeId)} type="button">
              <AppIcon name="bookmark" /> {isSaved ? "Saved to wishlist" : "Save to wishlist"}
            </button>
          </div>
          {sample?.description ? (
            <section aria-labelledby="about-place" className="place-detail-prose">
              <h2 className="explore-subtitle" id="about-place">About this place</h2>
              <p>{sample.description}</p>
            </section>
          ) : null}
        </section>

        <section aria-labelledby="visit-details" className="explore-panel place-visit-panel">
          <h2 className="explore-subtitle" id="visit-details">Visiting information</h2>
          <dl className="explore-facts">
            <div><dt>Opening hours</dt><dd className="whitespace-pre-line">{live?.openingHours?.trim() || "Hours unavailable. Check with the venue."}</dd></div>
          </dl>
          <div className="place-visit-links">
            <a className="text-link" href={live?.googleMapsUri ?? `https://www.google.com/maps/search/?${mapQuery}`} rel="noopener noreferrer" target="_blank">
              Get directions <AppIcon name="arrow" />
            </a>
            {live?.website ? <a className="text-link" href={live.website} rel="noopener noreferrer" target="_blank">Venue website <AppIcon name="arrow" /></a> : null}
          </div>
          {live ? <PlaceAttribution source={live.source} /> : null}
        </section>

        {sample?.visitTip ? (
          <section aria-labelledby="visit-tip" className="place-detail-prose">
            <h2 className="explore-subtitle" id="visit-tip">Before you go</h2>
            <p>{sample.visitTip}</p>
          </section>
        ) : null}
      </div>
      {live?.source === "google" ? (
        <section aria-labelledby="visit-reviews" className="explore-panel mt-4">
          <h2 className="explore-subtitle" id="visit-reviews">Google reviews</h2>
          {live.reviews?.length ? (
            <ul className="mt-3 grid gap-4">
              {live.reviews.map((review) => (
                <li className="grid gap-1" key={review.id}>
                  <strong>{review.authorUrl ? <a href={review.authorUrl}>{review.name ?? "Google reviewer"}</a> : review.name ?? "Google reviewer"}</strong>
                  <small>{[review.rating && `${review.rating} / 5`, review.published].filter(Boolean).join(" · ")}</small>
                  {review.text ? <p>{review.text}</p> : null}
                  {review.url ? <a href={review.url}>View review on Google Maps</a> : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-2">No Google reviews available for this place.</p>}
        </section>
      ) : null}
    </article>
  );
}
