import type { DehydratedState } from '@tanstack/react-query'

// F-PUB-04 · Kickoff 15.1 · ADR-008
export const PRERENDER_GLOBAL = '__HIREFLOW_PRERENDER__'

export const EARLY_CLICKS_GLOBAL = '__hfEarlyClicks'
export const HYDRATED_GLOBAL = '__hfHydrated'

// Issue #199: ghi lại cú bấm nút trước khi React hydrate; hydrate xong thì bấm lại (replayEarlyClicks).
// Form chưa có onSubmit nên Enter sẽ gửi GET kèm họ tên, email lên URL: chặn tới khi hydrate (Enter đã sinh cú bấm nút gửi để bấm lại)
// shortcut: chỉ nút, tab, menuitem, summary; link và checkbox đã chạy được khi chưa hydrate
export const EARLY_CLICKS_SCRIPT = `(function(){var q=window.${EARLY_CLICKS_GLOBAL}=[];document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button,[role=button],[role=tab],[role=menuitem],summary');if(t&&!t.disabled&&!window.${HYDRATED_GLOBAL}&&q.length<20)q.push([t,Date.now()])},true);document.addEventListener('submit',function(e){if(!window.${HYDRATED_GLOBAL})e.preventDefault()},true)})()`

export interface PrerenderPayload {
  queryState: DehydratedState
}

export const SITE_NAME = 'HireFlow Careers'

export const jobTitle = (title: string) => `${title} – ${SITE_NAME}`
