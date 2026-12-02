import type { KeyboardEvent } from 'react'

// Mũi tên di chuyển trong radiogroup và chọn theo (WAI-ARIA radio group)
export function radioGroupKeyDown(e: KeyboardEvent<HTMLElement>) {
  const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!delta) return
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')]
  const from = radios.indexOf(document.activeElement as HTMLElement)
  if (from < 0) return
  e.preventDefault()
  const next = radios[(from + delta + radios.length) % radios.length]
  next.focus()
  next.click()
}
