import { useEffect, type KeyboardEvent } from "react";
import { mockPlaces, type MockPlace } from "../../data/mockPlaces";
import AppIcon from "../app/AppIcon";
import type { PlanStop } from "../app/plan";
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
  const backHref = `/app/explore${search}`;

  useEffect(() => {
    document.title = place ? `${place.name} · Wakaday` : "Place details · Wakaday";
  }, [place]);

  if (result.loading) return <p className="explore-results" role="status">Loading place details…</p>;
  if (!place) return (
    <div className="explore-search-error explore-results">
      <p role="alert">{result.error ?? "This place is unavailable."}</p>
      <div className="flex flex-wrap gap-2">
        <button className="pill-button dark-button" onClick={result.retry} type="button">Try again</button>
        <a className="pill-button accent-button" href={backHref}>Back to Explore</a>
      </div>
    </div>
  );

  const live = "source" in place ? place : null;
  const name = place.name;
  const isSaved = saved.entries.some((entry) => entry.id === placeId);
  const mapQuery = new URLSearchParams({
    api: "1",
    query: place.address?.toLowerCase().includes(name.toLowerCase()) ? place.address : [name, place.address].filter(Boolean).join(", "),
  });

  return (
    <article className="explore-detail">
      <a className="text-link place-back" href={backHref}><AppIcon name="back" /> Back to Explore</a>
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
            {live ? <PlaceAttribution source={live.source} /> : null}
          </header>
          <section aria-labelledby="about-place">
            <h2 className="explore-subtitle" id="about-place">About this place</h2>
            <p>{sample?.description ?? "Check the venue’s hours and directions to see if it fits your outing."}</p>
          </section>
          {sample ? (
            <section aria-labelledby="why-visit">
              <h2 className="explore-subtitle" id="why-visit">Make the most of your visit</h2>
              <ul className="place-visit-ideas">
                {sample.ideas.map(({ title, copy }) => <li key={title}><strong>{title}</strong><p>{copy}</p></li>)}
              </ul>
            </section>
          ) : null}
        </section>

        <section aria-labelledby="visit-details" className="explore-panel place-visit-panel">
          <h2 className="explore-subtitle" id="visit-details">Plan your visit</h2>
          <dl className="explore-facts">
            <div><dt>Opening hours</dt><dd className="whitespace-pre-line">{live?.openingHours ?? "Check with the venue before you go."}</dd></div>
            {live?.website ? <div><dt>Website</dt><dd><a href={live.website} rel="noopener noreferrer" target="_blank">Visit venue website</a></dd></div> : null}
          </dl>
          <button className="pill-button dark-button" onClick={() => onPlanVisit({
            name, ...(live ? { placeId } : {}), ...(live?.source === "geoapify" ? { source: "geoapify" } : {}), ...(place.address ? { area: place.address } : {}),
          })} type="button"><AppIcon name="calendar" /> Add to plan</button>
          <button aria-pressed={isSaved} className="place-wishlist-control" onClick={() => saved.toggleSaved(placeId)} type="button">
            <AppIcon name="bookmark" /> {isSaved ? "Saved to wishlist" : "Add to wishlist"}
          </button>
          <a className="text-link place-map-link" href={live?.googleMapsUri ?? `https://www.google.com/maps/search/?${mapQuery}`} rel="noopener noreferrer" target="_blank">
            Get directions <AppIcon name="arrow" />
          </a>
        </section>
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
