# Start local authentication services, then both development servers.
dev: auth
    just _dev-servers

# Start the existing local SuperTokens installation, if present.
auth:
    bash scripts/start-local-auth.sh

[parallel]
_dev-servers: backend frontend

# Start the Go backend development server.
backend:
    cd backend && go run .

# Start the SvelteKit frontend development server.
frontend:
    cd frontend && npm run dev -- --host

# Build the bundled Linux client.
build-client:
    npm --prefix frontend ci
    npm --prefix frontend run build -- --mode wails
    mkdir -p client/ui
    rsync -a --delete frontend/build/ client/ui/
    cd client && go build -tags bundle -o better-music .

# Package the bundled client for Arch Linux and CachyOS.
package-client-arch: build-client
    bash deploy/arch/build.sh
