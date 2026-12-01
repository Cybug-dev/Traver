import { useEffect, useState, type FormEvent } from "react";
import Navbar from "../../components/navigation/Navbar";
import PlaceDetails from "./PlaceDetails";
import { placesUrl, usePlaceRequest, type PlaceSummary } from "./places";
import "./explore.css";

const areas = ["Ikeja", "Lekki", "Victoria Island", "Ikoyi", "Yaba", "Surulere"];
const categories = [
  ["restaurant", "Restaurants"],
  ["cafe", "Cafés"],
  ["park", "Parks"],
  ["art_gallery", "Art galleries"],
  ["event_venue", "Event venues"],
  ["hotel", "Hotels"],
];

export default function ExplorePage({ placeId }: { placeId: string }) {
  const params = new URLSearchParams(window.location.search);
  const backHref = params.size ? `/explore?${params}` : "/explore";

  useEffect(() => {
    document.title = "Explore Lagos · Wakaday";
  }, []);

  return (
    <>
      <a className="skip-link" href="#explore-content">Skip to content</a>
      <Navbar onLanding={false} />
      <main className="travel-page page-shell explore-page" id="explore-content" tabIndex={-1}>
        <a className="travel-back" href={placeId ? backHref : "/#home"}>
          <span aria-hidden="true">←</span> {placeId ? "Back to search" : "Back to Wakaday"}
        </a>
        {placeId ? <PlaceDetails placeId={placeId} /> : <PlaceSearch params={params} />}
      </main>
    </>
  );
}

function PlaceSearch({ params }: { params: URLSearchParams }) {
  const [formError, setFormError] = useState(false);
  const query = params.get("q")?.trim() ?? "";
  const selectedArea = params.get("area") ?? "";
  const selectedCategory = params.get("category") ?? "";
  const area = areas.includes(selectedArea) ? selectedArea : "";
  const category = categories.some(([value]) => value === selectedCategory) ? selectedCategory : "";
  const search = new URLSearchParams({ q: query, area, category });
  const result = usePlaceRequest<{ places?: PlaceSummary[] }>(query || category ? placesUrl(search) : null);
  const places = result.data?.places ?? [];

  function checkSearch(event: FormEvent<HTMLFormElement>) {
    const fields = new FormData(event.currentTarget);
    if (String(fields.get("q") ?? "").trim() || fields.get("category")) return;
    event.preventDefault();
    setFormError(true);
  }

  return (
    <>
      <header className="travel-page-intro">
        <h1 className="editorial-title">Explore <em>Lagos.</em></h1>
        <p>Find a place for your next outing.</p>
      </header>
      <form action="/explore" className="explore-search" method="get" onSubmit={checkSearch} onChange={() => setFormError(false)}>
        <div className="explore-field">
          <label htmlFor="place-query">Place name</label>
          <input defaultValue={query} id="place-query" maxLength={120} name="q" placeholder="e.g. Above" type="search" />
        </div>
        <div className="explore-field">
          <label htmlFor="place-area">Area</label>
          <select defaultValue={area} id="place-area" name="area">
            <option value="">All Lagos</option>
            {areas.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="explore-field">
          <label htmlFor="place-category">Category</label>
          <select defaultValue={category} id="place-category" name="category">
            <option value="">All categories</option>
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <button className="pill-button dark-button" type="submit">Search places</button>
        {formError ? <p className="explore-form-error" role="alert">Enter a place name or choose a category.</p> : null}
      </form>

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
              <h2 className="explore-subtitle">Places found</h2>
              <img alt="Google Maps" className="explore-attribution" src="/google-maps-attribution.svg" />
            </div>
            {places.length ? (
              <ul className="travel-guide-grid">
                {places.map((place) => (
                  <li className="explore-result" key={place.id}>
                    <a className="travel-guide-card explore-result-link" href={`/explore/${encodeURIComponent(place.id)}?${search}`}>
                      <div>
                        {place.primaryTypeDisplayName ? <p className="section-kicker">{place.primaryTypeDisplayName.text}</p> : null}
                        <h3>{place.displayName?.text ?? "Unnamed place"} <span aria-hidden="true" className="diagonal-arrow" /></h3>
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
    </>
  );
}
