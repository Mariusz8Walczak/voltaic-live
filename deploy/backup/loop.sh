#!/bin/sh
# Runs backup.sh every day at BACKUP_HOUR_UTC (default 03). Logs go to `docker compose logs backup`.
set -eu
hour=${BACKUP_HOUR_UTC:-03}
while true; do
  now=$(date -u +%s)
  next=$(date -u -d "$(date -u +%Y-%m-%d) $hour:00:00" +%s)
  [ "$next" -le "$now" ] && next=$((next + 86400))
  echo "next backup at $(date -u -d "@$next" '+%Y-%m-%d %H:%M UTC')"
  sleep $((next - now))
  /backup.sh || echo "backup FAILED"
done
