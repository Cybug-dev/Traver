import { useCallback, useEffect, useRef, useState } from "react";
import {
  canonicalPlaceKey,
  readPlaceCache,
  writePlaceCache,
} from "./placeCache";
import {
  classifyFetchFailure,
  classifyHttpPlaceError,
  shouldAutoRetryOnReconnect,
  type PlaceErrorKind,
} from "./placeErrors";

export type { PlaceErrorKind };
export type PlaceSource = "geoapify" | "google";
export type PlacePhoto = {
  ref: string;
  authors?: { name: string; url?: string }[];
};
export type PlaceCredit = { provider?: string; providerUri?: string };

export type PlaceSummary = {
  source: PlaceSource;
  id: string;
  name: string;
  address?: string;
  category?: string;
  photos?: PlacePhoto[];
  attributions?: PlaceCredit[];
};

export type PlaceDetailsData = PlaceSummary & {
  openingHours?: string;
  website?: string;
  googleMapsUri?: string;
  rating?: number;
  reviews?: { id: string; name?: string; authorUrl?: string; url?: string; text?: string; rating?: number; published?: string }[];
};

export type PlaceResults = {
  source?: PlaceSource;
  places: PlaceSummary[];
  areaUnmatched?: boolean;
};

type RequestResult<T> = {
  url: string;
  data?: T;
  cachedAt?: number;
  error?: string;
  errorTitle?: string;
  errorKind?: PlaceErrorKind;
  code?: string;
};

export function placesUrl(params: Record<string, string> | URLSearchParams) {
  return `/api/places?${new URLSearchParams(params)}`;
}

export function usePlaceRequest<T>(url: string | null) {
  const cacheKey = url !== null ? canonicalPlaceKey(url) : null;
  const [attempt, setAttempt] = useState({ count: 0, force: false, showRetrySpinner: false });
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [result, setResult] = useState<RequestResult<T>>();
  const [validatingKey, setValidatingKey] = useState<string | null>(null);
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const inFlight = useRef<string | null>(null);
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

  const cached = url !== null ? readPlaceCache<T>(url, { online }) : null;
  const activeResult = cacheKey !== null && result?.url === cacheKey ? result : undefined;
  const data = activeResult?.data ?? cached?.data;
  const cachedAt = activeResult?.cachedAt ?? cached?.cachedAt;
  const isStale = Boolean(cached?.stale);
  const isValidating = cacheKey !== null && validatingKey === cacheKey;
  const isRetrying = cacheKey !== null && retryingKey === cacheKey;

  const effectiveErrorKind = activeResult?.errorKind ?? (!online && data === undefined ? "offline" : undefined);
  const effectiveErrorTitle = activeResult?.errorTitle ?? (!online && data === undefined ? "You’re offline" : undefined);
  const effectiveError = activeResult?.error ?? (!online && data === undefined ? classifyFetchFailure(false).error : undefined);

  // Automatically refresh once only when connectivity transitions from offline back to online.
  useEffect(() => {
    const shouldRetry = shouldAutoRetryOnReconnect({
      wasOnline: wasOnline.current,
      online,
      hasUrl: url !== null,
      errorKind: effectiveErrorKind ?? (isStale ? "offline" : undefined),
      isInFlight: inFlight.current !== null,
    });
    wasOnline.current = online;
    if (shouldRetry) {
      setAttempt((prev) => ({ count: prev.count + 1, force: true, showRetrySpinner: false }));
    }
  }, [online, url, effectiveErrorKind, isStale]);

  useEffect(() => {
    if (url === null || cacheKey === null) {
      inFlight.current = null;
      setValidatingKey(null);
      setRetryingKey(null);
      return;
    }

    const requestKey = `${cacheKey}::${attempt.count}`;
    if (inFlight.current === requestKey) return;

    const cachedEntry = readPlaceCache<T>(url, { online });
    const browserOnline = typeof navigator === "undefined" ? true : navigator.onLine;

    if (!attempt.force && !browserOnline) {
      setOnline(false);
      if (!cachedEntry) {
        const offline = classifyFetchFailure(false);
        setResult({
          url: cacheKey,
          errorKind: offline.errorKind,
          errorTitle: offline.title,
          error: offline.error,
        });
      }
      return;
    }

    // Serve fresh cached data immediately without firing redundant network requests.
    if (!attempt.force && cachedEntry && !cachedEntry.stale) {
      setResult((prev) => (prev?.url === cacheKey && prev.error
        ? { url: cacheKey, data: cachedEntry.data, cachedAt: cachedEntry.cachedAt }
        : prev));
      return;
    }

    const controller = new AbortController();
    inFlight.current = requestKey;
    setValidatingKey(cacheKey);
    if (attempt.showRetrySpinner) setRetryingKey(cacheKey);

    async function load(requestUrl: string, key: string) {
      try {
        const response = await fetch(requestUrl, {
          signal: controller.signal,
          ...(attempt.force ? { cache: "no-store" as const } : {}),
        });
        let payload: { error?: string; code?: string } | null = null;
        try {
          payload = (await response.json()) as { error?: string; code?: string };
        } catch {
          payload = null;
        }
        if (controller.signal.aborted) return;

        if (response.ok && payload) {
          const entry = writePlaceCache(requestUrl, payload as T);
          setResult({ url: key, data: entry.data, cachedAt: entry.cachedAt });
          return;
        }

        const classified = classifyHttpPlaceError(response.status, payload?.code, payload?.error);
        const retained = readPlaceCache<T>(requestUrl, { online: false });
        setResult((prev) => {
          const preservedData = (prev?.url === key ? prev.data : undefined) ?? retained?.data;
          const preservedAt = (prev?.url === key ? prev.cachedAt : undefined) ?? retained?.cachedAt;
          return {
            url: key,
            ...(preservedData !== undefined ? { data: preservedData } : {}),
            ...(preservedAt !== undefined ? { cachedAt: preservedAt } : {}),
            errorKind: classified.errorKind,
            errorTitle: classified.title,
            error: classified.error,
            ...(classified.code ? { code: classified.code } : {}),
          };
        });
      } catch (failure) {
        if (controller.signal.aborted) return;
        const stillOnline = typeof navigator === "undefined" ? true : navigator.onLine;
        if (!stillOnline) setOnline(false);
        const classified = classifyFetchFailure(stillOnline, failure);
        const retained = readPlaceCache<T>(requestUrl, { online: false });
        setResult((prev) => {
          const preservedData = (prev?.url === key ? prev.data : undefined) ?? retained?.data;
          const preservedAt = (prev?.url === key ? prev.cachedAt : undefined) ?? retained?.cachedAt;
          return {
            url: key,
            ...(preservedData !== undefined ? { data: preservedData } : {}),
            ...(preservedAt !== undefined ? { cachedAt: preservedAt } : {}),
            errorKind: classified.errorKind,
            errorTitle: classified.title,
            error: classified.error,
          };
        });
      } finally {
        if (inFlight.current === requestKey) {
          inFlight.current = null;
          setValidatingKey((currentKey) => (currentKey === key ? null : currentKey));
          setRetryingKey((currentKey) => (currentKey === key ? null : currentKey));
        }
      }
    }

    void load(url, cacheKey);
    return () => {
      controller.abort();
      if (inFlight.current === requestKey) {
        inFlight.current = null;
        setValidatingKey((currentKey) => (currentKey === cacheKey ? null : currentKey));
        setRetryingKey((currentKey) => (currentKey === cacheKey ? null : currentKey));
      }
    };
  }, [url, cacheKey, attempt, online]);

  const retry = useCallback(() => {
    if (url === null || inFlight.current !== null || retryingKey !== null) return;
    setAttempt((prev) => ({ count: prev.count + 1, force: true, showRetrySpinner: true }));
  }, [url, retryingKey]);

  return {
    data,
    cachedAt,
    isStale,
    online,
    isValidating,
    isRetrying,
    // Loading skeleton shows only when no cached data is available while fetching.
    loading: url !== null && data === undefined && (isValidating || (online && effectiveError === undefined)),
    ...(effectiveErrorKind ? { errorKind: effectiveErrorKind } : {}),
    ...(effectiveErrorTitle ? { errorTitle: effectiveErrorTitle } : {}),
    ...(effectiveError ? { error: effectiveError } : {}),
    ...(activeResult?.code ? { code: activeResult.code } : {}),
    retry,
  };
}
