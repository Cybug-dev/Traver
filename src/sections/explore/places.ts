import { useEffect, useState } from "react";

type LocalizedText = { text: string };
type Attribution = { provider?: string; providerUri?: string };
type Author = { displayName?: string; uri?: string; photoUri?: string };
type Money = { currencyCode: string; units?: string; nanos?: number };

export type PlaceSummary = {
  id: string;
  displayName?: LocalizedText;
  formattedAddress?: string;
  primaryTypeDisplayName?: LocalizedText;
  attributions?: Attribution[];
};

export type PlacePhoto = {
  name: string;
  googleMapsUri?: string;
  authorAttributions?: Author[];
};

export type PlaceDetailsData = PlaceSummary & {
  googleMapsUri?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  priceRange?: { startPrice?: Money; endPrice?: Money };
  rating?: number;
  userRatingCount?: number;
  photos?: PlacePhoto[];
  reviews?: Array<{
    name: string;
    authorAttribution?: Author;
    googleMapsUri?: string;
    relativePublishTimeDescription?: string;
    rating?: number;
    text?: LocalizedText;
  }>;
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
        else setResult({ url: requestUrl, attempt, error: payload.error || genericError });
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
