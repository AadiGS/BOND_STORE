#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────
# ONE-TIME server setup for a fresh Ubuntu Lightsail box.
#
# The server starts completely empty — no Node, no database, nothing. This
# installs everything the site needs, once. Run it as the `ubuntu` user.
#
# It is safe to re-run (each step checks before installing).
#
# Run:  bash scripts/server-setup.sh
# ─────────────────────────────────────────────────────────────────────────
set -euo pipefail

echo "==> 1. System packages"
sudo apt-get update -y
sudo apt-get install -y curl git nginx postgresql postgresql-contrib ufw

echo "==> 2. Swap file (4 GB) — lets a 2 GB box build Next.js without running out of memory"
if [ ! -f /swapfile ]; then
  sudo fallocate -l 4G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

echo "==> 3. Node.js 20 + pnpm"
if ! command -v node >/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
sudo corepack enable
corepack prepare pnpm@latest --activate

echo "==> 4. pm2 (keeps the app running 24/7)"
sudo npm install -g pm2

echo "==> 5. PostgreSQL database + user"
echo "    Set a strong DB password, then paste it into ~/bondstore/.env (DATABASE_URL)."
sudo -u postgres psql <<'SQL' || true
CREATE DATABASE bond_store;
CREATE USER bond_app WITH PASSWORD 'CHANGE_ME_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE bond_store TO bond_app;
ALTER DATABASE bond_store OWNER TO bond_app;
SQL

echo "==> 6. Firewall — allow SSH + web only"
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

echo "==> 7. Clone the repository into ~/bondstore"
echo "    (If the repo is PRIVATE, first add this box's SSH key as a read-only"
echo "     Deploy Key on GitHub — see the deployment notes.)"
if [ ! -d "$HOME/bondstore/.git" ]; then
  git clone https://github.com/AadiGS/BOND_STORE.git "$HOME/bondstore"
fi

echo "==> 8. Persistent upload folders (invoice PDFs, letterheads, media)"
mkdir -p "$HOME/bondstore/public/uploads" "$HOME/bondstore/private-uploads/secure"

echo ""
echo "✓ Base setup done. Next, still on the server:"
echo "  1. Create ~/bondstore/.env from .env.production.example and fill in real values."
echo "  2. cd ~/bondstore && pnpm install && pnpm build"
echo "  3. pnpm payload migrate   (create + apply the initial DB schema)"
echo "  4. pm2 start ecosystem.config.cjs && pm2 save && pm2 startup"
echo "  5. Configure nginx (deploy/nginx.conf) + certbot for HTTPS."
