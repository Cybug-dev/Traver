import assert from "node:assert/strict";
import test from "node:test";
import {
  inferStateFromLabel,
  mergeLocationSuggestions,
  resolveManualSuggestion,
  searchLocalLocations,
} from "../src/sections/app/locationSearch.ts";

test("searchLocalLocations finds cities, neighbourhoods, towns, and states offline without GPS", () => {
  const lekki = searchLocalLocations("Lekki");
  assert.ok(lekki.some((item) => item.city === "Lekki" && item.state === "Lagos"));

  const wuse = searchLocalLocations("Wuse");
  assert.ok(wuse.some((item) => item.city === "Wuse" && item.state === "Federal Capital Territory"));

  const abuja = searchLocalLocations("Abuja");
  assert.ok(abuja.some((item) => item.state === "Federal Capital Territory"));

  const ibadan = searchLocalLocations("Bodija");
  assert.ok(ibadan.some((item) => item.city === "Bodija" && item.state === "Oyo"));
});

test("inferStateFromLabel extracts Nigerian states from secondary labels", () => {
  assert.equal(inferStateFromLabel("Abuja, Nigeria"), "Federal Capital Territory");
  assert.equal(inferStateFromLabel("Lagos, Nigeria"), "Lagos");
  assert.equal(inferStateFromLabel("Port Harcourt, Rivers, Nigeria"), "Rivers");
  assert.equal(inferStateFromLabel("Alimosho, Lagos, Nigeria"), "Lagos");
  assert.equal(inferStateFromLabel("Minna, Niger, Nigeria"), "Niger");
  assert.equal(inferStateFromLabel("Nigeria"), "");
});

test("mergeLocationSuggestions deduplicates live predictions against local results", () => {
  const local = searchLocalLocations("Wuse");
  const merged = mergeLocationSuggestions(local, [
    { id: "p1", mainText: "Wuse 2", secondaryText: "Abuja, Nigeria", label: "Wuse 2, Abuja, Nigeria" },
    { id: "p2", mainText: "Wuse Zone 4", secondaryText: "Abuja, Nigeria", label: "Wuse Zone 4, Abuja, Nigeria" },
  ]);

  const wuse2Count = merged.filter((item) => item.title === "Wuse 2").length;
  assert.equal(wuse2Count, 1);
  assert.ok(merged.some((item) => item.title === "Wuse Zone 4" && item.kind === "live"));
});

test("resolveManualSuggestion resolves local suggestions immediately with zero network dependency", async () => {
  const [match] = searchLocalLocations("Victoria Island");
  assert.ok(match);
  const resolved = await resolveManualSuggestion(match);
  assert.deepEqual(resolved, { state: "Lagos", city: "Victoria Island" });
});
