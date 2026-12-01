import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { formatSalary, salaryOf } from '@/features/jobs'
import { shiftIsoDay, todayIsoDay } from '@/lib/vn-day'
import { links, paths } from '@/routes/paths'
import { db } from '@/test/msw/data'
import { allHandlers } from '@/test/msw/handlers'
import PublicJobDetailPage from './PublicJobDetailPage'

const server = setupServer(...allHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }))
afterAll(() => server.close())

// F-PUB-02, F-PUB-03
describe('PublicJobDetailPage', () => {
  it('offers a pinned apply button that jumps to the form, and dates the post like the list', async () => {
    const job = db.jobs.find((j) => j.status === 'OPEN')!
    const router = createMemoryRouter(
      [{ path: paths.publicJobDetail, element: <PublicJobDetailPage /> }],
      { initialEntries: [links.publicJobDetail(job.id)] },
    )
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )

    await screen.findByRole('heading', { level: 1, name: job.title })
    const posted = document.querySelector('time')!
    expect(posted).toHaveAttribute('dateTime', job.publishedAt)
    expect(posted.textContent).toMatch(/hôm nay|hôm qua|trước$/)

    const cta = screen.getByRole('link', { name: 'Ứng tuyển vị trí này' })
    expect(cta).toHaveAttribute('href', '#ung-tuyen')
    fireEvent.click(cta)
    expect(document.activeElement).toBe(screen.getByLabelText('Họ tên'))
  })

  // M-01
  it.each([
    [true, 'auto'],
    [false, 'smooth'],
  ])('jumping to the form with reduced motion %s scrolls %s', async (reduce, behavior) => {
    const scroll = vi.fn()
    const original = { match: window.matchMedia, scroll: Element.prototype.scrollIntoView }
    window.matchMedia = ((query: string) => ({
      matches: reduce && query === '(prefers-reduced-motion: reduce)',
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    Element.prototype.scrollIntoView = scroll
    onTestFinished(() => {
      window.matchMedia = original.match
      Element.prototype.scrollIntoView = original.scroll
    })
    open(db.jobs.find((j) => j.status === 'OPEN')!.id)
    fireEvent.click(await screen.findByRole('link', { name: 'Ứng tuyển vị trí này' }))
    expect(scroll).toHaveBeenCalledWith({ behavior, block: 'start' })
  })

  const open = (id: string) => {
    const router = createMemoryRouter(
      [{ path: paths.publicJobDetail, element: <PublicJobDetailPage /> }],
      { initialEntries: [links.publicJobDetail(id)] },
    )
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
  }

  it('F-JOB-10, F-JOB-11: shows salary, level, mode and benefits; a hidden salary is not shown at all', async () => {
    const shown = db.jobs.find((j) => j.status === 'OPEN' && j.salaryVisibility === 'RANGE')!
    open(shown.id)
    await screen.findByRole('heading', { level: 1, name: shown.title })
    const facts = screen.getByText('Mức lương').closest('dl')!
    expect(facts).toHaveTextContent(formatSalary(salaryOf(shown))!)
    expect(facts).toHaveTextContent(`${shown.headcount} người`)
    expect(screen.getByRole('heading', { name: 'Quyền lợi' })).toBeInTheDocument()
    expect(screen.getByText('Lương tháng 13').tagName).toBe('LI')
    cleanup()

    const hidden = db.jobs.find((j) => j.status === 'OPEN' && j.salaryVisibility === 'HIDDEN')
    if (!hidden) return
    open(hidden.id)
    await screen.findByRole('heading', { level: 1, name: hidden.title })
    expect(screen.queryByText('Mức lương')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toContain('triệu')
  })

  it('BR-JOB-10: an expired job still opens, explains why and offers no application form', async () => {
    const job = db.jobs.find((j) => j.status === 'OPEN')!
    const saved = job.deadline
    job.deadline = shiftIsoDay(todayIsoDay(), -1)
    onTestFinished(() => {
      job.deadline = saved
    })
    open(job.id)
    expect(
      await screen.findByRole('heading', { name: 'Đã hết hạn nhận hồ sơ' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Họ tên')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ứng tuyển vị trí này' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Xem vị trí đang tuyển' })).toHaveAttribute(
      'href',
      paths.publicJobs,
    )
  })

  it('DL-17: a job closed before its deadline says it expired, not past the deadline', async () => {
    const job = db.jobs.find((j) => j.status === 'OPEN')!
    const saved = { status: job.status, deadline: job.deadline }
    Object.assign(job, { status: 'CLOSED', deadline: shiftIsoDay(todayIsoDay(), 5) })
    onTestFinished(() => {
      Object.assign(job, saved)
    })
    open(job.id)
    expect(await screen.findByText(/Việc làm này đã hết hạn\./)).toBeInTheDocument()
    expect(screen.queryByText(/qua hạn nộp/)).not.toBeInTheDocument()
    expect(screen.queryByText('Hạn nộp')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Họ tên')).not.toBeInTheDocument()
  })

  it('a closed or unknown job explains it and links to open positions instead of a retry', async () => {
    open('00000000-0000-4000-8000-000000000000')
    expect(await screen.findByText('Vị trí này đã đóng hoặc không còn')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Xem vị trí đang tuyển' })).toHaveAttribute(
      'href',
      paths.publicJobs,
    )
  })

  // UI-22
  it('hides the pinned bar once the form is in view, even when the job arrives after mount', async () => {
    let report: IntersectionObserverCallback = () => {}
    const original = window.IntersectionObserver
    window.IntersectionObserver = class {
      constructor(cb: IntersectionObserverCallback) {
        report = cb
      }
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver
    onTestFinished(() => {
      window.IntersectionObserver = original
    })
    open(db.jobs.find((j) => j.status === 'OPEN')!.id)
    const bar = (await screen.findByRole('link', { name: 'Ứng tuyển vị trí này' })).parentElement!
    act(() => report([{ isIntersecting: true } as IntersectionObserverEntry], {} as never))
    expect(bar).toHaveClass('translate-y-full')
  })

  it('an empty form asks for each field instead of calling it invalid', async () => {
    open(db.jobs.find((j) => j.status === 'OPEN')!.id)
    fireEvent.click(await screen.findByRole('button', { name: 'Nộp hồ sơ' }))
    expect(await screen.findByText('Nhập email')).toBeInTheDocument()
    expect(screen.getByText('Nhập số điện thoại')).toBeInTheDocument()
    expect(screen.queryByText('Email không hợp lệ')).not.toBeInTheDocument()
  })

  // UI-26
  it('ties the CV and consent errors to their controls', async () => {
    open(db.jobs.find((j) => j.status === 'OPEN')!.id)
    fireEvent.click(await screen.findByRole('button', { name: 'Nộp hồ sơ' }))
    await screen.findByText('Nhập email')

    const cv = document.getElementById('apply-cv')!
    const consent = screen.getByRole('checkbox')
    for (const control of [cv, consent]) {
      expect(control).toHaveAttribute('aria-invalid', 'true')
      expect(control).toHaveAccessibleDescription()
    }
    expect(screen.getByRole('button', { name: 'chọn từ máy' })).toHaveAttribute(
      'aria-describedby',
      'apply-cv-error',
    )
  })
})
