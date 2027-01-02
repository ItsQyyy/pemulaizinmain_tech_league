import { useCallback, useEffect, useState } from 'react'
import {
  isLiveTraceEvent,
  type LiveTraceEvent,
} from '../components/features/ai-ops/types'
import { API_BASE_URL, isDemoMode } from '../lib/supabaseClient'

const EMPTY_TRACE_EVENTS: LiveTraceEvent[] = []
const STREAM_EVENT_TYPES: LiveTraceEvent['event_type'][] = [
  'step_started',
  'tool_called',
  'tool_result',
  'self_heal_retry',
  'pending_action_created',
  'fallback_triggered',
  'run_completed',
  'run_failed',
]

interface UseAgentTraceStreamResult {
  events: LiveTraceEvent[]
  isStreaming: boolean
  streamError: string | null
  reconnect: () => void
}

interface TraceRunState {
  runId: string | null
  events: LiveTraceEvent[]
  isStreaming: boolean
  error: string | null
}

function mergeTraceEvent(
  current: LiveTraceEvent[],
  next: LiveTraceEvent,
): LiveTraceEvent[] {
  if (current.some((event) => event.run_id === next.run_id && event.seq === next.seq)) {
    return current
  }

  return [...current, next].sort((left, right) => left.seq - right.seq)
}

function createInitialRunState(
  runId: string,
  initialEvents: LiveTraceEvent[],
  demo: boolean,
): TraceRunState {
  return {
    runId,
    events: demo ? [] : initialEvents,
    isStreaming: true,
    error: null,
  }
}

export function useAgentTraceStream(
  runId: string | null,
  accessToken: string | null,
  initialEvents: LiveTraceEvent[] = EMPTY_TRACE_EVENTS,
): UseAgentTraceStreamResult {
  const [runState, setRunState] = useState<TraceRunState>({
    runId: null,
    events: [],
    isStreaming: false,
    error: null,
  })
  const [reconnectAttempt, setReconnectAttempt] = useState(0)

  const reconnect = useCallback(() => {
    setReconnectAttempt((attempt) => attempt + 1)
  }, [])

  useEffect(() => {
    if (!runId) {
      return
    }

    const startingEvents = initialEvents.filter((event) => event.run_id === runId)
    const updateRunState = (
      update: (current: TraceRunState) => TraceRunState,
    ) => {
      setRunState((current) => {
        const base =
          current.runId === runId
            ? current
            : createInitialRunState(runId, startingEvents, isDemoMode)
        return update(base)
      })
    }

    if (isDemoMode) {
      let cancelled = false
      let timeoutId = 0
      let nextIndex = 0
      const replayEvents = startingEvents

      const replayNextEvent = () => {
        if (cancelled || nextIndex >= replayEvents.length) return

        const nextEvent = replayEvents[nextIndex]
        nextIndex += 1
        const isFinalEvent =
          nextEvent.event_type === 'run_completed' || nextEvent.event_type === 'run_failed'
        updateRunState((current) => ({
          ...current,
          events: mergeTraceEvent(current.events, nextEvent),
          isStreaming: !isFinalEvent && nextIndex < replayEvents.length,
        }))

        if (!isFinalEvent && nextIndex < replayEvents.length) {
          timeoutId = window.setTimeout(replayNextEvent, 360)
        }
      }

      if (replayEvents.length > 0) {
        timeoutId = window.setTimeout(replayNextEvent, 180)
      }

      return () => {
        cancelled = true
        window.clearTimeout(timeoutId)
      }
    }

    if (!accessToken) {
      return
    }

    const url = new URL(
      `${API_BASE_URL}/agent/runs/${encodeURIComponent(runId)}/stream`,
    )
    url.searchParams.set('token', accessToken)

    const source = new EventSource(url.toString())
    let closed = false

    const handleEvent: EventListener = (event) => {
      if (!(event instanceof MessageEvent)) {
        updateRunState((current) => ({
          ...current,
          error: 'The trace stream returned an unreadable event.',
        }))
        return
      }

      let parsed: unknown
      try {
        parsed = JSON.parse(event.data as string)
      } catch {
        updateRunState((current) => ({
          ...current,
          error: 'The trace stream returned invalid JSON.',
        }))
        return
      }

      if (!isLiveTraceEvent(parsed)) {
        updateRunState((current) => ({
          ...current,
          error: 'The trace stream returned an event with an unexpected shape.',
        }))
        return
      }
      if (parsed.run_id !== runId) return

      const isFinalEvent =
        parsed.event_type === 'run_completed' || parsed.event_type === 'run_failed'
      updateRunState((current) => ({
        ...current,
        events: mergeTraceEvent(current.events, parsed),
        isStreaming: !isFinalEvent,
      }))
      if (isFinalEvent) {
        closed = true
        source.close()
      }
    }

    source.onopen = () => {
      if (!closed) {
        updateRunState((current) => ({
          ...current,
          isStreaming: true,
          error: null,
        }))
      }
    }

    for (const eventType of STREAM_EVENT_TYPES) {
      source.addEventListener(eventType, handleEvent)
    }

    source.onerror = () => {
      if (closed) return

      const error =
        source.readyState === EventSource.CONNECTING
          ? 'The trace connection was interrupted. The browser is reconnecting automatically.'
          : 'The trace connection was closed by the server. Try reconnecting.'
      updateRunState((current) => ({ ...current, isStreaming: false, error }))
    }

    return () => {
      closed = true
      source.close()
    }
  }, [accessToken, initialEvents, reconnectAttempt, runId])

  const stateMatchesRun = runState.runId === runId
  const events =
    runId && stateMatchesRun
      ? runState.events
      : runId && !isDemoMode
        ? initialEvents.filter((event) => event.run_id === runId)
        : []
  const isStreaming =
    Boolean(runId) &&
    (stateMatchesRun
      ? runState.isStreaming
      : isDemoMode
        ? initialEvents.some((event) => event.run_id === runId)
        : Boolean(accessToken))
  const streamError = stateMatchesRun
    ? runState.error
    : runId && !isDemoMode && !accessToken
      ? 'Your session token is unavailable. Sign in again before reconnecting the trace.'
      : null

  return { events, isStreaming, streamError, reconnect }
}
