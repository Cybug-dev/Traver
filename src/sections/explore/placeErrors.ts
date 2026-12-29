export type PlaceErrorKind =
  | "offline"
  | "network"
  | "timeout"
  | "rate_limit"
  | "server"
  | "not_configured"
  | "other";

export type ClassifiedPlaceError = {
  errorKind: PlaceErrorKind;
  title: string;
  error: string;
  code?: string;
};

export type ExploreStatusCopy = {
  title: string;
  description: string;
};

const offlineMessage = "Live results aren’t available right now. Check your internet connection and try again.";

export function classifyHttpPlaceError(
  status: number,
  code?: string,
  message?: string,
): ClassifiedPlaceError {
  if (code === "not_configured") {
    return {
      errorKind: "not_configured",
      title: "Live search isn’t set up yet",
      error: message || "Live suggestions aren’t available yet.",
      code,
    };
  }
  if (status === 429 || code === "rate_limited") {
    return {
      errorKind: "rate_limit",
      title: "Too many requests",
      error: message || "Too many requests — try again in a moment.",
      ...(code ? { code } : {}),
    };
  }
  if (status === 504 || code === "timeout") {
    return {
      errorKind: "timeout",
      title: "Request timed out",
      error: message || "Search took too long to respond — try again in a moment.",
      ...(code ? { code } : {}),
    };
  }
  if (status >= 500 || code === "server_error") {
    return {
      errorKind: "server",
      title: "Server temporarily unavailable",
      error: message || "Server is temporarily unavailable — please try again shortly.",
      ...(code ? { code } : {}),
    };
  }
  return {
    errorKind: "other",
    title: "Couldn’t load places",
    error: message || "Couldn’t load places. Please try again.",
    ...(code ? { code } : {}),
  };
}

export function classifyFetchFailure(
  onLine: boolean,
  failure?: unknown,
): ClassifiedPlaceError {
  if (!onLine) {
    return {
      errorKind: "offline",
      title: "You’re offline",
      error: offlineMessage,
    };
  }
  if (failure instanceof Error && failure.name === "TimeoutError") {
    return {
      errorKind: "timeout",
      title: "Request timed out",
      error: "Search took too long to respond — try again in a moment.",
    };
  }
  return {
    errorKind: "network",
    title: "Connection issue",
    error: "Couldn’t reach live results right now — check your connection or try again.",
  };
}

const singularCategoryNoun: Record<string, string> = {
  restaurant: "restaurant",
  cafe: "café",
  park: "park",
  art_gallery: "art gallery",
  event_venue: "event venue",
  hotel: "hotel",
};

export function formatExploreFallbackStatus({
  errorKind,
  errorTitle,
  errorMessage,
  categoryId,
  fallbackCount,
  isBroader,
}: {
  errorKind: PlaceErrorKind;
  errorTitle?: string | undefined;
  errorMessage?: string | undefined;
  categoryId?: string | undefined;
  fallbackCount: number;
  isBroader?: boolean | undefined;
}): ExploreStatusCopy {
  const categoryWord = categoryId ? singularCategoryNoun[categoryId] : undefined;
  const scopeLabel = categoryWord ? `Live ${categoryWord} results` : "Live results";
  const countLabel = `${fallbackCount} ${fallbackCount === 1 ? "suggestion" : "suggestions"}`;
  const guidePhrase = fallbackCount > 0
    ? `Here ${fallbackCount === 1 ? "is" : "are"} ${countLabel} from our Lagos guides${isBroader ? " nearby" : ""} to explore.`
    : "";

  if (errorKind === "offline") {
    return {
      title: "You’re offline",
      description: fallbackCount > 0
        ? `${scopeLabel} aren’t available right now. ${guidePhrase}`
        : `${scopeLabel} aren’t available right now. Check your internet connection and try again.`,
    };
  }

  if (errorKind === "not_configured") {
    return {
      title: "Showing Lagos guides",
      description: fallbackCount > 0
        ? `${scopeLabel} aren’t active yet. ${guidePhrase}`
        : errorMessage || "Live suggestions aren’t set up yet.",
    };
  }

  const fallbackTitles: Record<Exclude<PlaceErrorKind, "offline" | "not_configured">, string> = {
    network: "Connection issue",
    timeout: "Request timed out",
    rate_limit: "Too many requests",
    server: "Server temporarily unavailable",
    other: "Couldn’t load live results",
  };

  const title = errorTitle || fallbackTitles[errorKind];
  const baseMessage = errorMessage || `${scopeLabel} aren’t available right now.`;
  return {
    title,
    description: fallbackCount > 0 ? `${baseMessage} ${guidePhrase}` : baseMessage,
  };
}

export function selectExploreResults<T extends { id: string }, U extends { id: string }>(
  livePlaces: readonly T[],
  fallbackPlaces: readonly U[],
): { live: T[]; fallback: U[]; items: (T | U)[]; usingFallback: boolean } {
  if (livePlaces.length > 0) {
    const seen = new Set<string>();
    const uniqueLive: T[] = [];
    for (const place of livePlaces) {
      if (!seen.has(place.id)) {
        seen.add(place.id);
        uniqueLive.push(place);
      }
    }
    return { live: uniqueLive, fallback: [], items: uniqueLive, usingFallback: false };
  }
  const fallback = [...fallbackPlaces];
  return { live: [], fallback, items: fallback, usingFallback: fallback.length > 0 };
}

export function shouldAutoRetryOnReconnect({
  wasOnline,
  online,
  hasUrl,
  errorKind,
  isInFlight,
}: {
  wasOnline: boolean;
  online: boolean;
  hasUrl: boolean;
  errorKind?: PlaceErrorKind | undefined;
  isInFlight: boolean;
}): boolean {
  const reconnected = !wasOnline && online;
  const recoverableFailure = errorKind === "offline" || errorKind === "network";
  return reconnected && hasUrl && recoverableFailure && !isInFlight;
}
