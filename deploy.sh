#!/usr/bin/env bash
# Pull the latest code and (re)start the API. Same script for the WSL box and the EC2 server.
#
# Workflow:  push from your Windows IDE with Git  ->  run this inside the box.
#   First run:  REPO_URL=git@github.com:<you>/<repo>.git bash deploy.sh
#   Later runs: bash deploy.sh
#
# NOTE: package names below (api, db) and paths (apps/api) follow the planned monorepo layout.
# Adjust them when the project is scaffolded.
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/app}"
BRANCH="${BRANCH:-main}"
SERVICE="caelevate-api"

if [ ! -d "$APP_DIR/.git" ]; then
  : "${REPO_URL:?First run needs REPO_URL=<git url>}"
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

cd "$APP_DIR"
git pull --ff-only origin "$BRANCH"

command -v pnpm >/dev/null 2>&1 || sudo npm install -g pnpm
export NODE_OPTIONS="--max-old-space-size=512"

pnpm install --frozen-lockfile
pnpm --filter db exec prisma generate
pnpm --filter api build
pnpm --filter db exec prisma migrate deploy

# ---- systemd service (created once) ----
UNIT="/etc/systemd/system/${SERVICE}.service"
if [ ! -f "$UNIT" ]; then
  [ -f "$APP_DIR/apps/api/.env" ] || echo "!! Missing $APP_DIR/apps/api/.env - the API will not start without it."
  sudo tee "$UNIT" >/dev/null <<EOF
[Unit]
Description=CA Elevate API
After=network.target postgresql.service

[Service]
User=$(id -un)
WorkingDirectory=$APP_DIR/apps/api
EnvironmentFile=-$APP_DIR/apps/api/.env
ExecStart=$(command -v node) --max-old-space-size=256 dist/server.js
Restart=on-failure
MemoryMax=400M

[Install]
WantedBy=multi-user.target
EOF
  sudo systemctl daemon-reload
  sudo systemctl enable "$SERVICE"
fi

sudo systemctl restart "$SERVICE"
sudo systemctl --no-pager --lines=5 status "$SERVICE" || true
