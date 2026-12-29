#!/usr/bin/env bash
# Tests de sécurité de la base (RLS, fonctions) sur un PostgreSQL 15+ local ou de CI.
# Variables : PGHOST, PGPORT, PGUSER, PGPASSWORD (connexion à un serveur de test, jamais à la production).
# Chaque fichier supabase/tests/test_*.sql est exécuté dans une transaction annulée.
# Échec si une ligne contient « BAD » ou « ERROR ».
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${TEST_DB_NAME:-albayan_test}
PGOPTIONS="-c client_min_messages=warning" psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
# Mise en place silencieuse ; les tests, eux, affichent leurs NOTICE (« OK … » / « BAD … »)
run() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1" > /dev/null; }
run supabase/tests/00_supabase_stub.sql
for m in supabase/migrations/*.sql; do run "$m"; done
run supabase/seed.sql
run supabase/seed_sample_content.sql
run supabase/tests/01_fixtures.sql
status=0
for t in supabase/tests/test_*.sql; do
  out=$( { echo "begin;"; cat "$t"; echo "rollback;"; } | psql -q -d "$DB" 2>&1 || true )
  ok=$(grep -c "NOTICE:  OK" <<<"$out" || true)
  if grep -E "BAD|ERROR" <<<"$out"; then echo "✗ $t"; status=1; else echo "✓ $t ($ok contrôles)"; fi
done
exit $status
