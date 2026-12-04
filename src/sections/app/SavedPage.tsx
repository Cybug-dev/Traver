import { useEffect, useMemo, useRef, useState } from "react";
import { mockPlaces, type MockPlace } from "../../data/mockPlaces";
import { PlaceCard } from "../explore/DiscoveryCards";
import { placesUrl, type PlaceSummary } from "../explore/places";
import AppIcon from "./AppIcon";
import type { Collection, SavedPlaces } from "./savedPlaces";

const sortOptions = [
  { value: "recent", label: "Recently saved" },
  { value: "oldest", label: "Oldest saved" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
] as const;
type Sort = (typeof sortOptions)[number]["value"];
type ResolvedPlace = PlaceSummary | MockPlace;
type Lookup = { place: PlaceSummary } | { error: true };

const guides = new Map(mockPlaces.map((place) => [place.id, place]));
const nameOrder = new Intl.Collator(undefined, { sensitivity: "base" });
const requestBatchSize = 6;

function searchable(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function SavedSort({ value, onChange }: { value: Sort; onChange: (value: Sort) => void }) {
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  function close(restoreFocus: boolean) {
    if (details.current) details.current.open = false;
    if (restoreFocus) trigger.current?.focus();
  }

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && details.current && !details.current.contains(event.target)) {
        details.current.open = false;
      }
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, []);

  return (
    <details className="saved-sort" ref={details} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(false);
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && details.current?.open) {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    }}>
      <summary ref={trigger}><AppIcon name="filter" /> Sort</summary>
      <div aria-label="Sort saved places" className="saved-sort-menu" role="group">
        {sortOptions.map(({ value: option, label }) => (
          <button aria-pressed={value === option} key={option} onClick={() => {
            onChange(option);
            close(true);
          }} type="button">
            {label}{value === option ? <span aria-hidden="true" className="saved-sort-marker" /> : null}
          </button>
        ))}
      </div>
    </details>
  );
}

export default function SavedPage({ saved, search, onSearchChange }: {
  saved: SavedPlaces;
  search: string;
  onSearchChange: (search: string) => void;
}) {
  const params = new URLSearchParams(search);
  const collection: Collection = params.get("view") === "favorites" ? "favorites" : "wishlist";
  const favorites = collection === "favorites";
  const collectionLabel = favorites ? "Favorites" : "Wishlist";
  const entries = saved.collections[collection];
  const query = params.get("q")?.slice(0, 120) ?? "";
  const sort = sortOptions.find(({ value }) => value === params.get("sort"))?.value ?? "recent";
  const searchInput = useRef<HTMLInputElement>(null);
  const [lookups, setLookups] = useState<ReadonlyMap<string, Lookup>>(() => new Map());
  const cache = useRef(lookups);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const pending = entries.filter(({ id }) => !guides.has(id) && !cache.current.has(id));
    if (!pending.length) return;
    const controller = new AbortController();

    async function load() {
      for (let cursor = 0; cursor < pending.length && !controller.signal.aborted; cursor += requestBatchSize) {
        const batch = pending.slice(cursor, cursor + requestBatchSize);
        const results = await Promise.all(batch.map(async ({ id }): Promise<[string, Lookup]> => {
          try {
            const response = await fetch(placesUrl({ id, summary: "1" }), { signal: controller.signal });
            if (response.ok) {
              const place = await response.json() as PlaceSummary;
              if (typeof place.name === "string" && place.name.trim()) {
                return [id, { place: { ...place, id } }];
              }
            }
          } catch {
            // The place stays saved even when its provider cannot return details.
          }
          return [id, { error: true }];
        }));
        if (!controller.signal.aborted) {
          cache.current = new Map([...cache.current, ...results]);
          setLookups(cache.current);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt, entries]);

  function retry(ids: string[]) {
    const next = new Map(cache.current);
    ids.forEach((id) => next.delete(id));
    cache.current = next;
    setLookups(next);
    setAttempt((value) => value + 1);
  }

  const trimmedQuery = query.trim();
  const rows = useMemo(() => {
    const words = searchable(trimmedQuery).split(/\s+/).filter(Boolean);
    const sorted = entries.map((entry, order) => {
      const lookup = lookups.get(entry.id);
      const place: ResolvedPlace | undefined = guides.get(entry.id) ?? (lookup && "place" in lookup ? lookup.place : undefined);
      const text = place ? searchable([place.name, place.address, place.category, "aliases" in place ? place.aliases : undefined].filter(Boolean).join(" ")) : "";
      return { ...entry, order, place, hasError: Boolean(lookup && "error" in lookup), matches: words.every((word) => text.includes(word)) };
    });

    sorted.sort((a, b) => {
      if (sort === "name-asc" || sort === "name-desc") {
        if (!a.place || !b.place) return Number(!a.place) - Number(!b.place);
        return nameOrder.compare(a.place.name, b.place.name) * (sort === "name-asc" ? 1 : -1);
      }
      // Keep undated saves in their original order. New saves use actual dates.
      if (a.savedAt === undefined && b.savedAt === undefined) return a.order - b.order;
      const dateOrder = (a.savedAt ?? 0) - (b.savedAt ?? 0) || a.order - b.order;
      return sort === "oldest" ? dateOrder : -dateOrder;
    });
    return sorted;
  }, [entries, lookups, sort, trimmedQuery]);

  const visible = trimmedQuery ? rows.filter(({ matches }) => matches) : rows;
  const loading = rows.some(({ place, hasError }) => !place && !hasError);
  const unavailable = rows.filter(({ hasError }) => hasError);
  const resultCount = visible.length;
  function collectionHref(view: Collection) {
    const next = new URLSearchParams(search);
    if (view === "favorites") next.set("view", view);
    else next.delete("view");
    return next.size ? `/app/saved?${next}` : "/app/saved";
  }

  function updateSearch(key: "q" | "sort", value: string) {
    const next = new URLSearchParams(search);
    if (value && !(key === "sort" && value === "recent")) next.set(key, value);
    else next.delete(key);
    onSearchChange(next.size ? `?${next}` : "");
  }

  function clearSearch() {
    updateSearch("q", "");
    searchInput.current?.focus();
  }

  return (
    <div className="saved-page">
      <header className="app-intro">
        <h1 className="editorial-title">Saved <em>places.</em></h1>
        <p>Keep places you want to visit on your wishlist and places you especially like in favorites.</p>
      </header>
      <nav aria-label="Saved places views" className="saved-views" data-tour="saved-collections">
        <a aria-current={!favorites ? "page" : undefined} href={collectionHref("wishlist")}><AppIcon name="bookmark" /> Wishlist <span>{saved.collections.wishlist.length}</span></a>
        <a aria-current={favorites ? "page" : undefined} href={collectionHref("favorites")}><AppIcon name="heart" /> Favorites <span>{saved.collections.favorites.length}</span></a>
      </nav>
      <div aria-atomic="true" aria-live="polite" className="saved-collection-heading">
        <h2 className="app-section-title" key={collection}>Your {favorites ? "favorites" : "wishlist"}</h2>
        <span>{entries.length} {entries.length === 1 ? "place" : "places"}</span>
      </div>
      {entries.length ? (
        <>
          <div className="saved-toolbar">
            <div className="app-search" role="search">
              <label className="app-search-field">
                <AppIcon name="search" />
                <span className="sr-only">Search {collectionLabel}</span>
                <input maxLength={120} onChange={(event) => updateSearch("q", event.target.value)} placeholder="Search saved places" ref={searchInput} type="search" value={query} />
              </label>
              {query ? <button aria-label="Clear saved search" className="saved-icon-control" onClick={clearSearch} type="button"><AppIcon name="close" /></button> : null}
            </div>
            <SavedSort key={collection} onChange={(next) => updateSearch("sort", next)} value={sort} />
          </div>

          <p className={trimmedQuery && loading ? "saved-search-status" : "sr-only"} role="status">
            {trimmedQuery ? (loading ? "Checking more saved places…" : resultCount ? `${resultCount} ${resultCount === 1 ? "match" : "matches"}` : "No saved places match your search.") : ""}
          </p>
          {visible.length ? (
            <ul aria-label={collectionLabel} className="saved-grid explore-reveal" key={collection}>
              {visible.map(({ id, place, hasError }) => place
                ? <PlaceCard key={id} place={place} saved={saved} savedView={collection} search={search} />
                : (
                  <li className="app-pick saved-unavailable" key={id}>
                    <div aria-hidden="true" className="app-pick-image place-picture-placeholder"><AppIcon name="pin" /></div>
                    <div>
                      <p>{hasError ? "Place details unavailable" : "Loading saved place…"}</p>
                      {hasError ? <div className="saved-unavailable-actions">
                        <button aria-label="Retry place details" className="text-link" onClick={() => retry([id])} type="button">Try again</button>
                        <button aria-label={`Remove unavailable place from ${collection}`} className="saved-icon-control" onClick={() => saved.toggle(collection, id, true)} type="button"><AppIcon name="close" /></button>
                      </div> : null}
                    </div>
                  </li>
                ))}
            </ul>
          ) : !loading ? (
            <section className="saved-empty">
              <h2 className="app-section-title">No matching saved places</h2>
              <p>Try another place name, location, or category in your {collection}.</p>
              <button className="pill-button dark-button" onClick={clearSearch} type="button">Clear search</button>
            </section>
          ) : null}
          {trimmedQuery && unavailable.length ? (
            <div className="saved-search-status">
              Some saved places couldn’t be checked.{" "}
              <button className="text-link" onClick={() => retry(unavailable.map(({ id }) => id))} type="button">Retry unavailable places</button>
            </div>
          ) : null}
        </>
      ) : (
        <section className="saved-empty">
          <h2 className="app-section-title">{favorites ? "No favorites yet" : "Your wishlist is empty"}</h2>
          <p>{favorites ? "Tap the heart on places you especially like." : "Use the bookmark on a place you’d like to visit."}</p>
          <a className="pill-button dark-button" href="/app/explore">Explore places</a>
        </section>
      )}
    </div>
  );
}
