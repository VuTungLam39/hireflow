import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Checkbox, Pagination, Skeleton, Spinner } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { Density } from '@/stores/ui.store'
import type { PaginationMeta, SortOrder } from '@/types/api'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { StaleNotice } from './StaleNotice'

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  sortKey?: string
  className?: string
  align?: 'left' | 'right'
  isAction?: boolean
  hideOnMobile?: boolean
  /** T1–T3: 1 không bao giờ ẩn · 2 dời xuống dòng phụ <720 · 3 ẩn <840 · 4 ẩn <1024 (bề rộng container) */
  priority?: 1 | 2 | 3 | 4
  /** cột định danh dính khi cuộn ngang trong container */
  sticky?: 'start'
}

interface SortState {
  sortBy: string
  order: SortOrder
  onChange: (sortBy: string, order: SortOrder) => void
}

export interface Selection {
  selected: ReadonlySet<string>
  onChange: (next: Set<string>) => void
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[] | undefined
  rowKey: (row: T) => string
  isPending: boolean
  isError: boolean
  error?: unknown
  onRetry?: () => void
  isFetching?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  sort?: SortState
  meta?: PaginationMeta
  onPageChange?: (page: number) => void
  density?: Density
  selection?: Selection
  bulkBar?: (count: number) => ReactNode
  onRowClick?: (row: T) => void
  onRowOpen?: (row: T) => void
  activeRowKey?: string
  rowLabel?: (row: T) => string
  rowActions?: (row: T) => ReactNode
  mobileRow?: (row: T) => ReactNode
  caption?: string
  /** P5-D08 opt-in: thẻ theo container <600, ô chọn 44 px (VF-05), Space = chọn dòng */
  layout?: 'container'
  /** mốc dữ liệu đang hiện – StaleNotice khi làm mới thất bại */
  dataUpdatedAt?: number
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  isPending,
  isError,
  error,
  onRetry,
  isFetching,
  emptyTitle = 'Chưa có dữ liệu',
  emptyDescription,
  emptyAction,
  sort,
  meta,
  onPageChange,
  density = 'comfortable',
  selection,
  bulkBar,
  onRowClick,
  onRowOpen,
  activeRowKey,
  rowLabel,
  rowActions,
  mobileRow,
  caption,
  layout,
  dataUpdatedAt,
}: DataTableProps<T>) {
  const container = layout === 'container'
  const slow = useSlow(!!isFetching)
  if (isPending) return <TableSkeleton columns={columns.length} density={density} />
  if (isError && !data) return <ErrorState error={error} onRetry={onRetry} />
  if (!data?.length)
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />

  const keys = data.map(rowKey)
  const selectedCount = selection ? keys.filter((k) => selection.selected.has(k)).length : 0
  const allSelected = selectedCount === keys.length
  const interactive = !!(onRowClick || onRowOpen)

  const toggleSort = (key: string) => {
    if (!sort) return
    const order: SortOrder = sort.sortBy === key && sort.order === 'DESC' ? 'ASC' : 'DESC'
    sort.onChange(key, order)
  }

  const toggleRow = (key: string) => {
    if (!selection) return
    const next = new Set(selection.selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    selection.onChange(next)
  }

  const toggleAll = () => {
    if (!selection) return
    const next = new Set(selection.selected)
    for (const k of keys) {
      if (allSelected) next.delete(k)
      else next.add(k)
    }
    selection.onChange(next)
  }

  const onRowKey = (e: KeyboardEvent<HTMLTableRowElement>, row: T) => {
    if (e.target !== e.currentTarget) return
    const step =
      e.key === 'j' || e.key === 'ArrowDown' ? 1 : e.key === 'k' || e.key === 'ArrowUp' ? -1 : 0
    if (step) {
      e.preventDefault()
      const sibling =
        step > 0 ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling
      ;(sibling as HTMLElement | null)?.focus()
      return
    }
    if (e.key === 'Enter') (onRowOpen ?? onRowClick)?.(row)
    if (e.key === ' ' && container && selection) {
      e.preventDefault()
      toggleRow(rowKey(row))
      return
    }
    if (e.key === ' ' && onRowClick) {
      e.preventDefault()
      onRowClick(row)
    }
  }

  const rowH = density === 'compact' ? 'h-9' : 'h-11'
  const dataCols = columns.filter((c) => !c.isAction)
  const actionCols = columns.filter((c) => c.isAction)
  const cardCols = dataCols.filter((c) => !c.hideOnMobile)
  const identityKey = (columns.find((c) => c.sticky) ?? dataCols[0])?.key
  const secondary = columns.filter((c) => c.priority === 2)
  const stale = isError && !!dataUpdatedAt && onRetry

  return (
    <div className="@container space-y-4">
      {stale && <StaleNotice updatedAt={dataUpdatedAt} onRetry={onRetry} />}
      <div
        aria-busy={isFetching || undefined}
        className={cn('relative transition-opacity', slow && 'opacity-70')}
      >
        {slow && (
          <Spinner className="text-brand absolute -top-6 right-0 size-3.5" label="Đang cập nhật" />
        )}

        <div
          className={cn(
            'border-line bg-surface -mx-4 hidden border-y',
            container
              ? '@min-[600px]:mx-0 @min-[600px]:block @min-[600px]:overflow-x-auto @min-[600px]:rounded-md @min-[600px]:border @min-[600px]:[--sticky-top:0px]'
              : 'md:mx-0 md:block md:rounded-md md:border md:max-lg:overflow-x-auto md:max-lg:[--sticky-top:0px]',
          )}
        >
          <table
            data-density={density}
            className="group/dt w-full border-separate border-spacing-0 text-left text-sm"
          >
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead>
              <tr>
                {selection && (
                  <th scope="col" className={cn(thClass, 'w-10 pr-0 first:rounded-tl-md')}>
                    <Checkbox
                      aria-label="Chọn tất cả dòng trên trang"
                      checked={allSelected}
                      indeterminate={selectedCount > 0 && !allSelected}
                      onChange={toggleAll}
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const active = sort?.sortBy === col.sortKey
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={
                        active ? (sort?.order === 'ASC' ? 'ascending' : 'descending') : undefined
                      }
                      className={cn(
                        thClass,
                        col.align === 'right' && 'text-right',
                        'first:rounded-tl-md last:rounded-tr-md',
                        priorityClass[col.priority ?? 1],
                        col.sticky && 'left-0 z-20',
                        col.className,
                      )}
                    >
                      {col.sortKey && sort ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.sortKey!)}
                          className={cn(
                            'group/sort hover:text-ink inline-flex items-center gap-1 transition-colors',
                            col.align === 'right' && 'flex-row-reverse',
                            active && 'text-ink',
                          )}
                        >
                          {col.header}
                          {active ? (
                            sort.order === 'ASC' ? (
                              <ArrowUp className="size-3.5" />
                            ) : (
                              <ArrowDown className="size-3.5" />
                            )
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-0 transition-opacity group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60" />
                          )}
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  )
                })}
                {rowActions && (
                  <th scope="col" className={cn(thClass, 'w-px')}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const key = rowKey(row)
                const active = key === activeRowKey
                const checked = selection?.selected.has(key) ?? false
                return (
                  <tr
                    key={key}
                    tabIndex={interactive ? 0 : undefined}
                    aria-label={interactive && rowLabel ? rowLabel(row) : undefined}
                    aria-selected={selection ? checked : undefined}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('a,button,input,label,select')) return
                      onRowClick?.(row)
                    }}
                    onDoubleClick={() => onRowOpen?.(row)}
                    onKeyDown={interactive ? (e) => onRowKey(e, row) : undefined}
                    className={cn(
                      'group/row transition-colors duration-100 focus-visible:-outline-offset-2',
                      interactive &&
                        'active:not-has-[:is(a,button,input,label,select):active]:bg-sunken cursor-pointer',
                      checked || active ? 'bg-brand-soft/50' : 'hover:bg-canvas',
                    )}
                  >
                    {selection && (
                      <td className={cn(tdClass, rowH, 'w-10 pr-0')}>
                        <Checkbox
                          aria-label={`Chọn ${rowLabel?.(row) ?? 'dòng'}`}
                          checked={checked}
                          onChange={() => toggleRow(key)}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          tdClass,
                          rowH,
                          col.align === 'right' && 'num text-right',
                          priorityClass[col.priority ?? 1],
                          col.sticky && stickyCellClass,
                          col.className,
                        )}
                      >
                        {col.cell(row)}
                        {col.key === identityKey && secondary.length > 0 && (
                          <div className="type-caption mt-0.5 hidden flex-wrap gap-x-3 @max-[719.98px]:flex">
                            {secondary.map((c) => (
                              <span key={c.key}>
                                {typeof c.header === 'string' && <>{c.header}: </>}
                                {c.cell(row)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    ))}
                    {rowActions && (
                      <td className={cn(tdClass, rowH, 'w-px pl-0 whitespace-nowrap')}>
                        <div className="flex justify-end gap-1">{rowActions(row)}</div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <ul
          className={cn(
            'border-line bg-surface divide-line-soft -mx-4 divide-y border-y',
            container ? '@min-[600px]:hidden' : 'md:hidden',
          )}
        >
          {data.map((row) => {
            const key = rowKey(row)
            const checked = selection?.selected.has(key) ?? false
            return (
              <li
                key={key}
                className={cn(
                  'flex gap-3 px-4 py-3',
                  container && selection && 'relative pr-14',
                  (checked || key === activeRowKey) && 'bg-brand-soft/50',
                )}
              >
                {selection && container && (
                  // VF-05: ô 44 px góc trên phải, không phủ lên tên
                  <label className="absolute top-0 right-0 flex size-11 cursor-pointer items-center justify-center">
                    <Checkbox
                      aria-label={`Chọn ${rowLabel?.(row) ?? 'dòng'}`}
                      checked={checked}
                      onChange={() => toggleRow(key)}
                    />
                  </label>
                )}
                {selection && !container && (
                  <span className="pt-0.5">
                    <Checkbox
                      aria-label={`Chọn ${rowLabel?.(row) ?? 'dòng'}`}
                      checked={checked}
                      onChange={() => toggleRow(key)}
                    />
                  </span>
                )}
                <div
                  className={cn(
                    'min-w-0 flex-1',
                    interactive &&
                      'active:not-has-[:is(a,button,input,label,select):active]:bg-sunken cursor-pointer rounded-sm',
                  )}
                  onClick={() => (onRowClick ?? onRowOpen)?.(row)}
                >
                  {mobileRow ? (
                    mobileRow(row)
                  ) : (
                    <div className="space-y-1.5">
                      {cardCols[0] && <div>{cardCols[0].cell(row)}</div>}
                      {cardCols.length > 1 && (
                        <dl className="space-y-1.5">
                          {cardCols.slice(1).map((col) => (
                            <div key={col.key} className="flex items-center justify-between gap-4">
                              <dt className="type-caption shrink-0">{col.header}</dt>
                              <dd className="min-w-0 text-right">{col.cell(row)}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  )}
                </div>
                {(actionCols.length > 0 || rowActions) && (
                  <div className="flex shrink-0 items-start gap-1">
                    {actionCols.map((col) => (
                      <span key={col.key}>{col.cell(row)}</span>
                    ))}
                    {rowActions?.(row)}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {meta && onPageChange && <Pagination meta={meta} onPageChange={onPageChange} />}

      {selection && bulkBar && selection.selected.size > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 md:pl-[var(--rail-w,0px)]">
          <div
            role="region"
            aria-label="Thao tác hàng loạt"
            className="on-dark bg-ink shadow-float animate-float-in pointer-events-auto flex max-w-full flex-wrap items-center gap-2 rounded-md px-3 py-2 text-white"
          >
            {bulkBar(selection.selected.size)}
          </div>
        </div>
      )}
    </div>
  )
}

// UI-21: lượt làm mới nhanh không làm bảng chớp mờ
function useSlow(busy: boolean) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => setSlow(true), 200)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [busy])
  return slow
}

const thClass =
  'border-line bg-sunken type-overline sticky top-[var(--sticky-top,3.5rem)] z-10 h-10 border-b px-4 whitespace-nowrap first:rounded-tl-md first:pl-5 last:rounded-tr-md'
const priorityClass = {
  1: '',
  2: '@max-[719.98px]:hidden',
  3: '@max-[839.98px]:hidden',
  4: '@max-[1023.98px]:hidden',
} as const
const stickyCellClass =
  'bg-surface group-hover/row:bg-canvas group-[:active:not(:has(:is(a,button,input,label,select):active))]/row:bg-sunken sticky left-0 z-[1]'
const tdClass =
  'border-line-soft border-b px-4 align-middle first:pl-5 [tr:last-child_&]:border-b-0'

function TableSkeleton({ columns, density }: { columns: number; density: Density }) {
  return (
    <div
      className="border-line bg-surface -mx-4 overflow-hidden border-y md:mx-0 md:rounded-md md:border"
      role="status"
      aria-busy
      aria-label="Đang tải"
    >
      <div className="border-line bg-sunken h-10 border-b" />
      {Array.from({ length: 8 }, (_, row) => (
        <div
          key={row}
          className={cn(
            'border-line-soft flex items-center gap-6 border-b px-5 last:border-b-0',
            density === 'compact' ? 'h-9' : 'h-11',
          )}
        >
          <div className="flex flex-[2] items-center gap-3">
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
          {Array.from({ length: Math.min(columns - 1, 4) }, (_, col) => (
            <Skeleton key={col} className="h-3.5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}
