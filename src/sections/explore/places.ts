import { useEffect, useState } from "react";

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
  const [result, setResult] = useState<{
    url: string;
    attempt: number;
    data?: T;
    error?: string;
    code?: string;
  }>();

  useEffect(() => {
    if (url === null) return;
    const controller = new AbortController();

    async function load(requestUrl: string) {
      const genericError = "Couldn’t load places. Please try again.";
      try {
        const response = await fetch(requestUrl, { signal: controller.signal });
        const payload = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok) setResult({ url: requestUrl, attempt, data: payload as T });
        else setResult({ url: requestUrl, attempt, error: payload.error || genericError, ...(payload.code ? { code: payload.code } : {}) });
      } catch {
        if (!controller.signal.aborted) setResult({ url: requestUrl, attempt, error: genericError });
      }
    }

    void load(url);
    return () => controller.abort();
  }, [url, attempt]);

  const current = result?.url === url && result?.attempt === attempt ? result : undefined;
  return { ...current, loading: url !== null && !current, retry: () => setAttempt((value) => value + 1) };
}
