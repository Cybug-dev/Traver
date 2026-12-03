import { useEffect } from "react";
import Navbar from "../components/navigation/Navbar";
import { destinations, type EditorialPhoto } from "../data/destinations";
import { travelerStories } from "../data/travelerStories";
import { fieldNotes, fieldNotesPhoto } from "./TravelSections";

function PlacePhoto({ photo, caption }: { photo: EditorialPhoto; caption?: string }) {
  return (
    <figure className="travel-page-photo">
      <img alt={photo.imageAlt} src={photo.image} style={{ objectPosition: photo.position }} />
      <figcaption>{photo.photoCaption ?? caption}</figcaption>
    </figure>
  );
}

export default function TravelPage({ path }: { path: string }) {
  const place = destinations.find(({ id }) => path === `/destinations/${id}`);
  const isFieldNotes = path === "/field-notes";
  const isIndex = path === "/destinations";
  const isStoryIndex = path === "/stories";
  const isStoryPath = isStoryIndex || path.startsWith("/stories/");
  const story = travelerStories.find(({ id }) => path === `/stories/${id}`);
  const fallbackTitle = isStoryPath ? "Story not found" : "Place guide not found";
  const title = story?.title ?? place?.name ?? (isStoryIndex ? "Lagos stories" : isFieldNotes ? "Field notes" : isIndex ? "Lagos picks" : fallbackTitle);
  const back = isStoryPath
    ? { href: isStoryIndex ? "/#traveler-stories" : "/stories", label: isStoryIndex ? "Back to Wakaday" : "All stories" }
    : isFieldNotes || isIndex
      ? { href: isFieldNotes ? "/#field-notes" : "/#destinations", label: "Back to Wakaday" }
      : { href: "/destinations", label: "All Lagos picks" };

  useEffect(() => {
    document.title = `${title} · Wakaday`;
  }, [title]);

  return (
    <>
      <a className="skip-link" href="#travel-content">Skip to content</a>
      <Navbar onLanding={false} />
      <main className="travel-page page-shell" id="travel-content" tabIndex={-1}>
        <a className="travel-back" href={back.href}>
          <span aria-hidden="true">←</span> {back.label}
        </a>
        {story ? (
          <article>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> {story.place.region}</p>
              <h1 className="editorial-title">{story.title}<em>.</em></h1>
              <p>{story.summary}</p>
            </div>
            <PlacePhoto photo={story.photo ?? story.place} caption={`${story.place.name}, ${story.place.region}`} />
            <div className="story-prose">
              {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <a className="pill-button dark-button" href={`/destinations/${story.place.id}`}>
                See the {story.place.name} guide <span aria-hidden="true" className="diagonal-arrow" />
              </a>
            </div>
          </article>
        ) : isStoryIndex ? (
          <>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Lagos stories</p>
              <h1 className="editorial-title">Plans you <em>can borrow.</em></h1>
              <p>Short reads with ideas for your next day out in Lagos.</p>
            </div>
            <div className="travel-guide-grid">
              {travelerStories.map((entry) => (
                <a className="travel-guide-card story-index-card" href={`/stories/${entry.id}`} key={entry.id}>
                  <img alt="" loading="lazy" src={entry.photo?.image ?? entry.place.image} />
                  <div>
                    <p className="section-kicker">{entry.place.region}</p>
                    <h2>{entry.title} <span aria-hidden="true" className="diagonal-arrow" /></h2>
                    <p>{entry.summary}</p>
                    {entry.photo?.photoCaption ? <small>{entry.photo.photoCaption}</small> : null}
                  </div>
                </a>
              ))}
            </div>
          </>
        ) : isFieldNotes ? (
          <>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Field notes</p>
              <h1 className="editorial-title">Before you <em>go.</em></h1>
              <p>A few things to sort out before you head out in Lagos.</p>
            </div>
            <PlacePhoto photo={fieldNotesPhoto} />
            <div className="travel-ideas">
              {fieldNotes.map(({ title: noteTitle, copy, tip }) => (
                <article key={noteTitle}>
                  <h2>{noteTitle}</h2>
                  <p>{copy}</p>
                  <p>{tip}</p>
                </article>
              ))}
            </div>
            <a className="pill-button dark-button travel-page-action" href="/app/plan">Open the planner <span aria-hidden="true" className="diagonal-arrow" /></a>
          </>
        ) : place ? (
          <>
            <div className="travel-page-intro">
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> {place.region}</p>
              <h1 className="editorial-title">{place.name}<em>.</em></h1>
              <p>{place.description}</p>
              <a className="pill-button dark-button" href={`/?destination=${encodeURIComponent(place.id)}#trip-search`}>
                Pick this place <span aria-hidden="true" className="diagonal-arrow" />
              </a>
            </div>
            <PlacePhoto photo={place} caption={`${place.name}, ${place.region}`} />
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
              <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Lagos picks</p>
              <h1 className="editorial-title">Places <em>to go.</em></h1>
              <p>Pick a spot and see what you can do there.</p>
            </div>
            <div className="travel-guide-grid">
              {destinations.map((destination) => (
                <a className="travel-guide-card" href={`/destinations/${destination.id}`} key={destination.id}>
                  <img alt="" src={destination.image} style={{ objectPosition: destination.position }} />
                  <div>
                    <p className="section-kicker">{destination.region}</p>
                    <h2>{destination.name} <span aria-hidden="true" className="diagonal-arrow" /></h2>
                    {destination.photoCaption ? <small>{destination.photoCaption}</small> : null}
                  </div>
                </a>
              ))}
            </div>
          </>
        ) : (
          <div className="travel-page-intro">
            <h1 className="editorial-title">{fallbackTitle}.</h1>
            <a className="pill-button dark-button" href={back.href}>{back.label}</a>
          </div>
        )}
      </main>
    </>
  );
}
