#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="${1:-}"
if [ -z "${ARCHIVE}" ]; then
  ARCHIVE="$(ls -1t "${PWD}/backups"/receiptbook-postgres-*.dump 2>/dev/null | head -n 1 || true)"
fi
if [ -z "${ARCHIVE}" ] || [ ! -f "${ARCHIVE}" ]; then
  echo "Usage: $0 <backup.dump>" >&2
  exit 1
fi

docker compose -f docker-compose.web.yml exec -T postgres \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < "${ARCHIVE}"
echo "Restored from: ${ARCHIVE}"
