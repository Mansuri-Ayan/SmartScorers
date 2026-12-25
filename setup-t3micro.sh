#!/usr/bin/env bash
# Sets up a t3.micro-sized Ubuntu 26.04 box: Node 26, PostgreSQL 18, Valkey, Caddy (tuned for 1 GB RAM).
# Works the same on WSL2 (local) and on a fresh EC2 instance. Safe to run more than once.
# Usage:  sudo bash setup-t3micro.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this with sudo: sudo bash $0"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
MARK="# --- caelevate t3.micro tuning ---"
NODE_MAJOR="${NODE_MAJOR:-26}"
SECRETS_DIR="/etc/smartscorers"
FORCE_RESET_PASSWORDS="${FORCE_RESET_PASSWORDS:-0}"
IS_WSL=0
grep -qi microsoft /proc/version 2>/dev/null && IS_WSL=1

mkdir -p "$SECRETS_DIR"
chmod 700 "$SECRETS_DIR"

echo "==> Updating packages"
apt-get update -y
apt-get install -y curl ca-certificates gnupg openssl

# ---------- Node.js (pinned major) ----------
CURRENT_NODE_MAJOR=""
if command -v node >/dev/null 2>&1; then
  CURRENT_NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)"
fi
if [ "$CURRENT_NODE_MAJOR" != "$NODE_MAJOR" ]; then
  echo "==> Installing Node.js ${NODE_MAJOR}.x"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
else
  echo "==> Node ${NODE_MAJOR}.x already installed: $(node -v)"
fi

# ---------- PostgreSQL ----------
echo "==> Installing PostgreSQL"
apt-get install -y postgresql
PGVER="$(ls /etc/postgresql | sort -V | tail -n 1)"
PGCONF_D="/etc/postgresql/${PGVER}/main/conf.d"
mkdir -p "$PGCONF_D"
cat > "${PGCONF_D}/99-t3micro.conf" <<'EOF'
# Tuned for ~1 GB RAM shared with Node and Valkey
shared_buffers = 128MB
effective_cache_size = 384MB
work_mem = 4MB
maintenance_work_mem = 32MB
max_connections = 30
EOF
systemctl enable postgresql >/dev/null 2>&1 || true
systemctl restart postgresql

ensure_role_secret() {
  local file="$1"
  local explicit="${2:-}"
  if [ -n "$explicit" ]; then
    printf '%s\n' "$explicit" > "$file"
    chmod 600 "$file"
    return 0
  fi
  if [ ! -f "$file" ] || [ "$FORCE_RESET_PASSWORDS" = "1" ]; then
    openssl rand -hex 24 > "$file"
    chmod 600 "$file"
    return 0
  fi
  return 1
}

UPDATE_ADMIN=0
UPDATE_OWNER=0
UPDATE_APP=0
ensure_role_secret "$SECRETS_DIR/pg_postgres.pass" "${PG_PASSWORD:-}" && UPDATE_ADMIN=1 || true
ensure_role_secret "$SECRETS_DIR/pg_owner.pass" && UPDATE_OWNER=1 || true
ensure_role_secret "$SECRETS_DIR/pg_app.pass" && UPDATE_APP=1 || true

PG_ADMIN_PW="$(tr -d '\r\n' < "$SECRETS_DIR/pg_postgres.pass")"
PG_OWNER_PW="$(tr -d '\r\n' < "$SECRETS_DIR/pg_owner.pass")"
PG_APP_PW="$(tr -d '\r\n' < "$SECRETS_DIR/pg_app.pass")"

(
  cd /tmp
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 <<'SQL'
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'smartscorers_owner') THEN
    CREATE ROLE smartscorers_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'smartscorers_app') THEN
    CREATE ROLE smartscorers_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;
SQL

  if [ "$UPDATE_ADMIN" -eq 1 ]; then
    runuser -u postgres -- psql -v ON_ERROR_STOP=1 -v pw="$PG_ADMIN_PW" <<'SQL'
ALTER USER postgres WITH PASSWORD :'pw';
SQL
  fi
  if [ "$UPDATE_OWNER" -eq 1 ]; then
    runuser -u postgres -- psql -v ON_ERROR_STOP=1 -v pw="$PG_OWNER_PW" <<'SQL'
ALTER ROLE smartscorers_owner WITH PASSWORD :'pw';
SQL
  fi
  if [ "$UPDATE_APP" -eq 1 ]; then
    runuser -u postgres -- psql -v ON_ERROR_STOP=1 -v pw="$PG_APP_PW" <<'SQL'
ALTER ROLE smartscorers_app WITH PASSWORD :'pw';
SQL
  fi

  if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'smartscorers'" | grep -q 1; then
    runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE smartscorers OWNER smartscorers_owner;"
  fi

  runuser -u postgres -- psql -d smartscorers -v ON_ERROR_STOP=1 <<'SQL'
GRANT USAGE, CREATE ON SCHEMA public TO smartscorers_owner;
GRANT USAGE ON SCHEMA public TO smartscorers_app;
ALTER DEFAULT PRIVILEGES FOR ROLE smartscorers_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO smartscorers_app;
ALTER DEFAULT PRIVILEGES FOR ROLE smartscorers_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO smartscorers_app;
SQL
)
echo "    PostgreSQL secrets stored under $SECRETS_DIR/pg_*.pass"

# ---------- Valkey ----------
echo "==> Installing Valkey"
if apt-cache show valkey >/dev/null 2>&1; then
  apt-get install -y valkey
  VCONF="/etc/valkey/valkey.conf"
  VALKEY_PASS_FILE="$SECRETS_DIR/valkey.pass"
  if [ -f /etc/caelevate/valkey.pass ] && [ ! -f "$VALKEY_PASS_FILE" ]; then
    cp /etc/caelevate/valkey.pass "$VALKEY_PASS_FILE"
    chmod 600 "$VALKEY_PASS_FILE"
  fi
  if [ ! -f "$VALKEY_PASS_FILE" ]; then
    openssl rand -hex 24 > "$VALKEY_PASS_FILE"
    chmod 600 "$VALKEY_PASS_FILE"
  fi
  if [ -f "$VCONF" ] && ! grep -q "$MARK" "$VCONF"; then
    {
      echo "$MARK"
      echo "bind 127.0.0.1"
      echo "maxmemory 128mb"
      echo "maxmemory-policy allkeys-lru"
      echo "requirepass $(tr -d '\r\n' < "$VALKEY_PASS_FILE")"
    } >> "$VCONF"
  fi
  systemctl enable valkey >/dev/null 2>&1 || systemctl enable valkey-server >/dev/null 2>&1 || true
  systemctl restart valkey 2>/dev/null || systemctl restart valkey-server 2>/dev/null || \
    echo "!! Could not restart Valkey - check its service name with: systemctl list-units | grep -i valkey"
  echo "    Valkey password saved in $VALKEY_PASS_FILE"
else
  echo "!! Valkey is not in this Ubuntu's package list. Skipping - tell me and we will pick another install route."
fi

# ---------- Caddy ----------
echo "==> Installing Caddy"
apt-get install -y caddy
systemctl enable caddy >/dev/null 2>&1 || true

# ---------- Tailscale (local WSL dev only, for optional Funnel HTTPS) ----------
if [ "$IS_WSL" -eq 1 ] && ! command -v tailscale >/dev/null 2>&1; then
  echo "==> Installing Tailscale"
  curl -fsSL https://tailscale.com/install.sh | sh
  systemctl enable --now tailscaled >/dev/null 2>&1 || true
fi

# ---------- Swap (real server only; WSL gets swap from .wslconfig) ----------
if [ "$IS_WSL" -eq 0 ] && [ "$(swapon --show --noheadings | wc -l)" -eq 0 ]; then
  echo "==> Creating 1 GB swap file"
  fallocate -l 1G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# ---------- Firewall (real server only; WSL2 uses Windows host NAT) ----------
if [ "$IS_WSL" -eq 0 ]; then
  echo "==> Configuring UFW firewall"
  apt-get install -y ufw
  ufw default deny incoming
  ufw default allow outgoing
  ufw allow OpenSSH
  ufw allow 80/tcp
  ufw allow 443/tcp
  ufw --force enable
fi

echo
echo "==> Done. Check the box:"
echo "    free -m   (total ~1000 MB)"
echo "    nproc     (2)"
echo "    node -v ; psql --version ; caddy version"
echo "    Secrets stored in $SECRETS_DIR/"
