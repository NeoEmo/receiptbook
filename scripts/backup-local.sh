#!/usr/bin/env bash
set -euo pipefail

DB_DIR="${HOME}/.receiptbook/db"
OUT_DIR="${PWD}/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
ARCHIVE="${OUT_DIR}/receiptbook-h2-${STAMP}.tar.gz"

if [[ ! -d "${DB_DIR}" ]]; then
  echo "H2 database directory not found: ${DB_DIR}" >&2
  exit 1
fi

mkdir -p "${OUT_DIR}"
echo "Stop the application before backing up H2 to get a consistent copy."
tar -czf "${ARCHIVE}" -C "${DB_DIR}" .
echo "Backup created: ${ARCHIVE}"
