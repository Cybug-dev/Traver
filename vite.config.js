import { cwd } from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { handlePlaces } from './api/places.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { GOOGLE_PLACES_API_KEY } = loadEnv(mode, cwd(), 'GOOGLE_PLACES_API_KEY')

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'wakaday-places',
        configureServer(server) {
          server.middlewares.use(async (request, response, next) => {
            const url = new URL(request.url, 'http://localhost')
            if (url.pathname !== '/api/places') return next()

            const result = await handlePlaces(new Request(url, { method: request.method }), GOOGLE_PLACES_API_KEY)
            response.writeHead(result.status, Object.fromEntries(result.headers))
            response.end(await result.text())
          })
        },
      },
    ],
  }
})
