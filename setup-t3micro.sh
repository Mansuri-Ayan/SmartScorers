#!/usr/bin/env bash
# Sets up a t3.micro-sized Ubuntu box: Node LTS, PostgreSQL, Valkey (tuned for 1 GB RAM).
# Works the same on WSL2 (local) and on the EC2 instance. Safe to run more than once.
# Usage:  sudo bash setup-t3micro.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this with sudo: sudo bash $0"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
MARK="# --- caelevate t3.micro tuning ---"
IS_WSL=0
grep -qi microsoft /proc/version 2>/dev/null && IS_WSL=1

echo "==> Updating packages"
apt-get update -y
apt-get install -y curl ca-certificates gnupg openssl

# ---------- Node.js (current LTS) ----------
if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js LTS"
  curl -fsSL https://deb.nodesource.com/setup_lts.x | bash -
  apt-get install -y nodejs
else
  echo "==> Node already installed: $(node -v)"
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

PG_PASSWORD="${PG_PASSWORD:-Ayan_2004}"
(
  cd /tmp
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -v pw="$PG_PASSWORD" <<'SQL'
ALTER USER postgres WITH PASSWORD :'pw';
SQL
)

# ---------- Valkey ----------
echo "==> Installing Valkey"
if apt-cache show valkey >/dev/null 2>&1; then
  apt-get install -y valkey
  VCONF="/etc/valkey/valkey.conf"
  if [ -f "$VCONF" ] && ! grep -q "$MARK" "$VCONF"; then
    mkdir -p /etc/caelevate
    if [ ! -f /etc/caelevate/valkey.pass ]; then
      openssl rand -hex 24 > /etc/caelevate/valkey.pass
      chmod 600 /etc/caelevate/valkey.pass
    fi
    {
      echo "$MARK"
      echo "bind 127.0.0.1"
      echo "maxmemory 128mb"
      echo "maxmemory-policy allkeys-lru"
      echo "requirepass $(cat /etc/caelevate/valkey.pass)"
    } >> "$VCONF"
  fi
  systemctl enable valkey >/dev/null 2>&1 || systemctl enable valkey-server >/dev/null 2>&1 || true
  systemctl restart valkey 2>/dev/null || systemctl restart valkey-server 2>/dev/null || \
    echo "!! Could not restart Valkey - check its service name with: systemctl list-units | grep -i valkey"
  echo "    Valkey password saved in /etc/caelevate/valkey.pass"
else
  echo "!! Valkey is not in this Ubuntu's package list. Skipping - tell me and we will pick another install route."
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

echo
echo "==> Done. Check the box:"
echo "    free -m   (total ~1000 MB)"
echo "    nproc     (2)"
echo "    node -v ; psql --version"
echo "    Start your API later with: node --max-old-space-size=256 dist/server.js"
