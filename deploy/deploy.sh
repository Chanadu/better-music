#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/pi/better-music"

echo "==> building backend"
cd "$APP_DIR/backend"
mkdir -p build
/usr/local/go/bin/go build -mod=readonly -o build/better-music-backend .

echo "==> building frontend"
cd "$APP_DIR/frontend"
npm ci
npm run build

echo "==> restarting services"
sudo systemctl restart better-music-backend
sudo systemctl reload caddy

echo "==> deploy complete"
