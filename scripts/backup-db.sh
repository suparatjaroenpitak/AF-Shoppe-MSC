#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

FILE="$BACKUP_DIR/msc_computer_store_${TIMESTAMP}.sql.gz"
echo "Creating PostgreSQL backup at $FILE..."
docker exec msc_postgres pg_dump -U "${POSTGRES_USER:-msc_user}" "${POSTGRES_DB:-msc_computer_store}" | gzip > "$FILE"
echo "Backup completed: $FILE"
