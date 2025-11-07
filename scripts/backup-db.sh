#!/bin/bash
# Database backup script for Sachdeva ERP
# Usage: ./scripts/backup-db.sh

set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/db_backup_${TIMESTAMP}.sql"

# Create backup directory if it doesn't exist
mkdir -p "${BACKUP_DIR}"

# Extract database connection details from DATABASE_URL
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL environment variable not set"
  echo "Please set DATABASE_URL or source your .env file"
  exit 1
fi

# Parse DATABASE_URL (format: postgresql://user:pass@host:port/dbname)
DB_URL="${DATABASE_URL}"
DB_USER=$(echo $DB_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
DB_PASS=$(echo $DB_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
DB_HOST=$(echo $DB_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DB_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_NAME=$(echo $DB_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

echo "🔄 Starting database backup..."
echo "Database: ${DB_NAME}"
echo "Host: ${DB_HOST}:${DB_PORT}"
echo "Backup file: ${BACKUP_FILE}"

# Perform backup using pg_dump
PGPASSWORD="${DB_PASS}" pg_dump \
  -h "${DB_HOST}" \
  -p "${DB_PORT}" \
  -U "${DB_USER}" \
  -d "${DB_NAME}" \
  -F c \
  -f "${BACKUP_FILE}"

if [ $? -eq 0 ]; then
  echo "✅ Backup completed successfully!"
  echo "📁 Backup saved to: ${BACKUP_FILE}"
  
  # Show backup size
  BACKUP_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
  echo "📊 Backup size: ${BACKUP_SIZE}"
  
  # Keep only last 10 backups
  BACKUP_COUNT=$(ls -1 "${BACKUP_DIR}"/db_backup_*.sql 2>/dev/null | wc -l)
  if [ $BACKUP_COUNT -gt 10 ]; then
    echo "🧹 Cleaning old backups (keeping last 10)..."
    ls -1t "${BACKUP_DIR}"/db_backup_*.sql | tail -n +11 | xargs rm -f
  fi
else
  echo "❌ Backup failed!"
  exit 1
fi
