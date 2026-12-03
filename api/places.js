import { env } from "node:process";
import { handleGooglePlaces } from "../server/googlePlaces.js";

const legacyPlaceId = /^[a-f\d]{20,512}$/i;
const legacyCategories = [
  ["Restaurant", ["catering.restaurant", "catering.fast_food"]],
  ["Café", ["catering.cafe"]],
  ["Park", ["leisure.park"]],
  ["Art gallery", ["entertainment.culture.gallery"]],
  ["Events & culture", ["entertainment.culture"]],
  ["Hotel", ["accommodation.hotel"]],
];

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function GET(request) {
  return handlePlaces(request, { geoapifyKey: env.GEOAPIFY_API_KEY, googleKey: env.GOOGLE_PLACES_API_KEY });
}

export async function handlePlaces(request, { geoapifyKey, googleKey } = {}) {
  if (request.method !== "GET") {
    return new Response(null, { status: 405, headers: { "Cache-Control": "no-store", Allow: "GET" } });
  }

  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  // Keep previously saved Geoapify place IDs readable without using it for discovery.
  if (id && legacyPlaceId.test(id) && !params.has("photo") && params.get("nearby") !== "1") {
    return loadLegacyPlace(id, geoapifyKey);
  }
  return handleGooglePlaces(params, googleKey);
}

async function loadLegacyPlace(id, key) {
  if (!key) return json({ error: "This previously saved place is unavailable." }, 404);
  const url = new URL("https://api.geoapify.com/v2/place-details");
  url.search = new URLSearchParams({ id, features: "details", apiKey: key });
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "error" });
    if (response.status === 404) return json({ error: "This place is no longer available." }, 404);
    if (response.status === 429) return json({ error: "Place requests are temporarily limited. Try again later." }, 429);
    if (!response.ok) return json({ error: "Place data is temporarily unavailable. Try again later." }, 502);

    const result = await response.json();
    const place = result.features?.map(({ properties }) => properties).find((item) => item?.feature_type === "details"
      && item.name && item.country_code?.toLowerCase() === "ng");
    if (!place) return json({ error: "This place is unavailable." }, 404);

    const category = legacyCategories.find(([, prefixes]) => (place.categories ?? [place.category]).some((type) =>
      prefixes.some((prefix) => type === prefix || type?.startsWith(`${prefix}.`)),
    ))?.[0];
    const hours = place.opening_hours ?? place.datasource?.raw?.opening_hours;
    const website = place.website ?? place.contact?.website;
    return json({
      source: "geoapify",
      id,
      name: place.name,
      address: place.formatted,
      category,
      openingHours: typeof hours === "string" ? hours : undefined,
      website: typeof website === "string" && /^https?:\/\//i.test(website) ? website : undefined,
    });
  } catch {
    return json({ error: "Place data is temporarily unavailable. Try again later." }, 502);
  }
}
