export type TraceAgent =
  | 'data_engineer'
  | 'economist'
  | 'business_advisor'
  | 'orchestrator'

export type TraceEventType =
  | 'step_started'
  | 'tool_called'
  | 'tool_result'
  | 'self_heal_retry'
  | 'pending_action_created'
  | 'fallback_triggered'
  | 'run_completed'
  | 'run_failed'

export interface LiveTraceEvent {
  run_id: string
  seq: number
  timestamp: string
  agent: TraceAgent
  event_type: TraceEventType
  summary: string
  metadata: Record<string, unknown>
}

export interface AnalyticsPeriod {
  period_label: string
  total_income: string
  total_expense: string
  net_profit: string
  profit_margin_pct: string | null
  growth_rate_pct: string | null
  trend_status: string
}

export interface AnalyticsDriver {
  category: string
  transaction_type: 'income' | 'expense'
  previous_amount: string
  current_amount: string
  delta_amount: string
  profit_impact: string
  pct_change: string | null
  contribution_pct: string | null
}

export interface PlanAnalytics {
  periods: AnalyticsPeriod[]
  latest_period: AnalyticsPeriod | null
  previous_period: AnalyticsPeriod | null
  top_drivers: AnalyticsDriver[]
}

export interface PlanRecommendation {
  pending_action_id: string
  action_type: string
  title: string
  recommendation: string
  estimated_impact_idr: string
  status: string
}

export interface PlanApiData {
  run_id: string
  subtasks: string[]
  analytics: PlanAnalytics
  causal_summary: string
  recommendations: PlanRecommendation[]
  pending_actions: Array<Record<string, unknown>>
  model_used: string
  used_fallback: boolean
  trace_events: LiveTraceEvent[]
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isAnalyticsPeriod(value: unknown): value is AnalyticsPeriod {
  if (!isRecord(value)) return false

  return (
    typeof value.period_label === 'string' &&
    typeof value.total_income === 'string' &&
    typeof value.total_expense === 'string' &&
    typeof value.net_profit === 'string' &&
    isStringOrNull(value.profit_margin_pct) &&
    isStringOrNull(value.growth_rate_pct) &&
    typeof value.trend_status === 'string'
  )
}

function isAnalyticsDriver(value: unknown): value is AnalyticsDriver {
  if (!isRecord(value)) return false

  return (
    typeof value.category === 'string' &&
    (value.transaction_type === 'income' || value.transaction_type === 'expense') &&
    typeof value.previous_amount === 'string' &&
    typeof value.current_amount === 'string' &&
    typeof value.delta_amount === 'string' &&
    typeof value.profit_impact === 'string' &&
    isStringOrNull(value.pct_change) &&
    isStringOrNull(value.contribution_pct)
  )
}

function isPlanAnalytics(value: unknown): value is PlanAnalytics {
  if (!isRecord(value)) return false

  return (
    Array.isArray(value.periods) &&
    value.periods.every(isAnalyticsPeriod) &&
    (value.latest_period === null || isAnalyticsPeriod(value.latest_period)) &&
    (value.previous_period === null || isAnalyticsPeriod(value.previous_period)) &&
    Array.isArray(value.top_drivers) &&
    value.top_drivers.every(isAnalyticsDriver)
  )
}

const TRACE_AGENTS: TraceAgent[] = [
  'data_engineer',
  'economist',
  'business_advisor',
  'orchestrator',
]

const TRACE_EVENT_TYPES: TraceEventType[] = [
  'step_started',
  'tool_called',
  'tool_result',
  'self_heal_retry',
  'pending_action_created',
  'fallback_triggered',
  'run_completed',
  'run_failed',
]

export function isLiveTraceEvent(value: unknown): value is LiveTraceEvent {
  if (!isRecord(value)) return false

  return (
    typeof value.run_id === 'string' &&
    typeof value.seq === 'number' &&
    Number.isFinite(value.seq) &&
    typeof value.timestamp === 'string' &&
    typeof value.agent === 'string' &&
    TRACE_AGENTS.includes(value.agent as TraceAgent) &&
    typeof value.event_type === 'string' &&
    TRACE_EVENT_TYPES.includes(value.event_type as TraceEventType) &&
    typeof value.summary === 'string' &&
    isRecord(value.metadata)
  )
}

function isPlanRecommendation(value: unknown): value is PlanRecommendation {
  if (!isRecord(value)) return false

  return (
    typeof value.pending_action_id === 'string' &&
    typeof value.action_type === 'string' &&
    typeof value.title === 'string' &&
    typeof value.recommendation === 'string' &&
    typeof value.estimated_impact_idr === 'string' &&
    typeof value.status === 'string'
  )
}

export function isPlanApiData(value: unknown): value is PlanApiData {
  if (!isRecord(value)) return false

  return (
    typeof value.run_id === 'string' &&
    Array.isArray(value.subtasks) &&
    value.subtasks.every((subtask) => typeof subtask === 'string') &&
    isPlanAnalytics(value.analytics) &&
    typeof value.causal_summary === 'string' &&
    Array.isArray(value.recommendations) &&
    value.recommendations.every(isPlanRecommendation) &&
    Array.isArray(value.pending_actions) &&
    value.pending_actions.every(isRecord) &&
    typeof value.model_used === 'string' &&
    typeof value.used_fallback === 'boolean' &&
    Array.isArray(value.trace_events) &&
    value.trace_events.every(isLiveTraceEvent)
  )
}
