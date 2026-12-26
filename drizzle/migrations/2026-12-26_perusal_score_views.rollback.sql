-- Rollback for 2026-12-26_perusal_score_views.sql. Deletes the record of who
-- opened which score: export perusal_score_views first if it is worth keeping.
DROP TABLE IF EXISTS public.perusal_score_cap_hits;
DROP TABLE IF EXISTS public.perusal_score_views;
