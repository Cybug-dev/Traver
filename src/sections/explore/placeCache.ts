export const PLACE_CACHE_STALE_MS = 60 * 1000;
export const PLACE_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_SEARCH_ENTRIES = 36;
const MAX_SUMMARY_ENTRIES = 60;
const SEARCH_STORAGE_KEY = "wakaday.placeCache.v1";
const SUMMARY_STORAGE_KEY = "wakaday.savedSummaries.v1";
const SCOPE_STORAGE_KEY = "wakaday.cacheScope.v1";
const SCROLL_STORAGE_KEY = "wakaday.exploreScroll.v1";

export type PlaceCacheEntry<T> = {
  data: T;
  cachedAt: number;
  lastAccessedAt: number;
};

type CacheEvaluation = {
  usable: boolean;
  stale: boolean;
  expired: boolean;
};

const memorySearchCache = new Map<string, PlaceCacheEntry<unknown>>();
const memorySummaryCache = new Map<string, PlaceCacheEntry<unknown>>();
const memoryScrollCache = new Map<string, { windowY: number; contentTop: number }>();

let searchHydrated = false;
let summaryHydrated = false;
let scrollHydrated = false;

export function canonicalPlaceKey(rawUrl: string): string {
  const [pathname, query = ""] = rawUrl.split("?");
  if (!query) return pathname ?? rawUrl;
  const params = new URLSearchParams(query);
  const sorted = [...params.entries()].sort(([aKey, aVal], [bKey, bVal]) =>
    aKey === bKey ? aVal.localeCompare(bVal) : aKey.localeCompare(bKey),
  );
  const normalized = new URLSearchParams(sorted).toString();
  return normalized ? `${pathname}?${normalized}` : pathname ?? rawUrl;
}

export function evaluateCacheEntry(
  entry: Pick<PlaceCacheEntry<unknown>, "cachedAt">,
  {
    now = Date.now(),
    online = true,
    staleMs = PLACE_CACHE_STALE_MS,
    maxAgeMs = PLACE_CACHE_MAX_AGE_MS,
  }: {
    now?: number;
    online?: boolean;
    staleMs?: number;
    maxAgeMs?: number;
  } = {},
): CacheEvaluation {
  const age = Math.max(0, now - entry.cachedAt);
  const expired = age >= maxAgeMs;
  const stale = age >= staleMs;
  // Keep stale-if-offline usable so offline users never lose previously loaded places.
  const usable = !expired || !online;
  return { usable, stale, expired };
}

export function getPlaceCacheScope(): string {
  try {
    const existing = localStorage.getItem(SCOPE_STORAGE_KEY);
    if (existing && existing.trim()) return existing;
    const generated = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? `guest:${crypto.randomUUID()}`
      : `guest:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SCOPE_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "guest:memory";
  }
}

export function savedSummaryKey(placeId: string, scope = getPlaceCacheScope()): string {
  return `${scope}::${placeId}`;
}

function hydrateMap(storageKey: string, target: Map<string, PlaceCacheEntry<unknown>>) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (!parsed || typeof parsed !== "object") return;
    for (const [key, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        entry
        && typeof entry === "object"
        && "data" in entry
        && typeof (entry as PlaceCacheEntry<unknown>).cachedAt === "number"
      ) {
        const typed = entry as PlaceCacheEntry<unknown>;
        target.set(key, {
          data: typed.data,
          cachedAt: typed.cachedAt,
          lastAccessedAt: typeof typed.lastAccessedAt === "number" ? typed.lastAccessedAt : typed.cachedAt,
        });
      }
    }
  } catch {
    // Ignore unreadable storage and keep in-memory caching active.
  }
}

function persistMap(
  storageKey: string,
  target: Map<string, PlaceCacheEntry<unknown>>,
  maxEntries: number,
  now = Date.now(),
) {
  // Prune entries past maxAge first, then least-recently-accessed entries beyond the cap.
  for (const [key, entry] of target.entries()) {
    if (now - entry.cachedAt >= PLACE_CACHE_MAX_AGE_MS) target.delete(key);
  }
  if (target.size > maxEntries) {
    const ordered = [...target.entries()].sort((a, b) => a[1].lastAccessedAt - b[1].lastAccessedAt);
    for (const [key] of ordered.slice(0, target.size - maxEntries)) {
      target.delete(key);
    }
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(target.entries())));
  } catch {
    // Ignore storage quota/availability errors; memory cache still works.
  }
}

export function readPlaceCache<T>(
  rawUrl: string,
  { now = Date.now(), online = true }: { now?: number; online?: boolean } = {},
): (PlaceCacheEntry<T> & CacheEvaluation) | null {
  if (!searchHydrated) {
    hydrateMap(SEARCH_STORAGE_KEY, memorySearchCache);
    searchHydrated = true;
  }
  const key = canonicalPlaceKey(rawUrl);
  const entry = memorySearchCache.get(key) as PlaceCacheEntry<T> | undefined;
  if (!entry) return null;
  const evaluation = evaluateCacheEntry(entry, { now, online });
  if (!evaluation.usable) {
    memorySearchCache.delete(key);
    persistMap(SEARCH_STORAGE_KEY, memorySearchCache, MAX_SEARCH_ENTRIES, now);
    return null;
  }
  entry.lastAccessedAt = now;
  return { ...entry, ...evaluation };
}

export function writePlaceCache<T>(rawUrl: string, data: T, now = Date.now()): PlaceCacheEntry<T> {
  if (!searchHydrated) {
    hydrateMap(SEARCH_STORAGE_KEY, memorySearchCache);
    searchHydrated = true;
  }
  const key = canonicalPlaceKey(rawUrl);
  const entry: PlaceCacheEntry<T> = { data, cachedAt: now, lastAccessedAt: now };
  memorySearchCache.set(key, entry);
  persistMap(SEARCH_STORAGE_KEY, memorySearchCache, MAX_SEARCH_ENTRIES, now);
  return entry;
}

export function readSavedSummaryCache<T>(
  placeId: string,
  { scope = getPlaceCacheScope(), now = Date.now(), online = true }: {
    scope?: string;
    now?: number;
    online?: boolean;
  } = {},
): (PlaceCacheEntry<T> & CacheEvaluation) | null {
  if (!summaryHydrated) {
    hydrateMap(SUMMARY_STORAGE_KEY, memorySummaryCache);
    summaryHydrated = true;
  }
  const key = savedSummaryKey(placeId, scope);
  const entry = memorySummaryCache.get(key) as PlaceCacheEntry<T> | undefined;
  if (!entry) return null;
  const evaluation = evaluateCacheEntry(entry, { now, online });
  if (!evaluation.usable) {
    memorySummaryCache.delete(key);
    persistMap(SUMMARY_STORAGE_KEY, memorySummaryCache, MAX_SUMMARY_ENTRIES, now);
    return null;
  }
  entry.lastAccessedAt = now;
  return { ...entry, ...evaluation };
}

export function writeSavedSummaryCache<T>(
  placeId: string,
  data: T,
  { scope = getPlaceCacheScope(), now = Date.now() }: { scope?: string; now?: number } = {},
): PlaceCacheEntry<T> {
  if (!summaryHydrated) {
    hydrateMap(SUMMARY_STORAGE_KEY, memorySummaryCache);
    summaryHydrated = true;
  }
  const key = savedSummaryKey(placeId, scope);
  const entry: PlaceCacheEntry<T> = { data, cachedAt: now, lastAccessedAt: now };
  memorySummaryCache.set(key, entry);
  persistMap(SUMMARY_STORAGE_KEY, memorySummaryCache, MAX_SUMMARY_ENTRIES, now);
  return entry;
}

export function clearPlaceCaches(scope?: string) {
  if (!scope) {
    memorySearchCache.clear();
    memorySummaryCache.clear();
    try {
      localStorage.removeItem(SEARCH_STORAGE_KEY);
      localStorage.removeItem(SUMMARY_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    return;
  }
  if (!summaryHydrated) {
    hydrateMap(SUMMARY_STORAGE_KEY, memorySummaryCache);
    summaryHydrated = true;
  }
  const prefix = `${scope}::`;
  for (const key of memorySummaryCache.keys()) {
    if (key.startsWith(prefix)) memorySummaryCache.delete(key);
  }
  persistMap(SUMMARY_STORAGE_KEY, memorySummaryCache, MAX_SUMMARY_ENTRIES);
}

export function isCacheableMediaAsset(urlString: string, origin: string): boolean {
  try {
    const url = new URL(urlString, origin);
    if (url.origin !== origin) return false;
    if (url.pathname.startsWith("/images/")) return true;
    return url.pathname === "/api/places" && url.searchParams.has("photo");
  } catch {
    return false;
  }
}

export function saveExploreScroll(routeKey: string, position: { windowY: number; contentTop: number }) {
  if (!scrollHydrated) {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(SCROLL_STORAGE_KEY) ?? "null");
      if (parsed && typeof parsed === "object") {
        for (const [key, val] of Object.entries(parsed as Record<string, { windowY?: number; contentTop?: number }>)) {
          if (val && typeof val.windowY === "number" && typeof val.contentTop === "number") {
            memoryScrollCache.set(key, { windowY: val.windowY, contentTop: val.contentTop });
          }
        }
      }
    } catch {
      // Ignore unreadable sessionStorage.
    }
    scrollHydrated = true;
  }
  memoryScrollCache.set(routeKey, position);
  try {
    sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(Object.fromEntries(memoryScrollCache.entries())));
  } catch {
    // Ignore storage quota errors.
  }
}

export function readExploreScroll(routeKey: string): { windowY: number; contentTop: number } | null {
  if (!scrollHydrated) {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(SCROLL_STORAGE_KEY) ?? "null");
      if (parsed && typeof parsed === "object") {
        for (const [key, val] of Object.entries(parsed as Record<string, { windowY?: number; contentTop?: number }>)) {
          if (val && typeof val.windowY === "number" && typeof val.contentTop === "number") {
            memoryScrollCache.set(key, { windowY: val.windowY, contentTop: val.contentTop });
          }
        }
      }
    } catch {
      // Ignore unreadable sessionStorage.
    }
    scrollHydrated = true;
  }
  return memoryScrollCache.get(routeKey) ?? null;
}

export function clearExploreScroll(routeKey: string) {
  memoryScrollCache.delete(routeKey);
  try {
    sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(Object.fromEntries(memoryScrollCache.entries())));
  } catch {
    // Ignore storage quota errors.
  }
}
