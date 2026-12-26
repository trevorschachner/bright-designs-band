-- Perusal scores (#102, decision record #99): which scores each visitor
-- opened on which day, for the 15-a-day cap, the "hit score limit" email and
-- the list of opened scores on the Attio lead.
--
-- perusal_score_views has one row per day, email, browser and arrangement, so
-- opening a score again the same day adds nothing. `day` is the calendar day
-- in America/New_York (lib/scores/day.ts), worked out by the app. `browser_id`
-- is the random id in the visitor's signed score pass (lib/scores/pass.ts).
--
-- perusal_score_cap_hits has one row per person per day, written the first
-- time they are refused, so the team is emailed once. email_attempts and
-- email_failed let a failed email be tried again, a few times at most.
--
-- Server-only, like contact_rate_limits: RLS is on with no policies, so
-- PostgREST (anon and signed-in keys) sees nothing. The app reads and writes
-- over DATABASE_URL (lib/scores/daily-cap.ts).
--
-- Rollback: 2026-12-26_perusal_score_views.rollback.sql.

CREATE TABLE IF NOT EXISTS public.perusal_score_views (
  day date NOT NULL,
  email text NOT NULL,
  browser_id text NOT NULL,
  arrangement_id integer NOT NULL REFERENCES public.arrangements (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, email, browser_id, arrangement_id)
);

CREATE INDEX IF NOT EXISTS perusal_score_views_browser_idx ON public.perusal_score_views (day, browser_id);
CREATE INDEX IF NOT EXISTS perusal_score_views_email_idx ON public.perusal_score_views (email);

CREATE TABLE IF NOT EXISTS public.perusal_score_cap_hits (
  day date NOT NULL,
  email text NOT NULL,
  email_attempts smallint NOT NULL DEFAULT 1,
  email_failed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, email)
);

ALTER TABLE public.perusal_score_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perusal_score_cap_hits ENABLE ROW LEVEL SECURITY;
