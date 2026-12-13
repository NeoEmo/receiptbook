#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="${1:-}"
if [[ -z "${ARCHIVE}" ]]; then
  ARCHIVE="$(ls -1t "${PWD}/backups"/receiptbook-h2-*.tar.gz 2>/dev/null | head -n 1 || true)"
fi
if [[ -z "${ARCHIVE}" || ! -f "${ARCHIVE}" ]]; then
  echo "Usage: $0 <backup.tar.gz>" >&2
  exit 1
fi

DB_DIR="${HOME}/.receiptbook/db"
echo "Stop the application before restoring H2."
mkdir -p "${DB_DIR}"
tar -xzf "${ARCHIVE}" -C "${DB_DIR}"
echo "Restored: ${DB_DIR}"
