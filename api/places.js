import { env } from "node:process";

const googlePlaces = "https://places.googleapis.com/v1";
const placeIdPattern = /^[\w-]{1,512}$/;
const photoNamePattern = /^places\/[\w-]{1,512}\/photos\/[\w-]{1,2048}$/;
const searchFields = "places.id,places.displayName,places.formattedAddress,places.primaryTypeDisplayName,places.attributions";
const detailFields = [
  "id", "displayName", "formattedAddress", "primaryTypeDisplayName", "attributions",
  "googleMapsUri", "regularOpeningHours.weekdayDescriptions", "priceRange", "rating",
  "userRatingCount", "reviews", "photos",
].join(",");
const categories = new Map([
  ["restaurant", "restaurants"],
  ["cafe", "cafés"],
  ["park", "parks"],
  ["art_gallery", "art galleries"],
  ["event_venue", "event venues"],
  ["hotel", "hotels"],
]);
const noStore = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return Response.json(body, { status, headers: noStore });
}

export function GET(request) {
  return handlePlaces(request, env.GOOGLE_PLACES_API_KEY);
}

export async function handlePlaces(request, apiKey) {
  if (request.method !== "GET") {
    return new Response(null, { status: 405, headers: { ...noStore, Allow: "GET" } });
  }

  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  const photo = params.get("photo");
  const query = params.get("q")?.trim() ?? "";
  const area = params.get("area")?.trim() ?? "";
  const category = params.get("category") ?? "";

  if (id !== null && !placeIdPattern.test(id)) return json({ error: "Invalid place." }, 400);
  if (photo !== null && !photoNamePattern.test(photo)) return json({ error: "Invalid photo." }, 400);
  if (id === null && photo === null && (
    (!query && !category) || query.length > 120 || area.length > 60 || (category && !categories.has(category))
  )) {
    return json({ error: "Enter a place name or choose a category to search." }, 400);
  }
  if (!apiKey) return json({ error: "Live place search hasn’t been configured yet." }, 503);

  try {
    const headers = { "X-Goog-Api-Key": apiKey };
    const signal = AbortSignal.timeout(8000);
    let upstream;

    if (photo !== null) {
      upstream = await fetch(`${googlePlaces}/${photo}/media?maxWidthPx=1280&maxHeightPx=960&skipHttpRedirect=true`, {
        headers, signal, redirect: "error",
      });
    } else if (id !== null) {
      upstream = await fetch(`${googlePlaces}/places/${id}?languageCode=en&regionCode=NG`, {
        headers: { ...headers, "X-Goog-FieldMask": detailFields }, signal, redirect: "error",
      });
    } else {
      const areaText = area ? `${area}, Lagos, Nigeria` : "Lagos, Nigeria";
      const searchText = query || categories.get(category);
      upstream = await fetch(`${googlePlaces}/places:searchText`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json", "X-Goog-FieldMask": searchFields },
        signal,
        redirect: "error",
        body: JSON.stringify({
          textQuery: `${searchText}, ${areaText}`,
          regionCode: "NG",
          languageCode: "en",
          pageSize: 12,
          ...(category ? { includedType: category, strictTypeFiltering: true } : {}),
        }),
      });
    }

    if (upstream.status === 404) return json({ error: "This result is no longer available." }, 404);
    if (upstream.status === 429) return json({ error: "Place requests are temporarily limited. Try again later." }, 429);
    if (!upstream.ok) {
      console.error("Google Places request failed", upstream.status);
      return json({ error: "Google Maps is temporarily unavailable. Try again later." }, 502);
    }

    const result = await upstream.json();
    if (photo === null) return json(result);

    const photoUrl = new URL(result.photoUri);
    if (photoUrl.protocol !== "https:" || !photoUrl.hostname.endsWith(".googleusercontent.com")) {
      return json({ error: "The photo address could not be verified." }, 502);
    }
    return new Response(null, { status: 302, headers: { ...noStore, Location: photoUrl.href } });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return json({ error: "Google Maps took too long to respond. Try again." }, 504);
    }
    console.error("Google Places request could not be completed");
    return json({ error: "Place data is temporarily unavailable. Try again later." }, 502);
  }
}
