#!/usr/bin/env bash
# Sauvegarde de la base Supabase (schémas public et auth), chiffrée si BACKUP_PASSPHRASE est défini.
#   SUPABASE_DB_URL="postgresql://…" BACKUP_PASSPHRASE="…" npm run backup
# Restauration : voir DEPLOIEMENT.md, section « Sauvegardes ».
# Nécessite pg_dump de même version majeure que le serveur (ou plus récente).
set -euo pipefail
: "${SUPABASE_DB_URL:?Définissez SUPABASE_DB_URL (chaîne de connexion PostgreSQL directe)}"
mkdir -p backups
stamp=$(date -u +%Y%m%d-%H%M)
file="backups/albayan-$stamp.dump"
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges --schema=public --schema=auth --file="$file"
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --symmetric --cipher-algo AES256 --output "$file.gpg" "$file"
  rm -f "$file"; file="$file.gpg"
fi
echo "Sauvegarde : $file ($(du -h "$file" | cut -f1))"
