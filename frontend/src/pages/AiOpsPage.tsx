import { useState, type FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { GlassBoxTracePanel } from '../components/features/ai-ops/GlassBoxTracePanel'
import { createDemoPlan } from '../components/features/ai-ops/demoPlan'
import {
  isPlanApiData,
  isRecord,
  type AnalyticsDriver,
  type PlanApiData,
} from '../components/features/ai-ops/types'
import { EmptyState } from '../components/shared/EmptyState'
import { ErrorBanner } from '../components/shared/ErrorBanner'
import { PageHeader } from '../components/shared/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../hooks/useAuth'
import { useAgentTraceStream } from '../hooks/useAgentTraceStream'
import { apiRequest } from '../lib/apiClient'
import { buttonStyles } from '../lib/buttonStyles'
import { API_BASE_URL, isDemoMode } from '../lib/supabaseClient'

const EMPTY_TRACE_EVENTS: PlanApiData['trace_events'] = []

const QUICK_PROMPTS = [
  {
    title: 'Track profit changes',
    instruction:
      'Compare revenue and expenses across the last six months and identify the main drivers of the latest net profit change.',
  },
  {
    title: 'Review rising costs',
    instruction:
      'Find the largest month-over-month expense increases and draft budget recommendations for human review.',
  },
  {
    title: 'Summarize cash flow',
    instruction:
      'Summarize the latest cash flow trend and quantify the categories with the largest changes.',
  },
]

function formatIdr(value: string): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!match) return `Rp ${value}`

  const integer = BigInt(`${match[1]}${match[2]}`)
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(integer)
  const fractionalPart = (match[3] ?? '').replace(/0+$/, '')

  return fractionalPart ? `${formatted},${fractionalPart.padEnd(2, '0')}` : formatted
}

function formatPercentage(value: string | null): string {
  if (value === null) return 'Not available'
  return `${value.startsWith('-') ? '' : '+'}${value}%`
}

function titleCase(value: string): string {
  return value.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase())
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail?: string
}) {
  return (
    <div className="min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
      <p className="m-0 text-xs font-semibold text-[var(--text-secondary)]">{label}</p>
      <p className="m-0 mt-2 break-words font-[var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]">
        {value}
      </p>
      {detail && (
        <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">{detail}</p>
      )}
    </div>
  )
}

function AnalyticsSummary({ analytics }: { analytics: PlanApiData['analytics'] }) {
  const latestPeriod = analytics.latest_period

  if (!latestPeriod) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          No verified transaction history
        </h3>
        <p className="m-0 mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          The backend returned no period totals for this diagnostic run. Upload or verify transactions before comparing financial metrics.
        </p>
      </div>
    )
  }

  return (
    <section aria-labelledby="computed-figures-heading" className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3
            className="m-0 text-sm font-bold text-[var(--text-primary)]"
            id="computed-figures-heading"
          >
            Computed figures
          </h3>
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            Latest verified period: {latestPeriod.period_label}
          </p>
        </div>
        {latestPeriod.growth_rate_pct !== null && (
          <Badge tone={latestPeriod.growth_rate_pct.startsWith('-') ? 'warning' : 'info'}>
            Period change {formatPercentage(latestPeriod.growth_rate_pct)}
          </Badge>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MetricCard label="Revenue" value={formatIdr(latestPeriod.total_income)} />
        <MetricCard label="Expenses" value={formatIdr(latestPeriod.total_expense)} />
        <MetricCard label="Net profit" value={formatIdr(latestPeriod.net_profit)} />
        <MetricCard
          detail={`Profit margin for ${latestPeriod.period_label}`}
          label="Profit margin"
          value={
            latestPeriod.profit_margin_pct === null
              ? 'Not available'
              : `${latestPeriod.profit_margin_pct}%`
          }
        />
      </div>

      {analytics.top_drivers.length > 0 && (
        <div className="grid gap-2">
          <h4 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Leading category changes
          </h4>
          <ul className="m-0 grid gap-2 p-0">
            {analytics.top_drivers.slice(0, 3).map((driver) => (
              <DriverRow driver={driver} key={`${driver.transaction_type}-${driver.category}`} />
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function DriverRow({ driver }: { driver: AnalyticsDriver }) {
  const isNegativeImpact = driver.profit_impact.startsWith('-')

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3">
      <div className="min-w-0">
        <p className="m-0 break-words text-sm font-semibold text-[var(--text-primary)]">
          {driver.category}
        </p>
        <p className="m-0 mt-0.5 text-xs text-[var(--text-secondary)]">
          {titleCase(driver.transaction_type)}
          {driver.pct_change === null ? '' : `, ${formatPercentage(driver.pct_change)} period change`}
        </p>
      </div>
      <span className="grid justify-items-end gap-0.5">
        <span className="text-[11px] text-[var(--text-secondary)]">Profit impact</span>
        <span
          className={`font-[var(--font-mono)] text-sm font-semibold tabular-nums ${
            isNegativeImpact
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {formatIdr(driver.profit_impact)}
        </span>
      </span>
    </li>
  )
}

function PlanResults({
  plan,
  canOpenApprovals,
  isDemo,
}: {
  plan: PlanApiData
  canOpenApprovals: boolean
  isDemo: boolean
}) {
  return (
    <div aria-live="polite" className="grid gap-5 border-t border-[var(--border-subtle)] pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="m-0 text-lg font-bold text-[var(--text-primary)]">
          Diagnostic output
        </h2>
        {isDemo && <Badge tone="info">Demo data</Badge>}
        <Badge tone={plan.used_fallback ? 'warning' : 'info'}>
          {plan.used_fallback ? 'Fallback model' : plan.model_used}
        </Badge>
      </div>

      <AnalyticsSummary analytics={plan.analytics} />

      {plan.subtasks.length > 0 && (
        <section aria-labelledby="decomposition-heading" className="grid gap-2.5">
          <h3
            className="m-0 text-sm font-bold text-[var(--text-primary)]"
            id="decomposition-heading"
          >
            Task decomposition
          </h3>
          <ol className="m-0 grid gap-2 p-0">
            {plan.subtasks.map((subtask, index) => (
              <li
                className="flex min-w-0 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                key={`${index}-${subtask}`}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] font-[var(--font-mono)] text-xs font-semibold tabular-nums text-[var(--color-link)]">
                  {index + 1}
                </span>
                <span className="min-w-0 text-sm leading-relaxed text-[var(--text-primary)]">
                  {subtask}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="causal-summary-heading" className="grid gap-2">
        <h3
          className="m-0 text-sm font-bold text-[var(--text-primary)]"
          id="causal-summary-heading"
        >
          Economist causal narrative
        </h3>
        <p className="m-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          {plan.causal_summary || 'The backend returned no causal narrative for this run.'}
        </p>
      </section>

      <section aria-labelledby="recommendations-heading" className="grid gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            className="m-0 text-sm font-bold text-[var(--text-primary)]"
            id="recommendations-heading"
          >
            Business Advisor recommendations
          </h3>
          <span className="text-xs text-[var(--text-secondary)]">
            {plan.pending_actions.length} pending action
            {plan.pending_actions.length === 1 ? '' : 's'}
          </span>
        </div>
        {plan.recommendations.length === 0 ? (
          <p className="m-0 rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-sm text-[var(--text-secondary)]">
            No policy recommendations were staged for this run.
          </p>
        ) : (
          <div className="grid gap-3">
            {plan.recommendations.map((recommendation) => (
              <article
                className="grid gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900 dark:bg-amber-950/30"
                key={recommendation.pending_action_id}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="m-0 break-words text-sm font-bold text-[var(--text-primary)]">
                      {recommendation.title}
                    </h4>
                    <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
                      {titleCase(recommendation.action_type)}
                    </p>
                  </div>
                  <span className="grid shrink-0 justify-items-end gap-0.5">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Estimated impact
                    </span>
                    <span className="font-[var(--font-mono)] text-xs font-semibold tabular-nums text-amber-900 dark:text-amber-200">
                      {formatIdr(recommendation.estimated_impact_idr)}
                    </span>
                  </span>
                </div>
                <p className="m-0 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {recommendation.recommendation}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="warning">{titleCase(recommendation.status)}</Badge>
                  {canOpenApprovals ? (
                    <Link
                      className={buttonStyles('secondary')}
                      to="/approvals"
                    >
                      Review in Approval Inbox
                    </Link>
                  ) : (
                    <span className="text-xs text-[var(--text-secondary)]">
                      Approval review requires owner or operations manager access.
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function PlanSkeleton() {
  return (
    <div aria-label="Loading diagnostic output" className="grid gap-3 border-t border-[var(--border-subtle)] pt-5">
      <Skeleton className="min-h-8" label="Loading diagnostic heading" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton label="Loading revenue metric" />
        <Skeleton label="Loading expense metric" />
        <Skeleton label="Loading profit metric" />
        <Skeleton label="Loading margin metric" />
      </div>
      <Skeleton className="min-h-24" label="Loading diagnostic narrative" />
    </div>
  )
}

export function AiOpsPage() {
  const { getAccessToken, hasRole } = useAuth()
  const [instruction, setInstruction] = useState('')
  const [instructionError, setInstructionError] = useState<string | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [planResult, setPlanResult] = useState<PlanApiData | null>(null)
  const [streamToken, setStreamToken] = useState<string | null>(null)
  const canOpenApprovals = hasRole(['owner', 'ops_manager', 'finance_staff'])

  const { events, isStreaming, streamError, reconnect } = useAgentTraceStream(
    planResult?.run_id ?? null,
    streamToken,
    planResult?.trace_events ?? EMPTY_TRACE_EVENTS,
  )

  async function runPlan(rawInstruction: string): Promise<void> {
    const trimmedInstruction = rawInstruction.trim()
    if (trimmedInstruction.length < 3) {
      setInstructionError('Enter an instruction with at least 3 characters.')
      return
    }
    if (trimmedInstruction.length > 2000) {
      setInstructionError('Instructions must be 2,000 characters or fewer.')
      return
    }

    setInstruction(trimmedInstruction)
    setInstructionError(null)
    setIsRunning(true)
    setError(null)
    setPlanResult(null)

    try {
      if (isDemoMode) {
        setStreamToken(null)
        setPlanResult(createDemoPlan())
        return
      }

      const token = await getAccessToken()
      if (!token) {
        throw new Error('Your sign-in session has expired. Sign in again to run AI Ops.')
      }

      const response = await apiRequest<unknown>(`${API_BASE_URL}/agent/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        getAccessToken: () => token,
        body: JSON.stringify({ instruction: trimmedInstruction }),
      })

      if (
        !isRecord(response.data) ||
        response.data.success !== true ||
        !isPlanApiData(response.data.data)
      ) {
        throw new Error('The AI Ops API returned a response that does not match the plan contract.')
      }

      setStreamToken(token)
      setPlanResult(response.data.data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not run the diagnostic plan.',
      )
    } finally {
      setIsRunning(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    void runPlan(instruction)
  }

  return (
    <div className="page-content">
      <PageHeader
        actions={
          canOpenApprovals ? (
            <Link className={buttonStyles('secondary')} to="/approvals">
              Open Approval Inbox
            </Link>
          ) : undefined
        }
        description="Run governed cash flow diagnostics and inspect each agent step as it happens."
        eyebrow="Governance"
        title="AI operations"
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Card className="grid min-w-0 gap-5">
          <div>
            <h2 className="m-0 text-lg font-bold text-[var(--text-primary)]">
              Owner instruction
            </h2>
            <p className="m-0 mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
              Request an analysis. Computed values come from verified transaction data, and policy changes remain subject to human approval.
            </p>
          </div>

          <form className="grid gap-4" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <label
                className="text-sm font-semibold text-[var(--text-primary)]"
                htmlFor="ai-ops-instruction"
              >
                Diagnostic instruction
              </label>
              <textarea
                aria-describedby={instructionError ? 'ai-ops-instruction-error' : undefined}
                aria-invalid={instructionError ? true : undefined}
                className="min-h-28 w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-sm leading-relaxed text-[var(--text-primary)] outline-none focus-visible:border-[var(--color-link)] focus-visible:ring-2 focus-visible:ring-[var(--color-link)]"
                id="ai-ops-instruction"
                maxLength={2000}
                onChange={(event) => {
                  setInstruction(event.currentTarget.value)
                  setInstructionError(null)
                }}
                placeholder="For example, compare recent revenue and expenses and explain the latest net profit change."
                rows={4}
                value={instruction}
              />
              {instructionError && (
                <p
                  className="m-0 text-sm font-medium text-rose-700 dark:text-rose-300"
                  id="ai-ops-instruction-error"
                  role="alert"
                >
                  {instructionError}
                </p>
              )}
              <p className="m-0 text-xs text-[var(--text-secondary)]">
                {instruction.length}/2,000 characters
              </p>
            </div>

            <div className="grid gap-2">
              <h3 className="m-0 text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                Quick prompts
              </h3>
              <div className="grid gap-2 sm:grid-cols-3">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    aria-label={`Run prompt: ${prompt.instruction}`}
                    className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left text-xs font-semibold leading-relaxed text-[var(--text-primary)] transition-colors hover:border-[var(--color-link)] hover:bg-[var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isRunning}
                    key={prompt.title}
                    onClick={() => void runPlan(prompt.instruction)}
                    type="button"
                  >
                    {prompt.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                disabled={isRunning}
                type="submit"
                variant="primary"
              >
                {isRunning ? (
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle
                      aria-hidden="true"
                      className="animate-spin motion-reduce:animate-none"
                      size={16}
                    />
                    Running diagnostic
                  </span>
                ) : (
                  'Run diagnostic plan'
                )}
              </Button>
              {isDemoMode && <Badge tone="info">Demo mode</Badge>}
            </div>
          </form>

          {error && (
            <ErrorBanner
              message={error}
              onDismiss={() => setError(null)}
              title="Diagnostic run failed"
            />
          )}

          {isRunning ? (
            <PlanSkeleton />
          ) : planResult ? (
            <PlanResults
              canOpenApprovals={canOpenApprovals}
              isDemo={isDemoMode}
              plan={planResult}
            />
          ) : error ? null : (
            <EmptyState
              description="Start with a quick prompt or write an instruction. The Economist calculates verified metrics and the Business Advisor stages recommendations for review."
              title="No diagnostic run yet"
              action={
                <Link className={buttonStyles('secondary')} to="/transactions">
                  Review transactions
                </Link>
              }
            />
          )}
        </Card>

        <GlassBoxTracePanel
          error={streamError}
          events={events}
          hasRun={Boolean(planResult)}
          isLoading={false}
          isRunning={isRunning}
          isStreaming={isStreaming}
          onReconnect={reconnect}
        />
      </div>
    </div>
  )
}
