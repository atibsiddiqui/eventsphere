#!/bin/sh
# Usage: DATABASE_URL=postgresql://user:password@localhost:5432/empty_database sh tests/run.sh
# Needs an EMPTY PostgreSQL database (never your real Supabase project).
set -e
: "${DATABASE_URL:?Set DATABASE_URL to an empty test database}"
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f tests/supabase-stub.sql -f supabase/setup.sql \
  -f supabase/upgrade.sql -f supabase/upgrade.sql -f tests/rules.sql
