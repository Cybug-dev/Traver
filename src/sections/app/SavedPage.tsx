import { mockPlaces } from "../../data/mockPlaces";
import { PlaceCard } from "../explore/DiscoveryCards";
import { placesUrl, usePlaceRequest, type PlaceDetailsData } from "../explore/places";
import AppIcon from "./AppIcon";
import type { SavedPlaces } from "./savedPlaces";

function SavedCard({ id, saved }: { id: string; saved: SavedPlaces }) {
  const sample = mockPlaces.find((place) => place.id === id);
  const result = usePlaceRequest<PlaceDetailsData>(sample ? null : placesUrl({ id }));
  const place = sample ?? result.data;
  if (place) return <PlaceCard place={place} removable saved={saved} />;

  return (
    <li className="saved-empty">
      {result.loading ? <p role="status">Loading saved place…</p> : (
        <>
          <p>This saved place couldn’t be loaded.</p>
          <div className="flex flex-wrap gap-4">
            <button className="text-link" onClick={result.retry} type="button">Try again</button>
            <button className="text-link" onClick={() => saved.toggleSaved(id)} type="button">Remove from wishlist</button>
          </div>
        </>
      )}
    </li>
  );
}

export default function SavedPage({ saved, search }: { saved: SavedPlaces; search: string }) {
  const favorites = saved.entries.filter((place) => place.favorite);
  const favoritesOnly = new URLSearchParams(search).get("view") === "favorites";
  const visible = favoritesOnly ? favorites : saved.entries;

  return (
    <>
      <header className="app-intro">
        <h1 className="editorial-title">Saved <em>places.</em></h1>
        <p>Keep places you’d like to visit, and heart the ones you’re most excited about.</p>
      </header>
      <nav aria-label="Saved places views" className="saved-views">
        <a aria-current={!favoritesOnly ? "page" : undefined} href="/app/saved"><AppIcon name="bookmark" /> Wishlist <span>{saved.entries.length}</span></a>
        <a aria-current={favoritesOnly ? "page" : undefined} href="/app/saved?view=favorites"><AppIcon name="heart" /> Favorites <span>{favorites.length}</span></a>
      </nav>
      {visible.length ? (
        <ul aria-label={favoritesOnly ? "Favorites" : "Wishlist"} className="explore-place-grid mt-4">
          {visible.map(({ id }) => <SavedCard id={id} key={id} saved={saved} />)}
        </ul>
      ) : (
        <section className="saved-empty mt-4">
          <AppIcon name={favoritesOnly ? "heart" : "bookmark"} />
          <h2 className="app-section-title">{favoritesOnly ? "No favorites yet" : "Your wishlist is empty"}</h2>
          <p>{favoritesOnly ? "Tap the heart on a place to find it here." : "Save a place from Explore and it’ll be here when you’re ready to plan."}</p>
          <a className="pill-button dark-button" href="/app/explore">Explore places</a>
        </section>
      )}
      <p className="saved-note">Saved on this browser.</p>
    </>
  );
}
