-- Lifting Plan dan Lifting Report (mobile crane). Aman dijalankan berulang.
CREATE TABLE IF NOT EXISTS lifting_doc (
  id BIGSERIAL PRIMARY KEY,
  tipe TEXT NOT NULL,
  no_dok TEXT NOT NULL UNIQUE,
  tanggal DATE NOT NULL,
  plan_id BIGINT REFERENCES lifting_doc(id) ON DELETE SET NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lifting_doc_tipe_idx ON lifting_doc (tipe, tanggal DESC);
