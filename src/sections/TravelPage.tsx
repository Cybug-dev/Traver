import { useEffect } from "react";
import Navbar from "../components/navigation/Navbar";
import { destinations } from "../data/destinations";
import { fieldNotes } from "./TravelSections";

export default function TravelPage({ path }: { path: string }) {
  const place = destinations.find(({ id }) => path === `/destinations/${id}`);
  const isFieldNotes = path === "/field-notes";
  const isIndex = path === "/destinations";
  const title = place?.name ?? (isFieldNotes ? "Field notes" : isIndex ? "Destination guide" : "Destination not found");

  useEffect(() => {
    document.title = `${title} · Traver`;
  }, [title]);

  return (
    <>
      <a className="skip-link" href="#travel-content">Skip to content</a>
      <Navbar onLanding={false} />
      <main className="travel-page page-shell" id="travel-content" tabIndex={-1}>
        <a className="travel-back" href={place || (!isFieldNotes && !isIndex) ? "/destinations" : isFieldNotes ? "/#field-notes" : "/#destinations"}>
          <span aria-hidden="true">←</span> {place || (!isFieldNotes && !isIndex) ? "All destinations" : "Back to the journal"}
        </a>
        {isFieldNotes ? (
          <>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Field notes</p>
              <h1 className="editorial-title">Before you <em>go.</em></h1>
              <p>Three ways to give yourself a little more room on the road.</p>
            </div>
            <figure className="travel-page-photo">
              <img alt="High-rises and city streets in Lagos at sunset" height="1350" src="/images/editorial/lagos.webp" width="900" />
              <figcaption>Lagos, Nigeria</figcaption>
            </figure>
            <div className="travel-ideas">
              {fieldNotes.map(({ title: noteTitle, copy, tip }) => (
                <article key={noteTitle}>
                  <h2>{noteTitle}</h2>
                  <p>{copy}</p>
                  <p>{tip}</p>
                </article>
              ))}
            </div>
            <a className="pill-button dark-button travel-page-action" href="/#trip-search">Open the planner <span aria-hidden="true" className="diagonal-arrow" /></a>
          </>
        ) : place ? (
          <>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> {place.region}</p>
              <h1 className="editorial-title">{place.name}<em>.</em></h1>
              <p>{place.description}</p>
              <a className="pill-button dark-button" href={`/?destination=${encodeURIComponent(place.id)}#trip-search`}>
                Plan a trip to {place.name} <span aria-hidden="true" className="diagonal-arrow" />
              </a>
            </div>
            <figure className="travel-page-photo">
              <img alt="" src={place.image} style={{ objectPosition: place.position }} />
              <figcaption>{place.name}, {place.region}</figcaption>
            </figure>
            <div className="travel-ideas">
              {place.ideas.map(({ title: ideaTitle, copy }) => (
                <article key={ideaTitle}>
                  <h2>{ideaTitle}</h2>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </>
        ) : isIndex ? (
          <>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Destination guide</p>
              <h1 className="editorial-title">Pick a <em>horizon.</em></h1>
              <p>Explore three places and find ideas for a day there.</p>
            </div>
            <div className="travel-guide-grid">
              {destinations.map((destination) => (
                <a className="travel-guide-card" href={`/destinations/${destination.id}`} key={destination.id}>
                  <img alt="" src={destination.image} style={{ objectPosition: destination.position }} />
                  <div>
                    <p className="section-kicker">{destination.region}</p>
                    <h2>{destination.name} <span aria-hidden="true" className="diagonal-arrow" /></h2>
                  </div>
                </a>
              ))}
            </div>
          </>
        ) : (
          <div className="travel-page-intro">
            <h1 className="editorial-title">Destination not found.</h1>
            <a className="pill-button dark-button" href="/destinations">Explore the destination guide</a>
          </div>
        )}
      </main>
    </>
  );
}
