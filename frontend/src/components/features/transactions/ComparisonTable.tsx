import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '../../shared/EmptyState'
import { Button } from '../../ui/Button'
import { Skeleton } from '../../ui/Skeleton'
import { formatIdrCurrency } from '../../../lib/formatters'
import { Badge, type BadgeTone } from '../../ui/Badge'
import type { ComparisonRow, HealingStatus } from './types'

type StatusFilter = 'All' | HealingStatus
type DisplayState = 'ideal' | 'loading' | 'empty' | 'error'

const FILTERS: StatusFilter[] = [
  'All',
  'Cleaned',
  'Ambiguous',
  'Duplicate',
  'Verified',
]

const statusStyles: Record<HealingStatus, { tone: BadgeTone; Icon: typeof CheckCircle2 }> = {
  Cleaned: { tone: 'positive', Icon: CheckCircle2 },
  Ambiguous: { tone: 'warning', Icon: AlertTriangle },
  Duplicate: { tone: 'neutral', Icon: Copy },
  Verified: { tone: 'info', Icon: ShieldCheck },
  Raw: { tone: 'neutral', Icon: Upload },
}

function HealingStatusBadge({ status }: { status: HealingStatus }) {
  const { tone, Icon } = statusStyles[status]
  return (
    <Badge tone={tone}>
      <Icon aria-hidden="true" size={14} />
      {status}
    </Badge>
  )
}

interface ComparisonTableProps {
  rows: ComparisonRow[]
  displayState: DisplayState
  isSample: boolean
  errorMessage: string | null
  onRetry: () => void
  canRetry: boolean
  emptyDescription: string
}

export function ComparisonTable({
  rows,
  displayState,
  isSample,
  errorMessage,
  onRetry,
  canRetry,
  emptyDescription,
}: ComparisonTableProps) {
  const [activeFilter, setActiveFilter] = useState<StatusFilter>('All')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const statusCounts: Record<StatusFilter, number> = {
      All: rows.length,
      Cleaned: 0,
      Ambiguous: 0,
      Duplicate: 0,
      Verified: 0,
      Raw: 0,
    }
    for (const row of rows) statusCounts[row.status] += 1
    return statusCounts
  }, [rows])

  const visibleRows = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return rows.filter((row) => {
      const matchesStatus = activeFilter === 'All' || row.status === activeFilter
      const searchableText = [
        row.description,
        row.cleaningNotes,
        row.category,
        row.rawAmount,
      ]
        .join(' ')
        .toLocaleLowerCase()
      return matchesStatus && (!normalizedQuery || searchableText.includes(normalizedQuery))
    })
  }, [activeFilter, query, rows])

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="grid gap-4 border-b border-[var(--border-subtle)] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
              Before and after comparison
            </h2>
            <p className="mb-0 mt-1 text-sm text-[var(--text-secondary)]">
              Compare source values with normalized transaction records.
            </p>
          </div>
          {isSample && (
            <Badge tone="neutral">Sample data preview</Badge>
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div
            aria-label="Filter transactions by healing status"
            className="flex flex-wrap gap-2"
            role="group"
          >
            {FILTERS.map((filter) => (
              <button
                aria-pressed={activeFilter === filter}
                className={`min-h-11 rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                  activeFilter === filter
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--bg-canvas)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--text-primary)]'
                }`}
                key={filter}
                onClick={() => setActiveFilter(filter)}
                type="button"
              >
                {filter} <span className="tabular-nums">({counts[filter]})</span>
              </button>
            ))}
          </div>

          <div className="relative min-w-0 lg:w-72 lg:shrink-0">
            <label className="sr-only" htmlFor="transaction-search">
              Search description, note, category, or raw amount
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 text-[var(--text-secondary)]"
              size={17}
            />
            <input
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:border-[var(--color-link)]"
              id="transaction-search"
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search transactions"
              type="search"
              value={query}
            />
          </div>
        </div>
      </div>

      {displayState === 'loading' ? (
        <div aria-label="Loading transaction comparison" className="grid gap-3 p-5" role="status">
          <p className="m-0 text-sm font-semibold text-[var(--color-link)]">
            Loading transaction records...
          </p>
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : displayState === 'error' ? (
        <div className="grid gap-4 p-5">
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-[#BE123C]" role="alert">
            <h3 className="m-0 text-sm font-bold">Transaction workflow could not be completed</h3>
            <p className="mb-0 mt-1 text-sm leading-relaxed">
              {errorMessage ?? 'Check your connection and try loading the records again.'}
            </p>
          </div>
          <div>
            {canRetry ? (
              <Button onClick={onRetry} variant="secondary">Retry self-healing</Button>
            ) : (
              <a
                className="inline-flex min-h-11 items-center font-semibold text-[var(--color-link)] underline underline-offset-4"
                href="#transaction-upload"
              >
                Return to file upload
              </a>
            )}
          </div>
        </div>
      ) : displayState === 'empty' || rows.length === 0 ? (
        <div className="p-5">
          <EmptyState
            action={
              <a
                className="inline-flex min-h-11 items-center font-semibold text-[var(--color-link)] underline underline-offset-4"
                href="#transaction-upload"
              >
                Go to file upload
              </a>
            }
            description={emptyDescription}
            title="No transaction rows to compare"
          />
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="grid justify-items-start gap-2 p-5">
          <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            No matching transactions
          </h3>
          <p className="m-0 text-sm text-[var(--text-secondary)]">
            Change the filter or search terms to find a row.
          </p>
          <Button
            className="mt-1"
            onClick={() => {
              setActiveFilter('All')
              setQuery('')
            }}
            variant="secondary"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="min-w-0">
          <p className="m-0 px-4 pt-3 text-xs text-[var(--text-secondary)] sm:px-5">
            Swipe or scroll horizontally to view all columns.
          </p>
          <div
            aria-label="Before and after transaction rows, horizontally scrollable"
            className="max-w-full overflow-x-auto"
            role="region"
            tabIndex={0}
          >
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <caption className="sr-only">Before and after transaction comparison</caption>
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--color-primary-soft)]">
                  {['Date', 'Description and cleaning notes', 'Category', 'Raw input', 'Normalized amount', 'Status'].map(
                    (heading) => (
                      <th
                        className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]"
                        key={heading}
                        scope="col"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleRows.map((row) => {
                  const signedAmount =
                    row.normalizedAmount === null
                      ? null
                      : row.transactionType === 'income'
                        ? row.normalizedAmount
                        : -row.normalizedAmount

                  return (
                    <tr className="align-top hover:bg-[var(--color-primary-soft)]" key={row.id}>
                      <td className="whitespace-nowrap px-4 py-3 font-[var(--font-mono)] text-xs tabular-nums text-[var(--text-secondary)]">
                        {row.date || 'Date missing'}
                      </td>
                      <td className="max-w-[380px] px-4 py-3">
                        <p className="m-0 break-words font-semibold text-[var(--text-primary)]">
                          {row.description || 'Description missing'}
                        </p>
                        <p className="mb-0 mt-1 break-words text-xs leading-relaxed text-[var(--text-secondary)]">
                          {row.cleaningNotes || 'No cleaning note provided.'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--text-secondary)]">
                        {row.category || 'Uncategorized'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                        {row.rawAmount || 'Not provided'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-[var(--font-mono)] text-sm font-medium tabular-nums text-[var(--text-primary)]">
                        {signedAmount === null ? 'Needs review' : formatIdrCurrency(signedAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <HealingStatusBadge status={row.status} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
