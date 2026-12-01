-- マスタークラスの聴講申込（2026-12-02）
-- 読み書きはサーバー（service_role）だけ。個人情報なので anon / authenticated には権限を与えない。

CREATE TABLE IF NOT EXISTS public.masterclass_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug text NOT NULL,
  name text NOT NULL,
  kana text,
  email text NOT NULL,
  member_number text,
  member_count integer NOT NULL DEFAULT 0 CHECK (member_count >= 0),
  general_count integer NOT NULL DEFAULT 0 CHECK (general_count >= 0),
  fee integer NOT NULL DEFAULT 0 CHECK (fee >= 0),
  note text,
  office_memo text,
  -- 通知メールから取り込んだ申込の Gmail メッセージID（二重取り込み防止）
  source_mail_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT masterclass_applications_people_check CHECK (member_count + general_count >= 1)
);

CREATE INDEX IF NOT EXISTS masterclass_applications_event_created_idx
  ON public.masterclass_applications (event_slug, created_at DESC);

COMMENT ON TABLE public.masterclass_applications IS 'マスタークラスの聴講申込（事務局の管理画面で一覧）';
COMMENT ON COLUMN public.masterclass_applications.fee IS '当日受付での集金予定額（円）';

ALTER TABLE public.masterclass_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.masterclass_applications FROM anon, authenticated;
GRANT ALL ON public.masterclass_applications TO service_role;
