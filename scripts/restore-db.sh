#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $BACKUP_FILE"
  exit 1
fi

echo "Restoring PostgreSQL backup from $BACKUP_FILE..."
gunzip -c "$BACKUP_FILE" | docker exec -i msc_postgres psql -U "${POSTGRES_USER:-msc_user}" -d "${POSTGRES_DB:-msc_computer_store}"
echo "Restore completed."
