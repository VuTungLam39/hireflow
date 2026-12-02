import { StrictMode, useEffect } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers'
import {
  hydrateQueryCache,
  readPrerenderPayload,
  replayEarlyClicks,
  resolveLazyRoutes,
} from '@/prerender/hydrate'
import { createAppRouter, ROOT_ROUTE_ID, routes } from '@/routes/router'
import './index.css'

// P2-03: tab mở từ bản cũ gọi file JS đã bị thay sau deploy → tải lại một lần để lấy bản mới
const RELOAD_KEY = 'hf.chunk-reload-at'
window.addEventListener('vite:preloadError', (event) => {
  if (!navigator.onLine) return
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < 10_000) return
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

// Issue #199
function HydrationDone() {
  useEffect(() => replayEarlyClicks(), [])
  return null
}

async function bootstrap() {
  const container = document.getElementById('root')!
  const prerendered = readPrerenderPayload()

  if (!prerendered) {
    const router = createAppRouter()
    createRoot(container).render(
      <StrictMode>
        <AppProviders>
          <RouterProvider router={router} />
        </AppProviders>
      </StrictMode>,
    )
    return
  }

  // F-PUB-04
  hydrateQueryCache(prerendered)
  await resolveLazyRoutes(routes, window.location)
  const router = createAppRouter({ hydrationData: { loaderData: { [ROOT_ROUTE_ID]: null } } })
  hydrateRoot(
    container,
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
        <HydrationDone />
      </AppProviders>
    </StrictMode>,
  )
}

void bootstrap()
