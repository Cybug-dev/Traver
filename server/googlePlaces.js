import { nigeriaStates } from "../src/data/nigeriaStates.js";

const endpoint = "https://places.googleapis.com/v1";
const idPattern = /^[\w-]{1,512}$/;
const photoPattern = /^places\/[\w-]{1,512}\/photos\/[\w-]{1,2048}$/;
const cardFields = "id,displayName,formattedAddress,primaryTypeDisplayName,types,addressComponents,photos,attributions";
const savedCardFields = "id,displayName,formattedAddress,primaryTypeDisplayName,addressComponents,photos,attributions";
const detailFields = "id,displayName,formattedAddress,primaryTypeDisplayName,addressComponents,photos,attributions,regularOpeningHours.weekdayDescriptions,websiteUri,googleMapsUri,reviews,rating";
const country = "Nigeria";
const nearbyRadius = 12000;
const categories = {
  restaurant: ["restaurant"],
  cafe: ["cafe"],
  park: ["park"],
  art_gallery: ["art_gallery", "museum"],
  event_venue: ["event_venue"],
  hotel: ["hotel"],
};
const occasions = {
  date: { types: ["restaurant", "cafe", "bar"], query: "date night restaurants and places for dinner or drinks" },
  picnic: { types: ["park", "national_park"], query: "parks and picnic spots" },
  family: { types: ["park", "national_park", "museum", "zoo", "amusement_park"], query: "parks, museums and family attractions" },
  hangout: { types: ["cafe", "restaurant", "event_venue", "park"], query: "cafés, restaurants and hangout spots" },
  birthday: { types: ["restaurant", "event_venue", "banquet_hall"], query: "restaurants and venues for a birthday celebration" },
  solo: { types: ["cafe", "book_store", "art_gallery", "museum", "park", "national_park"], query: "cafés, galleries, bookstores and parks for a solo outing" },
};

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function inNigeria(place) {
  return place.addressComponents?.some((component) =>
    component.types?.includes("country") && component.shortText === "NG",
  ) ?? false;
}

function addressPart(place, type) {
  return place.addressComponents?.find((component) => component.types?.includes(type))?.longText ?? "";
}

function sameRegion(actual, expected) {
  const normalize = (name) => name.toLowerCase().replace(/\b(state|territory|federal|and)\b/g, "").replace(/[^a-z]/g, "");
  const requested = normalize(expected);
  if (requested === "capital") return /abuja|federal capital/i.test(actual);
  return normalize(actual) === requested;
}

function resolveNigeriaState(rawRegion) {
  if (!rawRegion) return "";
  return nigeriaStates.find((state) => sameRegion(rawRegion, state)) ?? "";
}

function resolveNigeriaArea(place) {
  const state = resolveNigeriaState(addressPart(place, "administrative_area_level_1"));
  if (!state) return null;
  const isStateOnly = place.types?.includes("administrative_area_level_1")
    && !place.types?.some((type) => ["locality", "sublocality", "sublocality_level_1", "neighborhood", "administrative_area_level_2"].includes(type));
  if (isStateOnly) return { state, city: "" };
  const candidate = [
    addressPart(place, "sublocality_level_1"),
    addressPart(place, "sublocality"),
    addressPart(place, "neighborhood"),
    addressPart(place, "locality"),
    addressPart(place, "administrative_area_level_2"),
    place.displayName?.text ?? "",
  ].find((value) => value && !sameRegion(value, state)) ?? "";
  return { state, city: candidate.trim().slice(0, 80) };
}

function photoSummary(photo) {
  if (!photoPattern.test(photo.name)) return null;
  return {
    ref: photo.name,
    authors: photo.authorAttributions?.filter((author) => author.displayName).map(({ displayName, uri }) => ({ name: displayName, url: uri })),
  };
}

function coordinates(lat, lng) {
  if (!lat?.trim() || !lng?.trim()) return null;
  const latitude = Number(lat);
  const longitude = Number(lng);
  return latitude >= 4 && latitude <= 14 && longitude >= 2.5 && longitude <= 15.2 ? { latitude, longitude } : null;
}

function isNearby(location, center) {
  if (!location) return false;
  const metersPerDegree = 111320;
  const north = (location.latitude - center.latitude) * metersPerDegree;
  const east = (location.longitude - center.longitude) * metersPerDegree * Math.cos(center.latitude * Math.PI / 180);
  return Math.hypot(north, east) <= nearbyRadius;
}

function summary(place, allPhotos = false) {
  const photos = (place.photos ?? []).map(photoSummary).filter(Boolean);
  return {
    source: "google",
    id: place.id,
    name: place.displayName?.text,
    address: place.formattedAddress,
    category: place.primaryTypeDisplayName?.text,
    photos: allPhotos ? photos.slice(0, 5) : photos.slice(0, 1),
    attributions: place.attributions,
  };
}

async function upstream(path, key, fields, signal, body) {
  const response = await fetch(`${endpoint}/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "X-Goog-Api-Key": key,
      ...(fields ? { "X-Goog-FieldMask": fields } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal,
    redirect: "error",
  });
  if (!response.ok) throw new GooglePlacesError(response.status);
  return response.json();
}

class GooglePlacesError extends Error {
  constructor(status) {
    super("Google Places request failed");
    this.status = status;
  }
}

async function nearby(params, key, signal, discoveryTypes = []) {
  const state = params.get("state")?.trim() ?? "";
  const city = params.get("area")?.trim() ?? "";
  const lat = params.get("lat");
  const lng = params.get("lng");
  const interest = [...new Set((params.get("interests") ?? "").split(",").filter((id) => Object.hasOwn(categories, id)))].slice(0, 6);
  const occasion = params.get("occasion") ?? "";
  const occasionTypes = Object.hasOwn(occasions, occasion) ? occasions[occasion].types : [];
  const interestTypes = interest.flatMap((id) => categories[id]);
  const chosenTypes = discoveryTypes.length ? discoveryTypes : [...new Set([...interestTypes, ...occasionTypes])];
  const includedTypes = chosenTypes.length ? chosenTypes : ["restaurant", "cafe", "park", "museum", "tourist_attraction"];
  let center;

  if (lat !== null || lng !== null) {
    center = coordinates(lat, lng);
    if (!center) return json({ error: "Choose a location in Nigeria to see suggestions." }, 400);
  } else {
    if (!state || state.length > 60 || city.length > 80) return json({ error: "Choose a state or territory to see suggestions." }, 400);
    const area = [city, state, country].filter(Boolean).join(", ");
    const result = await upstream(
      "places:searchText", key, "places.location,places.addressComponents,places.types", signal,
      { textQuery: area, regionCode: "NG", languageCode: "en", pageSize: 5 },
    );
    const location = result.places?.find((place) =>
      place.location && inNigeria(place)
      && sameRegion(addressPart(place, "administrative_area_level_1"), state)
      && (city ? place.types?.some((type) => ["locality", "sublocality", "administrative_area_level_2", "neighborhood"].includes(type))
        : place.types?.includes("administrative_area_level_1")),
    );
    if (!location) return json({ places: [], areaUnmatched: true });
    center = location.location;
  }

  const result = await upstream("places:searchNearby", key, `places.${cardFields.replaceAll(",", ",places.")}`, signal, {
    languageCode: "en",
    regionCode: "NG",
    includedTypes,
    maxResultCount: 16,
    rankPreference: "DISTANCE",
    locationRestriction: { circle: { center, radius: nearbyRadius } },
  });
  const weight = (place) =>
    Number(place.types?.some((type) => interestTypes.includes(type))) * 2
    + Number(place.types?.some((type) => occasionTypes.includes(type)));
  const places = (result.places ?? []).filter((place) => inNigeria(place) && place.id && place.displayName?.text
    && (!discoveryTypes.length || place.types?.some((type) => discoveryTypes.includes(type))))
    .sort((a, b) => weight(b) - weight(a)).slice(0, 12);
  return json({ places: places.map((place) => summary(place)), source: "google" });
}

export async function handleGooglePlaces(params, key) {
  const id = params.get("id");
  const areaId = params.get("areaId");
  const photo = params.get("photo");
  if ((id !== null && !idPattern.test(id)) || (areaId !== null && !idPattern.test(areaId)) || (photo !== null && !photoPattern.test(photo))) {
    return json({ error: "This place or photo is unavailable." }, 404);
  }
  if (!key) return json({ code: "not_configured", error: "Live suggestions aren’t available yet." }, 503);

  try {
    const signal = AbortSignal.timeout(10000);
    if (params.has("areaQuery")) {
      const areaQuery = params.get("areaQuery")?.trim() ?? "";
      if (areaQuery.length > 80) return json({ error: "Location search is too long." }, 400);
      if (areaQuery.length < 2) return json({ areas: [] });
      const result = await upstream("places:autocomplete", key, "", signal, {
        input: areaQuery,
        includedRegionCodes: ["NG"],
        includedPrimaryTypes: ["(regions)"],
        languageCode: "en",
      });
      const areas = (result.suggestions ?? [])
        .map((item) => item?.placePrediction)
        .filter((pred) => pred?.placeId && pred?.structuredFormat?.mainText?.text)
        .slice(0, 6)
        .map((pred) => ({
          id: pred.placeId,
          mainText: pred.structuredFormat.mainText.text,
          secondaryText: pred.structuredFormat.secondaryText?.text ?? "Nigeria",
          label: pred.text?.text ?? pred.structuredFormat.mainText.text,
        }));
      return json({ areas, source: "google" });
    }
    if (areaId) {
      const place = await upstream(`places/${areaId}?languageCode=en&regionCode=NG`, key, "id,displayName,addressComponents,types", signal);
      if (!inNigeria(place)) return json({ error: "Choose a location in Nigeria." }, 404);
      const resolved = resolveNigeriaArea(place);
      if (!resolved) return json({ error: "Couldn’t match that area to a Nigerian state." }, 404);
      return json(resolved);
    }
    if (photo) {
      const width = params.get("size") === "card" ? 450 : 900;
      const result = await upstream(`${photo}/media?maxWidthPx=${width}&skipHttpRedirect=true`, key, "", signal);
      const url = new URL(result.photoUri);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".googleusercontent.com")) {
        return json({ error: "This photo is unavailable." }, 502);
      }
      return new Response(null, { status: 302, headers: { Location: url.href, "Cache-Control": "no-store" } });
    }
    if (id) {
      const cardOnly = params.get("summary") === "1";
      const place = await upstream(`places/${id}?languageCode=en&regionCode=NG`, key, cardOnly ? savedCardFields : detailFields, signal);
      if (!inNigeria(place) || !place.displayName?.text) return json({ error: "This place is unavailable." }, 404);
      if (cardOnly) return json(summary(place));
      return json({
        ...summary(place, true),
        openingHours: place.regularOpeningHours?.weekdayDescriptions?.join("\n"),
        website: place.websiteUri,
        googleMapsUri: place.googleMapsUri,
        rating: place.rating,
        reviews: place.reviews?.map((review) => ({
          id: review.name,
          name: review.authorAttribution?.displayName,
          authorUrl: review.authorAttribution?.uri,
          url: review.googleMapsUri,
          text: review.text?.text,
          rating: review.rating,
          published: review.relativePublishTimeDescription,
        })),
      });
    }
    if (params.get("nearby") === "1") return await nearby(params, key, signal);

    const query = params.get("q")?.trim() ?? "";
    const area = params.get("area")?.trim() ?? "";
    const state = params.get("state")?.trim() ?? "";
    const selected = params.get("category") ?? "";
    const occasionId = params.get("occasion") ?? "";
    const categoryTypes = Object.hasOwn(categories, selected) ? categories[selected] : [];
    const occasion = Object.hasOwn(occasions, occasionId) ? occasions[occasionId] : null;
    const useLocation = params.get("near") === "1";
    const center = useLocation ? coordinates(params.get("lat"), params.get("lng")) : null;
    if ((useLocation && !center) || (selected && !categoryTypes.length) || (occasionId && !occasion)
      || query.length > 120 || area.length > 80 || state.length > 60) {
      return json({ error: "Choose a valid occasion, category or area to find places." }, 400);
    }
    if (!query && !selected && !occasion && !area && !state && !center) return json({ error: "Choose an occasion or area to find ideas." }, 400);

    const types = occasion && categoryTypes.length ? categoryTypes.filter((type) => occasion.types.includes(type)) : occasion?.types ?? categoryTypes;
    if (occasion && categoryTypes.length && !types.length) return json({ places: [], source: "google" });
    if (center && !query) return await nearby(params, key, signal, types);

    const includedType = selected ? types[0] : "";
    const keywords = query || includedType?.replaceAll("_", " ") || occasion?.query || "places for a day out";
    const fields = center ? cardFields + ",location" : cardFields;

    const result = await upstream("places:searchText", key, `places.${fields.replaceAll(",", ",places.")}`, signal, {
      textQuery: [keywords, area, state, center ? "" : country].filter(Boolean).join(", "),
      ...(includedType ? { includedType, strictTypeFiltering: true } : {}),
      ...(center ? { locationBias: { circle: { center, radius: nearbyRadius } } } : {}),
      languageCode: "en",
      regionCode: "NG",
      pageSize: 15,
    });
    const places = (result.places ?? []).filter((place) => inNigeria(place) && place.id && place.displayName?.text
      && (!state || sameRegion(addressPart(place, "administrative_area_level_1"), state))
      && (!area || place.formattedAddress?.toLowerCase().includes(area.toLowerCase()))
      && (!center || isNearby(place.location, center))
      && (!types.length || place.types?.some((type) => types.includes(type))));
    return json({ places: places.map((place) => summary(place)), source: "google" });
  } catch (error) {
    if (error instanceof GooglePlacesError && error.status === 404) return json({ code: "not_found", error: "This place is unavailable." }, 404);
    if (error instanceof GooglePlacesError && error.status === 429) {
      return json({ code: "rate_limited", error: "Too many requests — try again in a moment." }, 429);
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      return json({ code: "timeout", error: "Search took too long to respond — try again in a moment." }, 504);
    }
    return json({ code: "server_error", error: "Server is temporarily unavailable — please try again shortly." }, 502);
  }
}
