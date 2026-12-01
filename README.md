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

Open `/explore` and try searching by name or by category and area. Search and place details use Google Places API (New). The Vite dev server and the Vercel Function share the request handler.

Enable Places API (New) on a Google Cloud project with billing and use a key restricted to that API. Set `GOOGLE_PLACES_API_KEY` in the ignored `.env.local` for local development or as a server-side secret in the relevant Vercel environments. Restart the local server after adding the key. Usage is billed by Google. Search fetches summary fields, then details and individual photos load on demand.

The app requests Google data at runtime and displays the source credits. Before a public rollout, publish Wakaday’s terms and privacy policy as required by [Google Places API policies](https://developers.google.com/maps/documentation/places/web-service/policies).

## Find your way around

| Path | What lives there |
| --- | --- |
| `src/App.tsx` | Page routes and home-page layout |
| `src/components/` | Shared branding, navigation, account forms, and trip planner |
| `src/sections/` | Home-page sections and full reading pages |
| `src/sections/explore/` | Place search, detail page, and photo gallery |
| `api/places.js` | Server-side Google Places requests |
| `src/data/` | Destination and story content |
| `src/lib/sectionMotion.ts` | Shared reveal timing |
| `src/index.css` | Design tokens and shared styles |
| `public/` | Brand mark and photography |
