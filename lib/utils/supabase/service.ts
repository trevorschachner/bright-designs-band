import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseConfig } from '@/lib/env'
import { getEnv } from '@/lib/env.server'

const REQUEST_TIMEOUT_MS = 6000

/**
 * A Supabase client with the service-role key: it bypasses every RLS and
 * Storage policy, so the caller must have decided access itself. Server-only.
 * For a signed-in user's own access, use ./server.ts.
 */
export function createServiceClient(): SupabaseClient {
  const { url } = getSupabaseConfig()
  const key = getEnv().SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required to read private files')
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // Never cached: these are private objects. Bounded, so a slow Storage fails before the function does.
      fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }),
    },
  })
}
