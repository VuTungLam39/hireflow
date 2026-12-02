import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmptyState } from './EmptyState'

describe('UI-27 EmptyState', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('đọc tiêu đề qua vùng status có sẵn từ trước, không gắn role vào khối mới', () => {
    const region = document.querySelector('[aria-live="polite"].sr-only')
    expect(region).toBeTruthy()
    const { container, rerender } = render(<EmptyState title="Không có hồ sơ khớp" />)
    expect(container.querySelector('[role="status"]')).toBeNull()
    act(() => void vi.advanceTimersByTime(60))
    expect(region).toHaveTextContent('Không có hồ sơ khớp')
    rerender(<EmptyState title="Không có tin khớp" />)
    act(() => void vi.advanceTimersByTime(60))
    expect(region).toHaveTextContent('Không có tin khớp')
    expect(document.querySelectorAll('[aria-live="polite"].sr-only')).toHaveLength(1)
  })
})
