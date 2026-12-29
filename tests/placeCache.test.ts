import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import {
  PLACE_CACHE_MAX_AGE_MS,
  PLACE_CACHE_STALE_MS,
  canonicalPlaceKey,
  clearExploreScroll,
  clearPlaceCaches,
  evaluateCacheEntry,
  isCacheableMediaAsset,
  readExploreScroll,
  readPlaceCache,
  readSavedSummaryCache,
  saveExploreScroll,
  writePlaceCache,
  writeSavedSummaryCache,
} from "../src/sections/explore/placeCache.ts";

function installMemoryWebStorage() {
  const makeStorage = () => {
    const store = new Map<string, string>();
    return {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
    };
  };
  Object.defineProperty(globalThis, "localStorage", { value: makeStorage(), configurable: true });
  Object.defineProperty(globalThis, "sessionStorage", { value: makeStorage(), configurable: true });
}

test("canonicalPlaceKey isolates occasion, location, filters, and search params while normalizing param order", () => {
  const dateKey = canonicalPlaceKey("/api/places?occasion=date&state=Lagos&category=restaurant");
  const dateReordered = canonicalPlaceKey("/api/places?category=restaurant&state=Lagos&occasion=date");
  const hangoutKey = canonicalPlaceKey("/api/places?occasion=hangout&state=Lagos&category=restaurant");
  const abujaKey = canonicalPlaceKey("/api/places?occasion=date&state=Abuja&category=restaurant");
  const searchKey = canonicalPlaceKey("/api/places?occasion=date&state=Lagos&category=restaurant&q=bistro");

  assert.equal(dateKey, dateReordered);
  assert.notEqual(dateKey, hangoutKey);
  assert.notEqual(dateKey, abujaKey);
  assert.notEqual(dateKey, searchKey);
});

test("evaluateCacheEntry enforces 60s stale window, 24h max age, and stale-if-offline fallback", () => {
  const base = 1_700_000_000_000;

  const fresh = evaluateCacheEntry({ cachedAt: base }, { now: base + PLACE_CACHE_STALE_MS - 1, online: true });
  assert.deepEqual(fresh, { usable: true, stale: false, expired: false });

  const stale = evaluateCacheEntry({ cachedAt: base }, { now: base + PLACE_CACHE_STALE_MS, online: true });
  assert.deepEqual(stale, { usable: true, stale: true, expired: false });

  const expiredOnline = evaluateCacheEntry({ cachedAt: base }, { now: base + PLACE_CACHE_MAX_AGE_MS, online: true });
  assert.deepEqual(expiredOnline, { usable: false, stale: true, expired: true });

  const expiredOffline = evaluateCacheEntry({ cachedAt: base }, { now: base + PLACE_CACHE_MAX_AGE_MS + 10_000, online: false });
  assert.deepEqual(expiredOffline, { usable: true, stale: true, expired: true });
});

test("writePlaceCache and readPlaceCache persist per-query results and preserve stale data offline", () => {
  installMemoryWebStorage();
  clearPlaceCaches();

  const now = 1_700_000_000_000;
  const dateUrl = "/api/places?occasion=date&state=Lagos";
  const hangoutUrl = "/api/places?occasion=hangout&state=Lagos";

  writePlaceCache(dateUrl, { places: [{ id: "p1", name: "Nok by Alara" }] }, now);
  writePlaceCache(hangoutUrl, { places: [{ id: "p2", name: "Freedom Park" }] }, now);

  const dateFresh = readPlaceCache<{ places: { id: string; name: string }[] }>(dateUrl, { now: now + 5000, online: true });
  assert.equal(dateFresh?.data.places[0]?.name, "Nok by Alara");
  assert.equal(dateFresh?.stale, false);

  const hangoutOfflineExpired = readPlaceCache<{ places: { id: string; name: string }[] }>(
    hangoutUrl,
    { now: now + PLACE_CACHE_MAX_AGE_MS + 5000, online: false },
  );
  assert.equal(hangoutOfflineExpired?.data.places[0]?.name, "Freedom Park");
  assert.equal(hangoutOfflineExpired?.stale, true);

  const hangoutOnlineExpired = readPlaceCache(hangoutUrl, { now: now + PLACE_CACHE_MAX_AGE_MS + 5000, online: true });
  assert.equal(hangoutOnlineExpired, null);
});

test("saved-place summary cache is strictly isolated per account/session scope", () => {
  installMemoryWebStorage();
  clearPlaceCaches();

  const now = 1_700_000_000_000;
  writeSavedSummaryCache("place-1", { id: "place-1", name: "User A Spot" }, { scope: "user:alice", now });

  assert.equal(readSavedSummaryCache<{ id: string; name: string }>("place-1", { scope: "user:alice", now })?.data.name, "User A Spot");
  assert.equal(readSavedSummaryCache("place-1", { scope: "user:bob", now }), null);

  clearPlaceCaches("user:alice");
  assert.equal(readSavedSummaryCache("place-1", { scope: "user:alice", now }), null);
});

test("scroll restoration saves per-URL offsets without leaking across occasion or search changes", () => {
  installMemoryWebStorage();

  saveExploreScroll("/app/explore?occasion=date", { windowY: 420, contentTop: 0 });
  assert.deepEqual(readExploreScroll("/app/explore?occasion=date"), { windowY: 420, contentTop: 0 });
  assert.equal(readExploreScroll("/app/explore?occasion=hangout"), null);

  clearExploreScroll("/app/explore?occasion=date");
  assert.equal(readExploreScroll("/app/explore?occasion=date"), null);
});

test("isCacheableMediaAsset matches only local images and place photo endpoints", () => {
  const origin = "https://wakaday.example";
  assert.equal(isCacheableMediaAsset("/api/places?photo=places/123/photos/abc&size=card", origin), true);
  assert.equal(isCacheableMediaAsset("/images/banners/freedom-park.webp", origin), true);
  assert.equal(isCacheableMediaAsset("/api/places?occasion=date&state=Lagos", origin), false);
  assert.equal(isCacheableMediaAsset("https://other.example/images/x.webp", origin), false);
});

test("public/sw.js caches ok/opaque photos, serves cached images offline, and refuses failed responses", async () => {
  const swSource = fs.readFileSync(path.resolve("public/sw.js"), "utf8");
  const listeners = new Map<string, (event: unknown) => void>();
  const cacheStore = new Map<string, unknown>();

  const mockCache = {
    match: async (req: { url: string }) => cacheStore.get(req.url),
    put: async (req: { url: string }, res: unknown) => { cacheStore.set(req.url, res); },
    keys: async () => [...cacheStore.keys()].map((url) => ({ url })),
    delete: async (key: { url: string }) => cacheStore.delete(key.url),
  };

  let nextFetchImpl: (req: { url: string }) => Promise<unknown> = async () => ({
    ok: false,
    status: 500,
    type: "basic",
    clone() { return this; },
  });

  const sandbox = {
    URL,
    Promise,
    caches: {
      open: async () => mockCache,
      keys: async () => ["wakaday-media-v1"],
      delete: async () => true,
    },
    fetch: (req: { url: string }) => nextFetchImpl(req),
    self: {
      location: { origin: "https://wakaday.example" },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
      addEventListener: (type: string, fn: (event: unknown) => void) => { listeners.set(type, fn); },
    },
  };

  vm.runInNewContext(swSource, sandbox);
  const onFetch = listeners.get("fetch");
  assert.ok(onFetch, "fetch listener registered");

  const dispatchFetch = async (url: string, method = "GET") => {
    let responded: Promise<unknown> | undefined;
    const waitUntilPromises: Promise<unknown>[] = [];
    onFetch({
      request: { url, method },
      respondWith: (p: Promise<unknown>) => { responded = p; },
      waitUntil: (p: Promise<unknown>) => { waitUntilPromises.push(p); },
    });
    const result = responded ? await responded : null;
    await Promise.all(waitUntilPromises);
    return { intercepted: Boolean(responded), result };
  };

  // Non-photo API requests pass straight through untouched by SW.
  const apiJson = await dispatchFetch("https://wakaday.example/api/places?occasion=date");
  assert.equal(apiJson.intercepted, false);

  // Failed photo response (e.g. 502) must NOT be cached.
  nextFetchImpl = async () => ({ ok: false, status: 502, type: "basic", clone() { return this; } });
  const failedPhoto = await dispatchFetch("https://wakaday.example/api/places?photo=places/1/photos/bad");
  assert.equal(failedPhoto.intercepted, true);
  assert.equal(cacheStore.has("https://wakaday.example/api/places?photo=places/1/photos/bad"), false);

  // Opaque photo response (redirected Google photo) IS cached and served when offline later.
  const opaqueRes = { ok: false, status: 0, type: "opaque", clone() { return this; } };
  nextFetchImpl = async () => opaqueRes;
  const goodPhoto = await dispatchFetch("https://wakaday.example/api/places?photo=places/1/photos/good&size=card");
  assert.equal(goodPhoto.result, opaqueRes);
  assert.equal(cacheStore.has("https://wakaday.example/api/places?photo=places/1/photos/good&size=card"), true);

  // Simulate offline: network throws, SW still returns cached photo cleanly.
  nextFetchImpl = async () => { throw new TypeError("Failed to fetch"); };
  const offlineCached = await dispatchFetch("https://wakaday.example/api/places?photo=places/1/photos/good&size=card");
  assert.equal(offlineCached.result, opaqueRes);
});
