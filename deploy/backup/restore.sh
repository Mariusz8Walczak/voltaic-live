#!/bin/sh
# Restore one backup set by timestamp (run inside the backup container, app services stopped):
#   restore.sh 20261209T030000Z
set -eu
ts=${1:?usage: restore.sh <timestamp>, see ls /backups}
for db in saleor payments; do
  f="/backups/$db-$ts.dump"
  [ -f "$f" ] || { echo "skip $db (no $f)"; continue; }
  psql -h db -U saleor -d postgres -c "DROP DATABASE IF EXISTS $db WITH (FORCE)" -c "CREATE DATABASE $db"
  pg_restore -h db -U saleor -d "$db" --no-owner "$f"
  echo "restored $db"
done
if [ -f "/backups/media-$ts.tar.gz" ]; then
  find /media -mindepth 1 -delete
  tar -xzf "/backups/media-$ts.tar.gz" -C /media
  echo "restored media"
fi
