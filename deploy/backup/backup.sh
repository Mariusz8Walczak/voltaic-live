#!/bin/sh
# One backup run: custom-format dumps of both databases + media tarball, then retention cleanup.
set -eu
ts=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p /backups
for db in saleor payments; do
  if psql -h db -U saleor -lqt | cut -d'|' -f1 | grep -qw "$db"; then
    pg_dump -h db -U saleor -Fc -f "/backups/$db-$ts.dump.part" "$db"
    mv "/backups/$db-$ts.dump.part" "/backups/$db-$ts.dump"
  fi
done
tar -czf "/backups/media-$ts.tar.gz" -C /media .
find /backups -type f -mtime +"${BACKUP_RETENTION_DAYS:-14}" -delete
echo "backup $ts done: $(ls /backups | grep -c "$ts") files"
