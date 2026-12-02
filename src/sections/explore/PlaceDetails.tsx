import { useEffect, useState } from "react";
import type { PlanStop } from "../app/plan";
import { placesUrl, usePlaceRequest, type PlaceDetailsData, type PlacePhoto } from "./places";

function priceText(range: PlaceDetailsData["priceRange"]) {
  function format(price: NonNullable<typeof range>["startPrice"]) {
    if (!price?.currencyCode || !/^[A-Z]{3}$/.test(price.currencyCode)) return "";
    const amount = Number(price.units ?? 0) + (price.nanos ?? 0) / 1_000_000_000;
    return Number.isFinite(amount)
      ? new Intl.NumberFormat("en-NG", { style: "currency", currency: price.currencyCode }).format(amount)
      : "";
  }

  const start = format(range?.startPrice);
  const end = format(range?.endPrice);
  if (start && end) return start === end ? start : `${start}–${end}`;
  if (start) return `From ${start}`;
  if (end) return `Up to ${end}`;
  return "Price unavailable";
}

function PlaceGallery({ photos, placeName }: { photos: PlacePhoto[]; placeName: string }) {
  const [index, setIndex] = useState(0);
  const [failedPhoto, setFailedPhoto] = useState("");
  const photo = photos[index];

  if (!photo) return <p className="explore-panel">No photos available for this place.</p>;

  return (
    <figure aria-label={`Photos of ${placeName}`} className="explore-gallery">
      <div className="explore-photo">
        {failedPhoto === photo.name ? (
          <p role="status">This photo is unavailable.</p>
        ) : (
          <img
            alt={`${placeName}, photo ${index + 1}`}
            key={photo.name}
            onError={() => setFailedPhoto(photo.name)}
            src={placesUrl({ photo: photo.name })}
          />
        )}
      </div>
      <figcaption>
        <div className="explore-photo-credit">
          {photo.authorAttributions?.map(({ displayName, uri }) => uri
            ? <a href={uri} key={uri}>{displayName ?? "Photographer"}</a>
            : <span key={displayName}>{displayName}</span>)}
          {photo.googleMapsUri ? <a href={photo.googleMapsUri}>View photo on Google Maps</a> : null}
        </div>
        {photos.length > 1 ? (
          <div className="explore-gallery-controls">
            <button
              aria-label="Previous photo"
              onClick={() => setIndex((current) => (current - 1 + photos.length) % photos.length)}
              type="button"
            >←</button>
            <span aria-live="polite">{index + 1} / {photos.length}</span>
            <button
              aria-label="Next photo"
              onClick={() => setIndex((current) => (current + 1) % photos.length)}
              type="button"
            >→</button>
          </div>
        ) : null}
      </figcaption>
    </figure>
  );
}

export default function PlaceDetails({ placeId, onPlanVisit }: { placeId: string; onPlanVisit: (stop: PlanStop) => void }) {
  const result = usePlaceRequest<PlaceDetailsData>(placesUrl({ id: placeId }));
  const place = result.data;
  const name = place?.displayName?.text ?? "Place details";

  useEffect(() => {
    if (place) document.title = `${name} · Wakaday`;
  }, [name, place]);

  if (result.loading) return <p className="explore-results" role="status">Loading place details…</p>;
  if (!place) return (
    <div className="explore-search-error explore-results">
      <p role="alert">{result.error}</p>
      <button className="pill-button dark-button" onClick={result.retry} type="button">Try again</button>
    </div>
  );

  const hours = place.regularOpeningHours?.weekdayDescriptions ?? [];
  const reviews = place.reviews ?? [];

  return (
    <article className="explore-detail">
      <header className="travel-page-intro">
        {place.primaryTypeDisplayName ? <p className="section-kicker">{place.primaryTypeDisplayName.text}</p> : null}
        <h1 className="editorial-title">{name}</h1>
        {place.formattedAddress ? <p>{place.formattedAddress}</p> : null}
        <img alt="Google Maps" className="explore-attribution" src="/google-maps-attribution.svg" />
      </header>

      <div className="explore-detail-layout">
        <PlaceGallery key={placeId} photos={place.photos ?? []} placeName={name} />
        <section aria-labelledby="visit-details" className="explore-panel">
          <h2 className="explore-subtitle" id="visit-details">Plan your visit</h2>
          <dl className="explore-facts">
            <div>
              <dt>Price range</dt>
              <dd>{priceText(place.priceRange)}</dd>
            </div>
            <div>
              <dt>Opening hours</dt>
              <dd>
                {hours.length
                  ? <ul>{hours.map((day) => <li key={day}>{day}</li>)}</ul>
                  : "Hours unavailable"}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            {place.displayName?.text ? (
              <button className="pill-button accent-button" onClick={() => onPlanVisit({
                name, placeId, ...(place.formattedAddress ? { area: place.formattedAddress } : {}),
              })} type="button">Add to plan</button>
            ) : null}
            {place.googleMapsUri ? (
              <a className="pill-button dark-button" href={place.googleMapsUri}>Open in Google Maps <span aria-hidden="true" className="diagonal-arrow" /></a>
            ) : null}
          </div>
        </section>
      </div>

      <section aria-labelledby="google-reviews" className="explore-reviews">
        <h2 className="explore-subtitle" id="google-reviews">Google reviews</h2>
        {place.rating !== undefined ? (
          <p className="explore-rating">{place.rating} / 5{place.userRatingCount ? ` · ${place.userRatingCount} ratings` : ""}</p>
        ) : null}
        {reviews.length ? (
          <ul className="travel-guide-grid">
            {reviews.map((review) => (
              <li className="explore-panel explore-review" key={review.name}>
                <p>
                  {review.authorAttribution?.uri
                    ? <a href={review.authorAttribution.uri}>{review.authorAttribution.displayName ?? "Google reviewer"}</a>
                    : <strong>{review.authorAttribution?.displayName ?? "Google reviewer"}</strong>}
                </p>
                <p className="explore-credit">
                  {[review.rating === undefined ? "" : `${review.rating} / 5`, review.relativePublishTimeDescription].filter(Boolean).join(" · ")}
                </p>
                {review.text?.text ? <p>{review.text.text}</p> : null}
                {review.googleMapsUri ? <a className="explore-review-source" href={review.googleMapsUri}>View review on Google Maps</a> : null}
              </li>
            ))}
          </ul>
        ) : <p>No Google reviews yet.</p>}
      </section>
      {place.attributions?.length ? (
        <div className="explore-credit">
          {place.attributions.map(({ provider, providerUri }) => providerUri
            ? <a href={providerUri} key={providerUri}>{provider ?? "Data source"}</a>
            : <span key={provider}>{provider}</span>)}
        </div>
      ) : null}
    </article>
  );
}
