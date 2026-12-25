# SmartScorers Setup & Operations Guide

## 1. Local WSL2 Box (`caelevate-t3`)
Simulates an AWS `t3.micro` (1 GiB RAM, 2 vCPUs, 1 GiB swap, Ubuntu 26.04 LTS).

- Create box: `powershell -NoProfile -ExecutionPolicy Bypass -File .\wsl-create.ps1 -Yes`
- Enter box: `wsl -d caelevate-t3`
- Stop box: `wsl --terminate caelevate-t3` (or `wsl --shutdown`)
- Remove box (with backup & `.wslconfig` restore): `.\wsl-destroy.ps1`

Inside `setup-t3micro.sh`, Node `26.x`, PostgreSQL 18, Valkey 9, Caddy, and (on EC2) UFW + swap are configured, with generated database/Valkey passwords saved under `/etc/smartscorers/`.

## 2. Environment Setup (First Time)
Inside `wsl -d caelevate-t3`:
```bash
cd /mnt/d/Dev/projects/learning/Trying_Something_new/SmartScorers
cp .env.example .env
```
Populate `.env` with the generated secrets from `sudo cat /etc/smartscorers/pg_app.pass`, `sudo cat /etc/smartscorers/pg_owner.pass`, and `sudo cat /etc/smartscorers/valkey.pass`, plus strong random `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`, and set `VITE_API_URL=/api/v1`.

## 3. Running Locally

### Option A — Development Mode (Hot Reload)
Stop `smartscorers-api` first if running (`sudo systemctl stop smartscorers-api`), then open two terminals inside `wsl -d caelevate-t3`:
- **API (`:5000`):** `cd SmartScorers && pnpm dev:api`
- **Web (`:5173`, proxies `/api` and `/health`):** `cd SmartScorers && pnpm dev:web -- --host`

### Option B — Production-Like Mode (Caddy + systemd)
From the repository root inside `wsl -d caelevate-t3`:
```bash
bash deploy.sh
```
- Local web: `http://localhost`
- Local detailed health (loopback only): `curl http://127.0.0.1:5000/api/v1/health`
- Live logs: `sudo journalctl -u smartscorers-api -f`

### Persistent Dev HTTPS (Tailscale Funnel)
- Enable: `sudo tailscale funnel --bg 80`
- Check URL: `sudo tailscale funnel status`
- Disable public access: `sudo tailscale funnel --https=443 off`

## 4. Fresh EC2 `t3.micro` Deployment
1. Launch Ubuntu 26.04 LTS (`t3.micro`, switch CPU credits to `standard` mode, open Security Group ports `22`, `80`, `443`).
2. Run `sudo bash setup-t3micro.sh`.
3. Clone repo and create `SmartScorers/.env` using `/etc/smartscorers/` passwords.
4. Run `SITE_ADDRESS=your-domain.com REPO_URL=https://github.com/Mansuri-Ayan/SmartScorers.git bash deploy.sh`.

## 5. Instance Sizing
- Optimal backend instances on `t3.micro` (1 GiB RAM): **1 instance** (`--max-old-space-size=256`, `MemoryMax=400M`).
- Scale to 2+ instances only after upgrading RAM (2–4 GiB+) and moving rate-limit and Socket.IO state to Valkey.
