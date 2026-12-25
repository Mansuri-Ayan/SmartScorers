#!/usr/bin/env bash
# Pull/build, migrate, and (re)start SmartScorers API + Caddy.
# Works both directly in the local WSL workspace and via Git on EC2.
#
# Local WSL:   bash deploy.sh
# First EC2:   REPO_URL=https://github.com/Mansuri-Ayan/SmartScorers.git bash deploy.sh
# Later EC2:   bash deploy.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${APP_DIR:-$HOME/app}"
PROJECT_SUBDIR="${PROJECT_SUBDIR:-SmartScorers}"
BRANCH="${BRANCH:-main}"
SERVICE="smartscorers-api"
SITE_ADDRESS="${SITE_ADDRESS:-:80}"
WEB_DEPLOY_DIR="/var/www/smartscorers/dist"

if [ -n "${REPO_URL:-}" ] || [ -d "$APP_DIR/.git" ]; then
  if [ ! -d "$APP_DIR/.git" ]; then
    git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
  fi
  cd "$APP_DIR"
  git pull --ff-only origin "$BRANCH"
  BASE_DIR="$APP_DIR"
elif [ -f "$SCRIPT_DIR/$PROJECT_SUBDIR/pnpm-workspace.yaml" ] || [ -f "$SCRIPT_DIR/pnpm-workspace.yaml" ]; then
  echo "==> Running in local workspace mode ($SCRIPT_DIR)"
  BASE_DIR="$SCRIPT_DIR"
else
  echo "Set REPO_URL=<git url> for first remote deploy." >&2
  exit 1
fi

PROJECT_DIR="$BASE_DIR"
if [ -d "$BASE_DIR/$PROJECT_SUBDIR" ] && [ -f "$BASE_DIR/$PROJECT_SUBDIR/pnpm-workspace.yaml" ]; then
  PROJECT_DIR="$BASE_DIR/$PROJECT_SUBDIR"
fi

cd "$PROJECT_DIR"
command -v pnpm >/dev/null 2>&1 || sudo npm install -g pnpm
if ! command -v caddy >/dev/null 2>&1; then
  echo "Error: caddy is not installed. Run sudo bash setup-t3micro.sh first." >&2
  exit 1
fi

export NODE_OPTIONS="--max-old-space-size=512"

ENV_FILE="$PROJECT_DIR/.env"
if [ ! -f "$ENV_FILE" ]; then
  echo "Error: Missing $ENV_FILE - copy .env.example and set database/valkey/JWT secrets before deploying." >&2
  exit 1
fi

pnpm install --frozen-lockfile
DATABASE_URL="${DATABASE_URL:-postgresql://placeholder:placeholder@127.0.0.1:5432/placeholder}" \
  pnpm --filter @smartscorers/db generate
pnpm --filter @smartscorers/shared build
pnpm --filter @smartscorers/db build
pnpm --filter @smartscorers/api build
pnpm --filter @smartscorers/web build

if ls packages/db/prisma/migrations/*/migration.sql >/dev/null 2>&1; then
  pnpm --filter @smartscorers/db migrate:deploy
  pnpm --filter @smartscorers/db seed
else
  echo "==> No SQL migrations yet; skipping prisma migrate deploy"
fi

# ---- systemd API service ----
UNIT="/etc/systemd/system/${SERVICE}.service"
sudo tee "$UNIT" >/dev/null <<EOF
[Unit]
Description=SmartScorers API
After=network.target postgresql.service valkey.service

[Service]
User=$(id -un)
WorkingDirectory=$PROJECT_DIR/apps/api
EnvironmentFile=-$ENV_FILE
ExecStart=/usr/bin/env NODE_ENV=production $(command -v node) --max-old-space-size=256 dist/server.js
Restart=on-failure
MemoryMax=400M
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable "$SERVICE" >/dev/null 2>&1 || true
sudo systemctl restart "$SERVICE"

# ---- Caddy reverse proxy + static frontend ----
sudo mkdir -p "$WEB_DEPLOY_DIR"
sudo rm -rf "${WEB_DEPLOY_DIR:?}/"*
sudo cp -a "$PROJECT_DIR/apps/web/dist/." "$WEB_DEPLOY_DIR/"
sudo chmod -R a+rX /var/www/smartscorers

# Copy Caddyfile into /etc/caddy/ so caddy user never needs read access inside $HOME
sudo cp "$PROJECT_DIR/infra/Caddyfile" /etc/caddy/Caddyfile
sudo mkdir -p /etc/systemd/system/caddy.service.d
sudo tee /etc/systemd/system/caddy.service.d/override.conf >/dev/null <<EOF
[Service]
Environment="SITE_ADDRESS=$SITE_ADDRESS"
Environment="WEB_ROOT=$WEB_DEPLOY_DIR"
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now caddy >/dev/null 2>&1 || true
sudo systemctl restart caddy

# ---- Wait for API health directly on loopback:5000 (works even with domain/HTTPS redirects) ----
echo "==> Waiting for API health on http://127.0.0.1:5000/api/v1/health ..."
HEALTH_JSON=""
for _ in $(seq 1 90); do
  if HEALTH_JSON="$(curl -sf http://127.0.0.1:5000/api/v1/health 2>/dev/null)"; then
    break
  fi
  sleep 0.5
done

echo ""
echo "=== Service Status ==="
for svc in postgresql valkey "$SERVICE" caddy; do
  printf "  %-18s %s\n" "$svc:" "$(systemctl is-active "$svc" 2>/dev/null || echo inactive)"
done

echo ""
echo "=== Endpoints ==="
echo "  Local Web:   http://localhost"
echo "  Local API:   http://127.0.0.1:5000/api/v1/health"

HTTPS_URL=""
if command -v tailscale >/dev/null 2>&1; then
  HTTPS_URL="$(sudo tailscale funnel status 2>/dev/null | grep -Eo 'https://[^ )]+' | head -n 1 || true)"
fi
if [ -z "$HTTPS_URL" ]; then
  QT_HOST="$(curl -sf http://127.0.0.1:20241/quicktunnel 2>/dev/null | grep -Eo '"hostname":"[^"]+"' | cut -d'"' -f4 || true)"
  [ -n "$QT_HOST" ] && HTTPS_URL="https://$QT_HOST"
fi
if [ -z "$HTTPS_URL" ] && [ "$SITE_ADDRESS" != ":80" ]; then
  HTTPS_URL="https://$SITE_ADDRESS"
fi

if [ -n "$HTTPS_URL" ]; then
  echo "  Public HTTPS: $HTTPS_URL"
  echo "  HTTPS Health: ${HTTPS_URL%/}/api/v1/health"
else
  echo "  Public HTTPS: (none active; run 'sudo tailscale funnel --bg 80')"
fi

echo ""
echo "=== Server Log (last 15 lines) ==="
sudo journalctl -u "$SERVICE" -n 15 --no-pager || true
echo ""

if [ -n "$HEALTH_JSON" ]; then
  echo "=== Health Check ==="
  echo "  $HEALTH_JSON"
  echo ""
  echo "Tip: tail live logs with: sudo journalctl -u $SERVICE -f"
else
  echo "!! Deploy failed: API did not answer on http://127.0.0.1:5000/api/v1/health within 45s." >&2
  exit 1
fi
