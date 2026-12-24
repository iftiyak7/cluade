#!/usr/bin/env bash
# Copies the database while the site keeps running, and keeps 14 days.
#   bash backup.sh          accounts, ads and messages (small; runs every night)
#   bash backup.sh full     the same plus every photo, in one file to download and keep elsewhere
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
get() { { grep -E "^$1=" .env || true; } | tail -1 | cut -d= -f2- | tr -d "'\""; }
DATA="$(get DATA_PATH)"; DATA="${DATA:-/var/lib/jashore-bazar}"; DEST="${BACKUP_DIR:-/var/backups/jashore-bazar}"
install -d -m 700 "$DEST"; NOW="$(date +%Y%m%d-%H%M%S)"
docker compose exec -T app node --disable-warning=ExperimentalWarning src/cli.js backup /data/backup.db
if [[ "${1:-}" == full ]]; then
  FILE="$DEST/full-$NOW.tar.gz"; tar -C "$DATA" -czf "$FILE.tmp" backup.db photos
else
  FILE="$DEST/db-$NOW.db.gz"; gzip -c "$DATA/backup.db" > "$FILE.tmp"
fi
rm -f "$DATA/backup.db"; chmod 600 "$FILE.tmp"; mv "$FILE.tmp" "$FILE"
find "$DEST" -name 'db-*.db.gz' -mtime +14 -delete
echo "$(date -Is) backup ok: $FILE ($(du -h "$FILE" | cut -f1))"
