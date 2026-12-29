import { useEffect, useMemo, useRef, useState } from "react";
import { mockPlaces, type MockPlace } from "../../data/mockPlaces";
import { PlaceCard } from "../explore/DiscoveryCards";
import {
  getPlaceCacheScope,
  readSavedSummaryCache,
  writeSavedSummaryCache,
} from "../explore/placeCache";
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
type Lookup = { place: PlaceSummary; stale?: boolean } | { error: true; place?: PlaceSummary };

const guides = new Map(mockPlaces.map((place) => [place.id, place]));
const nameOrder = new Intl.Collator(undefined, { sensitivity: "base" });
const requestBatchSize = 6;

function searchable(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function hydrateSavedSummaries(entries: readonly { id: string }[], scope: string, online: boolean): Map<string, Lookup> {
  const initial = new Map<string, Lookup>();
  for (const { id } of entries) {
    if (guides.has(id)) continue;
    const cached = readSavedSummaryCache<PlaceSummary>(id, { scope, online });
    if (cached) initial.set(id, { place: cached.data, stale: cached.stale });
  }
  return initial;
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

function SavedCardSkeleton() {
  return (
    <li aria-hidden="true" className="app-pick saved-skeleton">
      <div className="app-pick-link">
        <div className="app-pick-image explore-skeleton-media" />
        <div className="app-pick-copy">
          <span className="explore-skeleton-line explore-skeleton-title" />
          <span className="explore-skeleton-line explore-skeleton-address" />
          <span className="explore-skeleton-line explore-skeleton-address short" />
        </div>
      </div>
      <div className="place-collections">
        <span className="explore-skeleton-circle" />
        <span className="explore-skeleton-circle" />
      </div>
    </li>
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
  const cacheScope = useMemo(() => getPlaceCacheScope(), []);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [lookups, setLookups] = useState<ReadonlyMap<string, Lookup>>(() => hydrateSavedSummaries(entries, cacheScope, online));
  const cache = useRef(lookups);
  const [attempt, setAttempt] = useState({ count: 0, force: false });
  const [retrying, setRetrying] = useState(false);
  const inFlight = useRef(false);
  const wasOnline = useRef(online);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Hydrate newly added entries from the scoped summary cache without clobbering fetched ones.
  useEffect(() => {
    const hydrated = hydrateSavedSummaries(entries, cacheScope, online);
    let changed = false;
    const next = new Map(cache.current);
    for (const [id, value] of hydrated.entries()) {
      if (!next.has(id)) {
        next.set(id, value);
        changed = true;
      }
    }
    if (changed) {
      cache.current = next;
      setLookups(next);
    }
  }, [entries, cacheScope, online]);

  // Refresh failed/stale saved entries once when connectivity returns.
  useEffect(() => {
    const reconnected = !wasOnline.current && online;
    wasOnline.current = online;
    if (!reconnected || inFlight.current) return;
    const next = new Map(cache.current);
    let cleared = false;
    for (const { id } of entries) {
      const current = next.get(id);
      if (current && ("error" in current || current.stale)) {
        if ("error" in current && !current.place) next.delete(id);
        cleared = true;
      }
    }
    if (cleared) {
      cache.current = next;
      setLookups(next);
      setAttempt((prev) => ({ count: prev.count + 1, force: false }));
    }
  }, [online, entries]);

  useEffect(() => {
    const pending = entries.filter(({ id }) => {
      if (guides.has(id)) return false;
      const existing = cache.current.get(id);
      if (!existing) return true;
      if ("error" in existing) return false;
      return Boolean(existing.stale && online);
    });
    if (!pending.length) {
      setRetrying(false);
      return;
    }

    const browserOnline = typeof navigator === "undefined" ? true : navigator.onLine;
    if (!attempt.force && !browserOnline) {
      setOnline(false);
      const next = new Map(cache.current);
      for (const { id } of pending) {
        const existing = next.get(id);
        if (!existing) next.set(id, { error: true });
      }
      cache.current = next;
      setLookups(next);
      return;
    }

    const controller = new AbortController();
    inFlight.current = true;

    async function load() {
      try {
        for (let cursor = 0; cursor < pending.length && !controller.signal.aborted; cursor += requestBatchSize) {
          const batch = pending.slice(cursor, cursor + requestBatchSize);
          const results = await Promise.all(batch.map(async ({ id }): Promise<[string, Lookup]> => {
            const existing = cache.current.get(id);
            const fallbackCached = (existing && "place" in existing ? existing.place : undefined)
              ?? readSavedSummaryCache<PlaceSummary>(id, { scope: cacheScope, online: false })?.data;
            try {
              const response = await fetch(placesUrl({ id, summary: "1" }), {
                signal: controller.signal,
                ...(attempt.force ? { cache: "no-store" as const } : {}),
              });
              if (response.ok) {
                const place = await response.json() as PlaceSummary;
                if (typeof place.name === "string" && place.name.trim()) {
                  const normalized = { ...place, id };
                  writeSavedSummaryCache(id, normalized, { scope: cacheScope });
                  return [id, { place: normalized, stale: false }];
                }
              }
            } catch {
              // Keep any previously cached summary intact if refresh fails.
            }
            return fallbackCached ? [id, { error: true, place: fallbackCached }] : [id, { error: true }];
          }));
          if (!controller.signal.aborted) {
            cache.current = new Map([...cache.current, ...results]);
            setLookups(cache.current);
          }
        }
      } finally {
        inFlight.current = false;
        if (!controller.signal.aborted) setRetrying(false);
      }
    }

    void load();
    return () => {
      controller.abort();
      inFlight.current = false;
    };
  }, [attempt, entries, cacheScope, online]);

  function retryUnavailable(ids: string[]) {
    if (inFlight.current || retrying || !ids.length) return;
    const next = new Map(cache.current);
    ids.forEach((id) => {
      const existing = next.get(id);
      if (existing && "place" in existing && existing.place) {
        next.set(id, { place: existing.place, stale: true });
      } else {
        next.delete(id);
      }
    });
    cache.current = next;
    setLookups(next);
    setRetrying(true);
    setAttempt((value) => ({ count: value.count + 1, force: true }));
  }

  const trimmedQuery = query.trim();
  const rows = useMemo(() => {
    const words = searchable(trimmedQuery).split(/\s+/).filter(Boolean);
    const sorted = entries.map((entry, order) => {
      const lookup = lookups.get(entry.id);
      const place: ResolvedPlace | undefined = guides.get(entry.id) ?? (lookup?.place);
      const text = place ? searchable([place.name, place.address, place.category, "aliases" in place ? place.aliases : undefined].filter(Boolean).join(" ")) : "";
      return {
        ...entry,
        order,
        place,
        hasError: Boolean(lookup && "error" in lookup),
        matches: words.every((word) => text.includes(word)),
      };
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
  const visibleCards = visible.filter(({ place, hasError }) => Boolean(place) || !hasError);
  const resolvedCards = visible.filter(({ place }) => Boolean(place));
  const loading = rows.some(({ place, hasError }) => !place && !hasError);
  const unavailable = rows.filter(({ hasError }) => hasError);
  const uncachedFailures = unavailable.filter(({ place }) => !place);
  const resultCount = resolvedCards.length;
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

          {unavailable.length && (visibleCards.length > 0 || !trimmedQuery) ? (
            <div className="explore-status-banner" data-kind={!online ? "offline" : "other"} role="status">
              <span aria-hidden="true" className="explore-status-icon">
                <AppIcon name={!online ? "wifiOff" : "compass"} />
              </span>
              <div className="explore-status-copy">
                <p className="explore-status-title">
                  {!online ? "You’re offline" : "Some saved details couldn’t be loaded"}
                </p>
                <p className="explore-status-desc">
                  {resolvedCards.length > 0
                    ? `Showing ${resolvedCards.length} available ${resolvedCards.length === 1 ? "place" : "places"}.${uncachedFailures.length ? ` ${uncachedFailures.length} couldn’t be loaded right now.` : ""}`
                    : "Saved place details couldn’t be loaded right now. Check your connection and try again."}
                </p>
              </div>
              <button
                aria-busy={retrying}
                aria-label={retrying ? "Retrying" : "Retry"}
                className="explore-status-retry"
                data-retrying={retrying ? "true" : undefined}
                disabled={retrying}
                onClick={() => retryUnavailable(unavailable.map(({ id }) => id))}
                type="button"
              >
                {retrying ? <span aria-hidden="true" className="app-spinner explore-retry-spinner" /> : <AppIcon name="refresh" />}
                <span className={retrying ? "explore-retry-label-hidden" : undefined}>Retry</span>
              </button>
            </div>
          ) : null}

          {visibleCards.length ? (
            <ul aria-label={collectionLabel} className="saved-grid explore-reveal" key={collection}>
              {visibleCards.map(({ id, place }) => place
                ? <PlaceCard key={id} place={place} saved={saved} savedView={collection} search={search} />
                : <SavedCardSkeleton key={id} />)}
            </ul>
          ) : !loading ? (
            trimmedQuery ? (
              <section className="saved-empty">
                <h2 className="app-section-title">No matching saved places</h2>
                <p>Try another place name, location, or category in your {collection}.</p>
                <button className="pill-button dark-button" onClick={clearSearch} type="button">Clear search</button>
              </section>
            ) : (
              <section className="saved-empty">
                <h2 className="app-section-title">{!online ? "You’re offline" : "Couldn’t load saved places"}</h2>
                <p>We couldn’t retrieve details for your saved places right now. Your saved list is safe — try again when you’re back online.</p>
                <button
                  aria-busy={retrying}
                  aria-label={retrying ? "Retrying" : "Retry"}
                  className="pill-button dark-button explore-retry-pill"
                  data-retrying={retrying ? "true" : undefined}
                  disabled={retrying}
                  onClick={() => retryUnavailable(unavailable.map(({ id }) => id))}
                  type="button"
                >
                  {retrying ? <span aria-hidden="true" className="app-spinner explore-retry-spinner" /> : null}
                  <span className={retrying ? "explore-retry-label-hidden" : undefined}>Retry</span>
                </button>
              </section>
            )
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
