#!/usr/bin/env bash
# Puts a backup back. The data that is there now is moved aside, not deleted.
#   bash restore.sh /var/backups/jashore-bazar/db-20270101-034000.db.gz
#   bash restore.sh /root/full-20270101-034000.tar.gz
set -euo pipefail
FILE="$(realpath "${1:?Give the backup file}")"; cd "$(dirname "${BASH_SOURCE[0]}")"
get() { { grep -E "^$1=" .env || true; } | tail -1 | cut -d= -f2- | tr -d "'\""; }
DATA="$(get DATA_PATH)"; DATA="${DATA:-/var/lib/jashore-bazar}"; NEW="$(mktemp -d "$(dirname "$DATA")/restore.XXXX")"; trap 'rm -rf "$NEW"' EXIT
case "$FILE" in *.tar.gz) tar -C "$NEW" -xzf "$FILE" ;; *.db.gz) gzip -dc "$FILE" > "$NEW/backup.db" ;; *) echo "Not a backup file: $FILE" >&2; exit 1 ;; esac
[[ "$(head -c 15 "$NEW/backup.db")" == "SQLite format 3" ]] || { echo "This backup has no usable database." >&2; exit 1; }
[[ "${YES:-}" == 1 ]] || { read -r -p "Replace the site's data with $(basename "$FILE")? Type yes: " A; [[ "$A" == yes ]] || exit 1; }
OLD="$DATA/before-restore-$(date +%Y%m%d-%H%M%S)"
docker compose stop app
install -d -m 700 "$OLD"; for f in bazar.db bazar.db-wal bazar.db-shm; do [[ ! -e "$DATA/$f" ]] || mv "$DATA/$f" "$OLD/"; done
mv "$NEW/backup.db" "$DATA/bazar.db"
if [[ -d "$NEW/photos" ]]; then mkdir -p "$DATA/photos"; cp -a "$NEW/photos/." "$DATA/photos/"; fi
chown -R 1000:1000 "$DATA/bazar.db" "$DATA/photos"
docker compose start app; echo "Restored. The earlier database is in $OLD"
