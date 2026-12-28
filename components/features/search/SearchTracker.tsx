'use client'

import { useEffect } from 'react'
import { trackClientEvent } from '@/lib/observability/track'

/** Records a server-rendered search once per query: what was asked and how much came back. */
export function SearchTracker({ query, results, fuzzy, surface }: { query: string; results: number; fuzzy: boolean; surface: 'page' | 'catalog' }) {
  useEffect(() => {
    if (!query) return
    trackClientEvent('search', { query, results, fuzzy, surface })
    if (results === 0) trackClientEvent('zero_results', { query, surface })
  }, [query, results, fuzzy, surface])
  return null
}
