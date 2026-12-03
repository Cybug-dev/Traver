# Wakaday

Good places. Better plans.

Wakaday is a React and Vite travel site with destination guides, stories, and a preview trip planner. Account pages demonstrate the sign-up and sign-in flows.

## Run locally

```sh
npm ci
npm run dev
```

Use `npm run build` for a production build and `npm run lint` for lint checks.

## Live place discovery

Open `/app` to choose your location, interests, and occasion. Explore supports name search and state, city, and category filters across Nigeria. The homepage's existing Lagos photography, guides, and stories remain featured editorial content.

- Set `GOOGLE_PLACES_API_KEY` in the ignored `.env.local` or as a Sensitive server-side Vercel variable. Enable [Places API (New)](https://console.cloud.google.com/apis/library/places.googleapis.com) and billing in the same Google Cloud project. Restart Vite or redeploy Vercel after adding the key.
- The Google key enables photo-led nearby suggestions, Explore photos, and reviews on place details. Wakaday requests one photo per search card, with the rest on the place page. Searching a manually chosen area may also use a Text Search request to resolve its centre.
- Explore searches Google Places when configured and uses the included Lagos guides while live search is unavailable. `GEOAPIFY_API_KEY` is optional and only resolves places already saved from the previous integration.
- Device location uses browser geolocation. On request, BigDataCloud resolves an approximate position to a city and state in the browser. Wakaday stores those names in preferences and keeps coordinates in memory.
- Guest preferences are stored in this browser. Device coordinates remain in memory and are rounded for the nearby request. The app prompts for location when the user chooses **Use my location**.

## Find your way around

| Path | What lives there |
| --- | --- |
| `src/App.tsx` | Page routes and home-page layout |
| `src/components/` | Shared branding, navigation, account forms, and trip planner |
| `src/sections/` | Home-page sections and full reading pages |
| `src/sections/explore/` | Place search, detail page, and photo gallery |
| `api/places.js` | Places API entry point and legacy saved-place lookups |
| `server/googlePlaces.js` | Google search, nearby suggestions, details, and photos |
| `src/data/` | Destination and story content |
| `src/lib/sectionMotion.ts` | Shared reveal timing |
| `src/index.css` | Design tokens and shared styles |
| `public/` | Brand mark and photography |
