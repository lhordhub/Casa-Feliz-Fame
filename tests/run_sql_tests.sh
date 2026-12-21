#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
DATA="${PGDATA_DIR:-/var/tmp/cf_pg}"
PORT="${PGPORT_TEST:-5544}"
SOCK=/tmp
STUBS="${STUBS:-$ROOT/tests/sql/stubs.sql}"
cleanup() { su postgres -c "$PGBIN/pg_ctl -D $DATA stop -m immediate" >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
cleanup
mkdir -p "$DATA" && chown postgres "$DATA"
su postgres -c "$PGBIN/initdb -D $DATA -A trust >/dev/null"
su postgres -c "$PGBIN/pg_ctl -D $DATA -o '-p $PORT -k $SOCK -c listen_addresses=' -l $DATA/log -w start >/dev/null"
PSQL="psql -h $SOCK -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -d postgres -c "create database cf" >/dev/null
$PSQL -d cf -f "$STUBS" >/dev/null
for f in "$ROOT"/supabase/migrations/*.sql; do $PSQL -d cf -f "$f" >/dev/null; done
psql -h $SOCK -p $PORT -U postgres -d cf -q -f "$ROOT/tests/sql/assertions.sql" | tee "$DATA/out.txt"
! grep -q '^FAIL' "$DATA/out.txt"
