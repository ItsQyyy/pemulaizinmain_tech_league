import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { BatchSummaryData } from './types'

interface BatchSummaryProps {
  summary: BatchSummaryData
  canReviewApprovals: boolean
  isSample: boolean
}

function SummaryItem({
  label,
  value,
  valueClass = 'text-[var(--text-primary)]',
}: {
  label: string
  value: string | number
  valueClass?: string
}) {
  return (
    <article className="flex min-h-[92px] min-w-0 flex-col justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <span className="text-xs font-semibold leading-snug text-[var(--text-secondary)]">
        {label}
      </span>
      <span className={`text-2xl font-bold tabular-nums ${valueClass}`}>{value}</span>
    </article>
  )
}

export function BatchSummary({
  summary,
  canReviewApprovals,
  isSample,
}: BatchSummaryProps) {
  return (
    <section
      aria-label="Batch healing summary"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(145px,1fr))]"
    >
      <SummaryItem label="Total rows" value={summary.totalRows} />
      <SummaryItem
        label="Cleaned"
        value={summary.cleaned}
        valueClass="text-[#047857]"
      />
      <SummaryItem
        label="Ambiguous"
        value={summary.ambiguous}
        valueClass="text-[#B45309]"
      />
      <SummaryItem label="Duplicates skipped" value={summary.duplicates} />
      <SummaryItem
        label="Self-heal retries"
        value={`${summary.retries}/3`}
        valueClass="text-[var(--color-link)]"
      />
      {summary.ambiguous > 0 && canReviewApprovals && !isSample && (
        <Link
          className="flex min-h-[92px] min-w-0 flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 no-underline hover:bg-amber-100"
          to="/approvals"
        >
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#92400E]">
            <AlertTriangle aria-hidden="true" size={15} />
            Action required
          </span>
          <span className="text-sm font-bold leading-snug text-[#0B0D10]">
            Review {summary.ambiguous} in approvals
          </span>
        </Link>
      )}
      {isSample && (
        <div className="col-span-full text-xs text-[var(--text-secondary)]">
          Counts shown are from the labeled sample preview, not uploaded transactions.
        </div>
      )}
    </section>
  )
}
