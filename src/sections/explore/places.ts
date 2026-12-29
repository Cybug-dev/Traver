import { useEffect, useRef, useState } from "react";
import { classifyFetchFailure, classifyHttpPlaceError, type PlaceErrorKind } from "./placeErrors";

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

export function placesUrl(params: Record<string, string> | URLSearchParams) {
  return `/api/places?${new URLSearchParams(params)}`;
}

export function usePlaceRequest<T>(url: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [result, setResult] = useState<{
    url: string;
    attempt: number;
    data?: T;
    error?: string;
    errorTitle?: string;
    errorKind?: PlaceErrorKind;
    code?: string;
  }>();
  const inFlight = useRef<string | null>(null);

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

  const current = result?.url === url && result?.attempt === attempt ? result : undefined;
  const recoverableFailure = current?.errorKind === "offline" || current?.errorKind === "network";

  // Automatically refresh once when connectivity returns after an offline or network error.
  useEffect(() => {
    if (online && url !== null && recoverableFailure && inFlight.current === null) {
      setAttempt((value) => value + 1);
    }
  }, [online, url, recoverableFailure]);

  useEffect(() => {
    if (url === null) {
      inFlight.current = null;
      return;
    }

    const requestKey = `${url}::${attempt}`;
    if (inFlight.current === requestKey) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const offline = classifyFetchFailure(false);
      setResult({
        url,
        attempt,
        errorKind: offline.errorKind,
        errorTitle: offline.title,
        error: offline.error,
      });
      return;
    }

    const controller = new AbortController();
    inFlight.current = requestKey;

    async function load(requestUrl: string) {
      try {
        const response = await fetch(requestUrl, { signal: controller.signal });
        let payload: { error?: string; code?: string } | null = null;
        try {
          payload = (await response.json()) as { error?: string; code?: string };
        } catch {
          payload = null;
        }
        if (controller.signal.aborted) return;
        if (response.ok && payload) {
          setResult({ url: requestUrl, attempt, data: payload as T });
          return;
        }
        const classified = classifyHttpPlaceError(response.status, payload?.code, payload?.error);
        setResult({
          url: requestUrl,
          attempt,
          errorKind: classified.errorKind,
          errorTitle: classified.title,
          error: classified.error,
          ...(classified.code ? { code: classified.code } : {}),
        });
      } catch (failure) {
        if (controller.signal.aborted) return;
        const classified = classifyFetchFailure(
          typeof navigator === "undefined" ? true : navigator.onLine,
          failure,
        );
        setResult({
          url: requestUrl,
          attempt,
          errorKind: classified.errorKind,
          errorTitle: classified.title,
          error: classified.error,
        });
      } finally {
        if (inFlight.current === requestKey) inFlight.current = null;
      }
    }

    void load(url);
    return () => {
      controller.abort();
      if (inFlight.current === requestKey) inFlight.current = null;
    };
  }, [url, attempt]);

  const effectiveOffline = !online && !current?.data;
  const effectiveErrorKind = effectiveOffline ? "offline" : current?.errorKind;
  const effectiveErrorTitle = effectiveOffline ? "You’re offline" : current?.errorTitle;
  const effectiveError = effectiveOffline ? classifyFetchFailure(false).error : current?.error;

  return {
    ...current,
    ...(effectiveErrorKind ? { errorKind: effectiveErrorKind } : {}),
    ...(effectiveErrorTitle ? { errorTitle: effectiveErrorTitle } : {}),
    ...(effectiveError ? { error: effectiveError } : {}),
    online,
    loading: url !== null && !current && online,
    retry: () => {
      if (inFlight.current !== null) return;
      setAttempt((value) => value + 1);
    },
  };
}
