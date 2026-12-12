#!/usr/bin/env bash
set -euo pipefail

OUT_DIR="${PWD}/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
ARCHIVE="${OUT_DIR}/receiptbook-postgres-${STAMP}.dump"

mkdir -p "${OUT_DIR}"
docker compose -f docker-compose.web.yml exec -T postgres \
  sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "${ARCHIVE}"
echo "Backup created: ${ARCHIVE}"
