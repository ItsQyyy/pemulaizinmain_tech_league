import { RotateCw } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Skeleton } from '../../ui/Skeleton'
import type { LiveTraceEvent } from './types'

interface GlassBoxTracePanelProps {
  events: LiveTraceEvent[]
  isLoading: boolean
  isRunning: boolean
  isStreaming: boolean
  hasRun: boolean
  error: string | null
  onReconnect: () => void
}

const agentStyles: Record<LiveTraceEvent['agent'], string> = {
  data_engineer:
    'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200',
  economist:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200',
  business_advisor:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  orchestrator:
    'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
}

function getEventStatus(event: LiveTraceEvent): string | null {
  switch (event.event_type) {
    case 'run_completed':
      return 'Completed'
    case 'run_failed':
      return 'Failed'
    case 'pending_action_created':
      return 'Waiting for approval'
    case 'self_heal_retry': {
      const retry = event.metadata.retry_count
      const maxRetries = event.metadata.max_retries
      if (typeof retry === 'number' && typeof maxRetries === 'number') {
        return `Retry ${retry}/${maxRetries}`
      }
      return 'Self-heal retry'
    }
    default:
      return null
  }
}

function getFallbackLabel(event: LiveTraceEvent): string {
  const model = event.metadata.model
  if (typeof model !== 'string' || !model.trim()) return 'Provider fallback'
  return model.toLowerCase().includes('groq') ? 'Groq fallback' : `${model} fallback`
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Time unavailable'

  return new Intl.DateTimeFormat('en', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

export function GlassBoxTracePanel({
  events,
  isLoading,
  isRunning,
  isStreaming,
  hasRun,
  error,
  onReconnect,
}: GlassBoxTracePanelProps) {
  const lastEvent = events[events.length - 1]
  const runFailed = lastEvent?.event_type === 'run_failed'
  const runCompleted = lastEvent?.event_type === 'run_completed'
  const connectionLabel = isRunning
    ? 'Preparing run'
    : isStreaming
      ? 'Live trace'
      : runFailed
        ? 'Run failed'
        : runCompleted
          ? 'Completed'
          : hasRun
            ? 'Trace paused'
            : 'Waiting'

  return (
    <section
      aria-busy={isLoading || isRunning || isStreaming}
      aria-labelledby="glass-box-heading"
      className="flex min-w-0 flex-col rounded-xl border border-[var(--border-subtle)] bg-zinc-50/80 p-5 dark:bg-slate-900/50 lg:sticky lg:top-20 lg:max-h-[calc(100dvh_-_6rem)] lg:overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-link)]">
            Glass-Box trace
          </p>
          <h2
            className="m-0 mt-1 text-lg font-bold text-[var(--text-primary)]"
            id="glass-box-heading"
          >
            Agent activity
          </h2>
        </div>
        <span
          aria-live="polite"
          className="inline-flex min-h-8 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]"
        >
          {(isRunning || isStreaming) && (
            <span aria-hidden="true" className="pixel-loader motion-reduce:animate-none" />
          )}
          {connectionLabel}
        </span>
      </div>

      {error && (
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
          role="alert"
        >
          <p className="m-0 min-w-0 flex-1">{error}</p>
          <Button
            className="min-h-11"
            onClick={onReconnect}
            type="button"
            variant="secondary"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCw aria-hidden="true" size={14} />
              Reconnect
            </span>
          </Button>
        </div>
      )}

      {isLoading || isRunning ? (
        <div aria-label="Loading agent trace" className="mt-5 grid gap-3">
          <Skeleton className="min-h-16" label="Loading first trace event" />
          <Skeleton className="min-h-16" label="Loading second trace event" />
          <Skeleton className="min-h-16" label="Loading third trace event" />
        </div>
      ) : events.length === 0 ? (
        <div className="mt-5 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <p className="m-0 text-sm font-semibold text-[var(--text-primary)]">
            {error ? 'Trace unavailable' : 'No trace events yet'}
          </p>
          <p className="m-0 mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {error
              ? 'The diagnostic result can still be reviewed while the trace connection is restored.'
              : 'Run a diagnostic to see agent steps, deterministic tools, and approval checkpoints.'}
          </p>
        </div>
      ) : (
        <ol
          aria-label="Chronological agent trace"
          className="m-0 mt-5 max-h-[38rem] list-none space-y-4 overflow-y-auto border-l border-[var(--border-subtle)] p-0 pl-4 lg:min-h-0 lg:max-h-none lg:flex-1"
        >
          {events.map((event) => {
            const toolName = event.metadata.tool_name
            const status = getEventStatus(event)
            const isFallback = event.event_type === 'fallback_triggered'
            const fallbackLabel = isFallback ? getFallbackLabel(event) : null
            const eventTone =
              event.event_type === 'run_failed'
                ? 'text-rose-700 dark:text-rose-300'
                : event.event_type === 'run_completed'
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-[var(--text-primary)]'

            return (
              <li
                className="relative min-w-0 pl-2"
                key={`${event.run_id}-${event.seq}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[1.55rem] top-1.5 size-2.5 rounded-full border-2 border-[var(--bg-surface)] bg-[var(--color-link)]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <time
                    className="font-[var(--font-mono)] text-[11px] tabular-nums text-[var(--text-muted)]"
                    dateTime={event.timestamp}
                  >
                    {formatTimestamp(event.timestamp)}
                  </time>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${agentStyles[event.agent]}`}
                  >
                    {event.agent.replaceAll('_', ' ')}
                  </span>
                  {status && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        event.event_type === 'run_failed'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                          : event.event_type === 'run_completed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                      }`}
                    >
                      {status}
                    </span>
                  )}
                  {fallbackLabel && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                      {fallbackLabel}
                    </span>
                  )}
                </div>

                <p className={`m-0 mt-2 text-sm leading-relaxed ${eventTone}`}>
                  {event.summary}
                </p>
                {typeof toolName === 'string' && (
                  <p className="m-0 mt-1.5 break-all font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                    Tool: {toolName}
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
