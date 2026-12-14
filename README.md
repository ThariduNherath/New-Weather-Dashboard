# Weather Pro

Weather Pro is a responsive, installable weather dashboard built with Next.js. It provides current conditions, hourly and 7-day forecasts, radar, wind maps, air quality, tides, UV, storms, farming data, and English/Sinhala localization.

## Features

- Live weather and air-quality data
- Search for and switch between locations
- 48-hour nowcast and 7-day forecast
- Interactive weather radar and wind maps
- 3D weather scenes and animated sky backgrounds
- Fahrenheit/Celsius and km/h/mph unit controls
- Favorite and recent locations
- Sunrise, sunset, moon phase, alerts, and activity recommendations
- Optional browser push notifications for incoming rain
- Responsive layout with PWA installation and offline support

## Technology

- Next.js 16 with the App Router
- React 19
- TypeScript and JavaScript
- Tailwind CSS 4
- React Three Fiber and Drei
- Recharts
- Leaflet and React Leaflet
- Framer Motion
- Open-Meteo weather, forecast, air-quality, archive, and marine APIs
- Upstash Redis REST and Web Push for notification subscriptions

## Requirements

- Node.js 20 or later
- npm

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root. The weather dashboard can run without it, but add the variables below to enable push notifications.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open <http://localhost:3000>.

The app uses Open-Meteo directly through server routes and works without an API key for normal weather data. Push notifications require the optional environment variables described below.

## Environment Variables

Create a `.env.local` file in the project root.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Push notifications | Public VAPID key used by the browser |
| `VAPID_PRIVATE_KEY` | Push notifications | Private VAPID key used by the server |
| `VAPID_SUBJECT` | Push notifications | Contact URI, for example `mailto:admin@example.com` |
| `UPSTASH_REDIS_REST_URL` | Push notifications | Upstash Redis REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Push notifications | Upstash Redis REST token |
| `CRON_SECRET` | Push notifications | Secret for authorizing the notification cron route |

Generate a VAPID key pair with:

```bash
npx web-push generate-vapid-keys
```

Never commit `.env.local`, private VAPID keys, Redis credentials, or cron secrets.

## Push Notification Cron

The cron route is available at:

```text
/api/push/cron
```

Authorize it with an `Authorization` bearer header or the `key` query parameter:

```text
Authorization: Bearer <CRON_SECRET>
```

or:

```text
/api/push/cron?key=<CRON_SECRET>
```

Configure a hosted cron job to call this route periodically. Browser subscriptions are stored in an Upstash Redis hash named `subs`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

## Project Structure

```text
app/
  api/          Server routes for weather, extra data, and push notifications
  icons/        Dynamic PWA icon route
  offline/      Offline fallback page
components/     Dashboard and visualization components
lib/            Weather helpers, localization, storage, and API utilities
public/         Static assets and service worker
```

## Data Sources

- [Open-Meteo](https://open-meteo.com/) provides weather, forecast, air-quality, archive, and marine data.
- [OpenStreetMap](https://www.openstreetmap.org/) tiles are used by the Leaflet maps.

Open-Meteo requests are cached in server memory and weather responses are cached for a short period in the browser.

## Deployment

Build and run the app as a standard Next.js application:

```bash
npm run build
npm run start
```

Deploy to Vercel or another Node.js-compatible host that supports Next.js App Router server routes. Add the push-notification environment variables and configure the cron endpoint if push notifications are enabled.

## License

No license is currently specified for this project.
