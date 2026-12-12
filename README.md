# Better Music

Better Music is a self-hosted listening journal for whole albums. Queue records you want to hear, pick one at random when you’re stuck, and log what you thought with a rating, notes, and a listening date.

![Better Music on desktop showing three favorite albums above a listening history with star ratings](docs/screenshots/albums.png)

*The Albums page with a sample library. Pin three favorites or let the app pick your highest-rated records.*

- Search Spotify for albums and artists, or add them by hand. Linked albums open in Spotify for playback.
- Browse your history by artist, search your queue, and see your rating distribution for this month, this year, or all time.
- Edit your library offline after signing in and loading the production app once. Changes sync when you reconnect with an active session.
- Import or export your library as JSON. Exports include edits still waiting to sync.

## How it’s built

- **Web app** — SvelteKit, Svelte 5, TypeScript, Tailwind CSS, and Flowbite Svelte. The production build is an installable PWA with a cached app shell.
- **Offline sync** — RxDB stores each account’s library in IndexedDB. The Go API reads ordered changes from PostgreSQL and sends each device the updates and deletions since its last checkpoint. Sync resolves conflicting edits by timestamp. [Sync code](frontend/src/lib/scripts/database.ts)
- **API** — Huma defines the OpenAPI contract, Orval generates the TypeScript client, and SuperTokens handles email/password accounts and sessions. Spotify credentials stay on the server. [API contract](frontend/openapi.json)
- **Testing** — Playwright checks the desktop and mobile layouts. GitHub Actions also tests offline edits and cross-device sync against the Go API, PostgreSQL, and SuperTokens.

## Run locally

You’ll need Node.js 22.18+, Go 1.26.1+, PostgreSQL, and [SuperTokens Core](https://supertokens.com/docs/deployment/self-host-supertokens) with an API key. Create an empty PostgreSQL database named `better_music` for the app. Use a separate database for Core if you want its accounts to persist.

```sh
git clone https://github.com/Chanadu/better-music.git
cd better-music
npm --prefix frontend ci
```

Create `backend/.env` and replace the example database credentials and Core API key with your own.

```dotenv
POSTGRES_URL=postgres://postgres:postgres@127.0.0.1:5432/better_music?sslmode=disable
SERVER_HOST=localhost
SERVER_PORT=8080
LOG_ENABLE=false
LOG_DEBUG=false
SUPERTOKENS_CONNECTION_URI=http://127.0.0.1:3567
SUPERTOKENS_API_KEY=your-core-api-key
AUTH_API_DOMAIN=http://localhost:5173
AUTH_WEBSITE_DOMAIN=http://localhost:5173
```

For Spotify search, add `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` to the same file. Manual entry works without them.

Run the two servers in separate terminals from the repo root, or use `just dev`.

```sh
(cd backend && go run .)
npm --prefix frontend run dev
```

Open [localhost:5173](http://localhost:5173) and create an account. The backend applies migrations at startup. Vite proxies `/api` to port `8080`.

## Self-hosting

Build the web app with `npm --prefix frontend run build`. From `backend/`, build the API with `go build -o build/better-music-backend .` and run it with `backend/` as its working directory.

Serve `frontend/build/` over HTTPS, forward `/api/*` to Go, and use `200.html` as the fallback for client-side routes. Set both `AUTH_API_DOMAIN` and `AUTH_WEBSITE_DOMAIN` to your public HTTPS origin. Keep Core and PostgreSQL private. The repo includes [Caddy and systemd examples](deploy/) and [PostgreSQL backup instructions](deploy/BACKUPS.md).

If you’re upgrading a database from before [migration 015](backend/migrations/015_supertokens_json_cutover.up.sql), export your library before starting the new backend. That migration clears the old accounts and library tables. Create a new account and import the JSON from **More → Import library**.

See the [client guide](client/README.md) for Linux packages and the iPhone preview.

## Development

| Task | Command from the repo root |
| --- | --- |
| Frontend checks | `npm --prefix frontend run check` |
| Browser tests | `npm --prefix frontend exec -- playwright install chromium` to install Chromium, then `npm --prefix frontend run test:e2e` |
| Go tests | `(cd backend && go test ./...)` |
| Regenerate the API client | `npm --prefix frontend run generate:api` |

Go integration tests use a disposable PostgreSQL cluster when `initdb` and `pg_ctl` are available. For end-to-end sync, see the [CI setup](.github/workflows/backend-tests.yml) for the disposable database and Core settings used by `npm --prefix frontend run test:sync`.

[MIT License](LICENSE)
