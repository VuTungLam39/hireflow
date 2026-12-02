// Vùng đọc cố định (WCAG 4.1.3): phải có sẵn trong DOM trước khi đổi nội dung thì trình đọc màn hình mới đọc
let region: HTMLElement | null = null

function ensureRegion() {
  if (typeof document === 'undefined') return null
  if (region?.isConnected) return region
  region = document.createElement('div')
  region.className = 'sr-only'
  region.dataset.announcer = ''
  region.setAttribute('aria-live', 'polite')
  region.setAttribute('aria-atomic', 'true')
  document.body.append(region)
  return region
}

ensureRegion()

export function announce(message: string) {
  const el = ensureRegion()
  if (!el) return
  // xoá rồi đặt lại để cùng một câu vẫn được đọc lần nữa
  el.textContent = ''
  setTimeout(() => {
    el.textContent = message
  }, 50)
}
