-- Idempotent PostgreSQL Full-Text Search & pg_trgm Indexes for 100,000+ Products
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_product_name_trgm
  ON "Product" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_product_name_en_trgm
  ON "Product" USING GIN ("nameEn" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_product_fts
  ON "Product" USING GIN (
    to_tsvector('simple', coalesce("name", '') || ' ' || coalesce("nameEn", '') || ' ' || coalesce("shortDescription", ''))
  );
