-- Rollback for 2026-12-23_show_requests.sql. Deletes every stored build:
-- export show_requests and show_request_items first if any are worth keeping.
DROP TABLE IF EXISTS public.show_request_items;
DROP TABLE IF EXISTS public.show_requests;
