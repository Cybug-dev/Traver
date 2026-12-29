import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyFetchFailure,
  classifyHttpPlaceError,
  formatExploreFallbackStatus,
  selectExploreResults,
  shouldAutoRetryOnReconnect,
} from "../src/sections/explore/placeErrors.ts";

test("classifyFetchFailure detects browser offline state separately from network failures", () => {
  const offline = classifyFetchFailure(false, new TypeError("Failed to fetch"));
  assert.equal(offline.errorKind, "offline");
  assert.equal(offline.title, "You’re offline");

  // Browser reports online, but fetch still failed -> network/connection issue, not offline or HTTP server error.
  const onlineFailure = classifyFetchFailure(true, new TypeError("Failed to fetch"));
  assert.equal(onlineFailure.errorKind, "network");
  assert.equal(onlineFailure.title, "Connection issue");
});

test("classifyFetchFailure detects request timeouts", () => {
  const timeoutError = new Error("Request aborted");
  timeoutError.name = "TimeoutError";
  const result = classifyFetchFailure(true, timeoutError);
  assert.equal(result.errorKind, "timeout");
  assert.equal(result.title, "Request timed out");
});

test("classifyHttpPlaceError differentiates rate limit, timeout, server failure, and unconfigured state", () => {
  const rateLimit = classifyHttpPlaceError(429);
  assert.equal(rateLimit.errorKind, "rate_limit");
  assert.equal(rateLimit.title, "Too many requests");

  const timeout = classifyHttpPlaceError(504);
  assert.equal(timeout.errorKind, "timeout");

  const server = classifyHttpPlaceError(502);
  assert.equal(server.errorKind, "server");
  assert.equal(server.title, "Server temporarily unavailable");

  const unconfigured = classifyHttpPlaceError(503, "not_configured");
  assert.equal(unconfigured.errorKind, "not_configured");
});

test("formatExploreFallbackStatus formats hotel offline fallback copy cleanly", () => {
  const status = formatExploreFallbackStatus({
    errorKind: "offline",
    categoryId: "hotel",
    fallbackCount: 2,
  });

  assert.equal(status.title, "You’re offline");
  assert.equal(
    status.description,
    "Live hotel results aren’t available right now. Here are 2 suggestions from our Lagos guides to explore.",
  );
});

test("formatExploreFallbackStatus keeps offline, network, and server states distinct when no fallbacks exist", () => {
  const offline = formatExploreFallbackStatus({
    errorKind: "offline",
    categoryId: "cafe",
    fallbackCount: 0,
  });
  assert.equal(offline.title, "You’re offline");
  assert.match(offline.description, /Check your internet connection/);

  const network = formatExploreFallbackStatus({
    errorKind: "network",
    errorTitle: "Connection issue",
    errorMessage: "Couldn’t reach live results right now — check your connection or try again.",
    categoryId: "hotel",
    fallbackCount: 2,
  });
  assert.equal(network.title, "Connection issue");
  assert.doesNotMatch(network.description, /You’re offline/);
});

test("selectExploreResults preserves fallbacks when live results are empty and avoids duplicates when live arrives", () => {
  const fallback = [{ id: "guide-eko-hotel" }, { id: "guide-tropicana" }];

  const whileOffline = selectExploreResults([], fallback);
  assert.equal(whileOffline.usingFallback, true);
  assert.deepEqual(whileOffline.items, fallback);

  const whenRecovered = selectExploreResults(
    [{ id: "live-1" }, { id: "live-1" }, { id: "live-2" }],
    fallback,
  );
  assert.equal(whenRecovered.usingFallback, false);
  assert.deepEqual(whenRecovered.items, [{ id: "live-1" }, { id: "live-2" }]);
  assert.deepEqual(whenRecovered.fallback, []);
});

test("shouldAutoRetryOnReconnect only triggers on offline-to-online transitions for recoverable errors", () => {
  // Never loop when online is already true and a network/offline error occurs.
  assert.equal(
    shouldAutoRetryOnReconnect({
      wasOnline: true,
      online: true,
      hasUrl: true,
      errorKind: "network",
      isInFlight: false,
    }),
    false,
  );
  assert.equal(
    shouldAutoRetryOnReconnect({
      wasOnline: true,
      online: true,
      hasUrl: true,
      errorKind: "offline",
      isInFlight: false,
    }),
    false,
  );

  // Trigger once when transitioning from offline -> online after an offline or network error.
  assert.equal(
    shouldAutoRetryOnReconnect({
      wasOnline: false,
      online: true,
      hasUrl: true,
      errorKind: "offline",
      isInFlight: false,
    }),
    true,
  );
  assert.equal(
    shouldAutoRetryOnReconnect({
      wasOnline: false,
      online: true,
      hasUrl: true,
      errorKind: "network",
      isInFlight: false,
    }),
    true,
  );

  // Do not trigger for non-recoverable errors or while offline.
  assert.equal(
    shouldAutoRetryOnReconnect({
      wasOnline: false,
      online: true,
      hasUrl: true,
      errorKind: "server",
      isInFlight: false,
    }),
    false,
  );
  assert.equal(
    shouldAutoRetryOnReconnect({
      wasOnline: false,
      online: false,
      hasUrl: true,
      errorKind: "offline",
      isInFlight: false,
    }),
    false,
  );
});
