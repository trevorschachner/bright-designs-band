-- Build a Show, phases 3 and 4 (#84, #85): the builds directors send from
-- /build and the movements in each one.
--
-- Server-only, like contact_rate_limits and pending_uploads: RLS is on with
-- no policies, so PostgREST (anon and signed-in keys) sees nothing. The app
-- reads and writes over DATABASE_URL (lib/build/requests.ts,
-- lib/services/show-requests.ts, lib/actions/show-requests.ts).
--
-- The director's private link carries a random token; only its sha-256 is
-- stored (token_hash), so a database leak does not hand out the links.
--
-- Rollback: 2026-12-23_show_requests.rollback.sql.

CREATE TABLE IF NOT EXISTS public.show_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft'
    CONSTRAINT show_requests_status_check
    CHECK (status IN ('draft', 'submitted', 'in_review', 'quoted', 'accepted', 'declined', 'archived')),
  director_name text NOT NULL DEFAULT '',
  director_email text NOT NULL,
  director_role text,
  school text,
  season text,
  band_size jsonb,
  level text,
  services text[] NOT NULL DEFAULT '{}'::text[],
  target_runtime text,
  deadline date,
  notes text,
  attribution jsonb,
  attio_person_id text,
  attio_deal_id text,
  attio_record_url text,
  attio_sync_error text,
  attio_synced_at timestamptz,
  email_error text,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS show_requests_status_idx ON public.show_requests (status, created_at);

CREATE TABLE IF NOT EXISTS public.show_request_items (
  id serial PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.show_requests (id) ON DELETE CASCADE,
  position smallint NOT NULL,
  kind text NOT NULL
    CONSTRAINT show_request_items_kind_check CHECK (kind IN ('arrangement', 'new_custom')),
  -- The catalog can lose a part after a build is sent; the snapshots keep the line readable.
  arrangement_id integer REFERENCES public.arrangements (id) ON DELETE SET NULL,
  from_show_id integer REFERENCES public.shows (id) ON DELETE SET NULL,
  title_snapshot text NOT NULL,
  show_title_snapshot text,
  duration_seconds_snapshot integer,
  scene_snapshot text,
  changes jsonb NOT NULL DEFAULT '[]'::jsonb,
  brief jsonb,
  line_status text NOT NULL DEFAULT 'pending'
    CONSTRAINT show_request_items_line_status_check
    CHECK (line_status IN ('pending', 'accepted', 'needs_quote', 'not_possible')),
  client_note text,
  internal_note text
);

CREATE INDEX IF NOT EXISTS show_request_items_request_idx ON public.show_request_items (request_id, position);

ALTER TABLE public.show_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_request_items ENABLE ROW LEVEL SECURITY;
