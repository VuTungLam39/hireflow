import { hydrate } from '@tanstack/react-query'
import { matchRoutes, type RouteObject } from 'react-router'
import { queryClient } from '@/lib/query-client'
import {
  EARLY_CLICKS_GLOBAL,
  HYDRATED_GLOBAL,
  PRERENDER_GLOBAL,
  type PrerenderPayload,
} from './shared'

declare global {
  interface Window {
    [PRERENDER_GLOBAL]?: PrerenderPayload
    [EARLY_CLICKS_GLOBAL]?: [Element, number][]
    [HYDRATED_GLOBAL]?: boolean
  }
}

export function readPrerenderPayload(): PrerenderPayload | undefined {
  return window[PRERENDER_GLOBAL]
}

export function hydrateQueryCache(payload: PrerenderPayload) {
  hydrate(queryClient, payload.queryState)
}

export async function resolveLazyRoutes(routes: RouteObject[], location: Location) {
  const matches = matchRoutes(routes, location) ?? []
  await Promise.all(
    matches.map(async ({ route }) => {
      if (typeof route.lazy !== 'function') return
      const loaded = await route.lazy()
      Object.assign(route, { ...loaded, lazy: undefined })
    }),
  )
}

// Issue #199: bấm lại, mỗi nút một lần, những cú bấm bị mất trước khi hydrate; bỏ cú bấm quá cũ
export function replayEarlyClicks(maxAgeMs = 15_000) {
  const queue = window[EARLY_CLICKS_GLOBAL] ?? []
  window[EARLY_CLICKS_GLOBAL] = []
  window[HYDRATED_GLOBAL] = true
  const replayed = new Set<Element>()
  for (const [element, at] of queue) {
    if (!element.isConnected || replayed.has(element) || Date.now() - at > maxAgeMs) continue
    replayed.add(element)
    ;(element as HTMLElement).click()
  }
}
