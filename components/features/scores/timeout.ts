const TIMEOUT_MS = 15_000

/** Runs a request that is aborted, and so rejects, if it takes over 15 seconds. */
export async function withTimeout<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    return await request(controller.signal)
  } finally {
    clearTimeout(timer)
  }
}
