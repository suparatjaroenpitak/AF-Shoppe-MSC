-- MSC Computer Store — Initial PostgreSQL Extensions & Search Indexes
-- Run via `prisma migrate deploy` or `prisma db push` followed by this script.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Full Text Search & Fuzzy Trigram indexes are created after Prisma schema tables exist.
-- See scripts/setup-search-indexes.sql for idempotent post-migration index creation.
