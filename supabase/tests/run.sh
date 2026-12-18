#!/usr/bin/env bash
# Runs each SQL test on a fresh database: Supabase stand-ins, schema.sql, seed.sql, then the test.
# Needs psql/createdb/dropdb and a Postgres superuser (PGHOST, PGPORT, PGUSER, PGPASSWORD from the environment).
set -euo pipefail
cd "$(dirname "$0")"
psql_db() { psql -X -q -v ON_ERROR_STOP=1 -d "$1" "${@:2}"; }

for t in ${@:-admin box photo account-delete}; do
  db="mk_test_${t//-/_}"
  dropdb --if-exists "$db" 2>/dev/null || true
  createdb "$db"
  psql_db "$db" -f supabase-stub.sql
  psql_db "$db" -f ../schema.sql
  psql_db "$db" -f ../seed.sql
  psql_db "$db" -f "$t.sql" > "/tmp/$db.out" || { cat "/tmp/$db.out"; echo "✘ $t"; exit 1; }
  echo "✔ $t"
done
