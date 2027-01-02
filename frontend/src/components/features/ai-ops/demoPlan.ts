import type { AnalyticsPeriod, PlanApiData } from './types'

export function createDemoPlan(): PlanApiData {
  const runId = `demo-run-${Date.now()}`
  const timestamp = new Date().toISOString()
  const traceEvent = (
    seq: number,
    agent: PlanApiData['trace_events'][number]['agent'],
    eventType: PlanApiData['trace_events'][number]['event_type'],
    summary: string,
    metadata: Record<string, unknown> = {},
  ): PlanApiData['trace_events'][number] => ({
    run_id: runId,
    seq,
    timestamp,
    agent,
    event_type: eventType,
    summary,
    metadata,
  })
  const previousPeriod: AnalyticsPeriod = {
    period_label: '2025-11',
    total_income: '85000000.00',
    total_expense: '59610000.00',
    net_profit: '25390000.00',
    profit_margin_pct: '29.87',
    growth_rate_pct: null,
    trend_status: 'stable',
  }
  const latestPeriod: AnalyticsPeriod = {
    period_label: '2025-12',
    total_income: '84500000.00',
    total_expense: '61200000.00',
    net_profit: '23300000.00',
    profit_margin_pct: '27.57',
    growth_rate_pct: '-8.23',
    trend_status: 'downturn',
  }

  return {
    run_id: runId,
    subtasks: [
      'Retrieve verified transactions for the selected analysis period.',
      'Calculate income, expenses, net profit, and period-over-period growth.',
      'Identify transaction categories that explain the largest profit changes.',
      'Draft recommendations for review in the Approval Inbox.',
    ],
    analytics: {
      periods: [previousPeriod, latestPeriod],
      latest_period: latestPeriod,
      previous_period: previousPeriod,
      top_drivers: [
        {
          category: 'Delivery and transport',
          transaction_type: 'expense',
          previous_amount: '4200000.00',
          current_amount: '6300000.00',
          delta_amount: '2100000.00',
          profit_impact: '-2100000.00',
          pct_change: '50.00',
          contribution_pct: '-100.48',
        },
      ],
    },
    causal_summary:
      'Demo analysis: net profit declined by Rp 2,090,000 from the prior period. Higher delivery and transport expenses were the leading negative driver in this sample.',
    recommendations: [
      {
        pending_action_id: 'demo-policy-1',
        action_type: 'adjust_budget',
        title: 'Review delivery and transport spending',
        recommendation:
          'Review delivery routes and supplier terms before adjusting the monthly transport budget.',
        estimated_impact_idr: '630000.00',
        status: 'WAITING_APPROVAL',
      },
    ],
    pending_actions: [
      {
        id: 'demo-policy-1',
        action_type: 'adjust_budget',
        status: 'WAITING_APPROVAL',
      },
    ],
    model_used: 'Demo replay',
    used_fallback: false,
    trace_events: [
      traceEvent(
        1,
        'orchestrator',
        'step_started',
        'Starting a sample PERLICA diagnostic run.',
        { run_type: 'diagnostic_plan' },
      ),
      traceEvent(
        2,
        'business_advisor',
        'step_started',
        'Breaking the owner instruction into diagnostic tasks.',
      ),
      traceEvent(
        3,
        'business_advisor',
        'tool_result',
        'Prepared four ordered analysis tasks.',
        { subtasks: 4 },
      ),
      traceEvent(
        4,
        'economist',
        'tool_called',
        'Calculating verified income and expense trends.',
        { tool_name: 'analyze_income_expense_trend', record_count: 248 },
      ),
      traceEvent(
        5,
        'economist',
        'tool_result',
        'Completed the sample period comparison and category attribution.',
      ),
      traceEvent(
        6,
        'business_advisor',
        'step_started',
        'Drafting a recommendation for human review.',
      ),
      traceEvent(
        7,
        'business_advisor',
        'pending_action_created',
        'Staged a sample recommendation for the Approval Inbox.',
        { action_id: 'demo-policy-1', action_type: 'adjust_budget' },
      ),
      traceEvent(
        8,
        'orchestrator',
        'run_completed',
        'Sample diagnostic replay completed.',
        { pending_actions_count: 1 },
      ),
    ],
  }
}
