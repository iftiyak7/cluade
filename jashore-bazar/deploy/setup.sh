#!/usr/bin/env bash
# Puts Jashore Bazar on this server. Run it again after `git pull` or after changing .env; it never
# deletes ads, photos or accounts. Works with CloudPanel, or on a plain Ubuntu server without it.
#   bash deploy/setup.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
say() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }
[[ $EUID -eq 0 ]] || die "Run this as root (sudo -i first)."

say "1/6 Docker"
if ! docker compose version >/dev/null 2>&1; then curl -fsSL https://get.docker.com | sh; fi
docker info >/dev/null 2>&1 || { systemctl enable --now containerd docker || true; sleep 3; }
docker info >/dev/null 2>&1 || die "Docker is not running. Check: systemctl status docker"
docker compose version

say "2/6 Settings"
if [[ ! -f .env ]]; then
  if [[ -z "${DOMAIN:-}" ]]; then
    IP="$(curl -fsS4 -m 10 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
    echo "Which address should the site have? Its DNS must have an A record pointing to ${IP}."
    echo "No domain yet? Press Enter to use a free test address."
    read -r -p "Domain [bazar.${IP//./-}.sslip.io]: " DOMAIN || true
    DOMAIN="${DOMAIN:-bazar.${IP//./-}.sslip.io}"
  fi
  DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN%%/*}"; DOMAIN="${DOMAIN,,}"
  [[ "$DOMAIN" =~ ^[a-z0-9.-]+\.[a-z0-9-]+$ ]] || die "That does not look like a domain: $DOMAIN"
  sed "s|^DOMAIN=.*|DOMAIN=${DOMAIN}|" .env.example > .env
fi
chmod 600 .env
get() { { grep -E "^$1=" .env || true; } | tail -1 | cut -d= -f2- | tr -d "'\""; }
DOMAIN="$(get DOMAIN)"; PORT="$(get PORT)"; PORT="${PORT:-18100}"; DATA="$(get DATA_PATH)"; DATA="${DATA:-/var/lib/jashore-bazar}"
[[ -n "$DOMAIN" ]] || die "Set DOMAIN in $(pwd)/.env"
echo "Site: https://${DOMAIN}   Data: ${DATA}"
if [[ -z "$(docker compose ps -q app 2>/dev/null)" ]] && ss -ltn | grep -qE "[:.]${PORT}\s"; then die "Port ${PORT} is already used by something else. Change PORT in $(pwd)/.env and run this again."; fi

say "3/6 Building and starting (a few minutes the first time)"
install -d -o 1000 -g 1000 -m 750 "$DATA"
PROFILE=()
if ! command -v clpctl >/dev/null; then
  if [[ -n "$(docker compose --profile caddy ps -q caddy 2>/dev/null)" ]] || ! ss -ltn | grep -qE '[:.](80|443)\s'; then PROFILE=(--profile caddy); else echo "Another web server uses ports 80 and 443. Point it at http://127.0.0.1:${PORT} yourself."; fi
fi
docker compose "${PROFILE[@]}" up -d --build --remove-orphans
for _ in $(seq 1 30); do curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1 && break; sleep 2; done
curl -fsS "http://127.0.0.1:${PORT}/healthz" || { docker compose logs --tail 25 app; die "The site did not start. The lines above say why."; }
echo

say "4/6 Address and HTTPS"
if command -v clpctl >/dev/null; then
  if compgen -G "/etc/nginx/sites-enabled/${DOMAIN}.conf" >/dev/null; then echo "CloudPanel already has ${DOMAIN}."; else
    clpctl site:add:reverse-proxy --domainName="${DOMAIN}" --reverseProxyUrl="http://127.0.0.1:${PORT}" --siteUser="bazar$(openssl rand -hex 2)" --siteUserPassword="Jb_$(openssl rand -hex 12)_A9" || die "CloudPanel could not add ${DOMAIN}. Read its message above."
  fi
  if curl -fsS -m 15 "https://${DOMAIN}/healthz" >/dev/null 2>&1; then echo "HTTPS already works."; else
    clpctl lets-encrypt:install:certificate --domainName="${DOMAIN}" || echo "No certificate yet. Check that ${DOMAIN} points to this server, then run this script again."
  fi
fi

say "5/6 Daily backup at 03:40"
LINE="40 3 * * * $(pwd)/backup.sh >> /var/log/jashore-bazar-backup.log 2>&1"
if command -v crontab >/dev/null; then ( { crontab -l 2>/dev/null || true; } | { grep -vF "$(pwd)/backup.sh" || true; }; echo "$LINE" ) | crontab -; else echo "cron is not installed, so there is no nightly backup. Run: apt-get install -y cron, then this script again."; fi
bash ./backup.sh || echo "The first backup failed; it runs again tonight."

say "6/6 Admin account"
ADMINS="$(docker compose exec -T app node --disable-warning=ExperimentalWarning src/cli.js admins)"
if [[ "$ADMINS" == 0 && -t 0 ]]; then
  read -r -p "Your mobile number (for signing in as admin): " PHONE; read -r -p "Your name: " NAME
  docker compose exec app node --disable-warning=ExperimentalWarning src/cli.js create-admin "$PHONE" "$NAME" || echo "Not created. Try: cd $(pwd) && docker compose exec app node src/cli.js create-admin 01XXXXXXXXX \"Name\""
elif [[ "$ADMINS" == 0 ]]; then echo "No admin yet. Run: cd $(pwd) && docker compose exec app node src/cli.js create-admin 01XXXXXXXXX \"Name\""; else echo "You already have an admin account."; fi

say "Finished"
for _ in 1 2 3 4 5 6; do curl -fsS -m 10 "https://${DOMAIN}/healthz" >/dev/null 2>&1 && OK=yes && break; OK=no; sleep 5; done
echo "  Site:   https://${DOMAIN}        (opens with HTTPS: ${OK})"
echo "  Admin:  https://${DOMAIN}/admin"
if [[ $OK == yes ]]; then
  # A web server in front may refuse large photos. The phone shrinks them first, so this is only a hint.
  CODE="$(head -c 6000000 /dev/zero | curl -sS -m 60 -o /dev/null -w '%{http_code}' -X POST --data-binary @- -H 'Content-Type: application/octet-stream' "https://${DOMAIN}/api/photos" || true)"
  [[ $CODE != 413 ]] || echo "  Tip: nginx refuses files over its limit. In CloudPanel open the site, Vhost, and add this line under server_name:  client_max_body_size 15m;"
fi
