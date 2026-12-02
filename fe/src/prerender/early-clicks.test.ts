import { afterEach, describe, expect, it, vi } from 'vitest'
import { replayEarlyClicks } from './hydrate'
import { EARLY_CLICKS_GLOBAL, EARLY_CLICKS_SCRIPT, HYDRATED_GLOBAL } from './shared'

// Issue #199
describe('cú bấm trước khi hydrate', () => {
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
    delete window[EARLY_CLICKS_GLOBAL]
    delete window[HYDRATED_GLOBAL]
  })

  const setup = () => {
    document.body.innerHTML =
      '<div id="root"><button id="a"><span id="in">Bộ lọc</span></button><button id="b" disabled>Tắt</button><a id="l" href="#x">Link</a></div>'
    window.eval(EARLY_CLICKS_SCRIPT)
    const a = vi.fn()
    return a
  }

  it('bấm lại đúng một lần mỗi nút sau khi hydrate, kể cả bấm vào phần tử con', () => {
    const onClick = setup()
    document.getElementById('in')!.click()
    document.getElementById('in')!.click()
    document.getElementById('b')!.click()
    document.getElementById('l')!.click()
    expect(window[EARLY_CLICKS_GLOBAL]).toHaveLength(2)
    document.getElementById('a')!.addEventListener('click', onClick)
    expect(onClick).not.toHaveBeenCalled()
    replayEarlyClicks()
    expect(onClick).toHaveBeenCalledTimes(1)
    replayEarlyClicks()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('chặn gửi form kiểu GET trước khi hydrate, thả ra sau đó', () => {
    document.body.innerHTML = '<form id="f"><input name="email" /><button>Gửi</button></form>'
    window.eval(EARLY_CLICKS_SCRIPT)
    const submit = () => {
      const event = new Event('submit', { bubbles: true, cancelable: true })
      document.getElementById('f')!.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(submit()).toBe(true)
    replayEarlyClicks()
    expect(submit()).toBe(false)
  })

  it('bỏ cú bấm quá 15 giây và nút đã bị gỡ khỏi trang', () => {
    vi.useFakeTimers()
    const onClick = setup()
    document.getElementById('a')!.click()
    document.getElementById('a')!.addEventListener('click', onClick)
    vi.advanceTimersByTime(16_000)
    replayEarlyClicks()
    expect(onClick).not.toHaveBeenCalled()

    vi.useRealTimers()
    window.eval(EARLY_CLICKS_SCRIPT)
    document.getElementById('a')!.click()
    document.getElementById('a')!.remove()
    expect(() => replayEarlyClicks()).not.toThrow()
  })
})
