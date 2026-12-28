'use server'

import { headers } from 'next/headers'
import { after } from 'next/server'
import { getClientIp } from '@/lib/rate-limit'
import { notifyShowRequest } from './notify'
import { storeShowRequest, type RequestMode, type RequestResult } from './requests'

/**
 * The show builder's two public Server Actions (#84). They are open to
 * anyone, which is why they live here and not in lib/actions/ (every action
 * there is staff-only, and a test holds that line): the gate is the rate
 * limit and Turnstile inside `storeShowRequest`, not a session.
 *
 * Each stores the build and answers at once with the director's private
 * token; the emails, the Attio sync and analytics run after the response.
 */

async function run(mode: RequestMode, input: unknown): Promise<RequestResult> {
  const result = await storeShowRequest(mode, input, { ip: getClientIp(await headers()) })
  if (result.ok) {
    const stored = result.data
    after(() => notifyShowRequest(stored))
  }
  return result
}

/** Sends the build to the team. Needs a name, an email and a school. */
export async function submitShowRequest(input: unknown): Promise<RequestResult> {
  return run('submit', input)
}

/** Saves the build without sending it, and emails the director the link to come back to. Needs an email. */
export async function saveDraft(input: unknown): Promise<RequestResult> {
  return run('draft', input)
}
