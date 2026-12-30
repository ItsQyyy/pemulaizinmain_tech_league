# API, SSE & TypeScript Contracts: PERLICA Core Platform

**Feature**: `001-perlica-core-platform` | **Base URL**: `/api/v1`  
**Frontend Contract Mirror**: `frontend/src/types/contracts.ts` (strict TypeScript, zero `any`)

---

## 1. Standard Response Envelopes

### Success Envelope (`ApiResponse<T>`)
```json
{
  "success": true,
  "data": {},
  "meta": {
    "request_id": "req-uuid"
  }
}
```

### Error Envelope (RFC 7807 `application/problem+json`)
```json
{
  "type": "https://perlica.local/problems/conflict",
  "title": "Conflict",
  "status": 409,
  "detail": "Action already processed",
  "request_id": "req-uuid"
}
```

### HTTP Error Mapping
| Condition | Status | Meaning |
| :--- | :---: | :--- |
| Missing / expired / invalid JWT | `401` | Unauthorized |
| Role not in `require_roles(...)` | `403` | Forbidden (lists required roles) |
| Missing resource (`action_id`, `batch_id`, `run_id`) | `404` | Not Found |
| Double approval (`status != WAITING_APPROVAL`) | `409` | Conflict (`Action already processed`) |
| Oversized file (`> 5 MB`) or row limit (`> 2000`) | `413` / `422` | Payload Too Large / Validation Error |
| Unbalanced journal (`debit != credit`) or invalid input | `422` | Unprocessable Entity |
| Sandbox AST violation or 5s timeout | `422` / `408` | Unsafe code rejected / Sandbox timeout |

---

## 2. REST Endpoints & RBAC Matrix

All endpoints except `/health` require `Authorization: Bearer <supabase_access_token>`.

| Method & Path | Allowed Roles | Summary |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Public | App readiness & optional DB pool connectivity check. |
| `GET /api/v1/auth/me` | All 4 roles | Returns `UserProfile` (`user_id`, `email`, `full_name`, `roles`, `permissions`). |
| `POST /api/v1/transactions/upload` | All 4 roles | Uploads `.csv`/`.xlsx` (<= 5 MB, <= 2000 rows) or daily JSON entries; persists raw rows, runs Data Engineer self-healing (max 3 retries), stages `approve_ledger` / `clarify_transaction` actions, returns `UploadBatchSummary` + `run_id`. |
| `GET /api/v1/transactions` | All 4 roles (RLS-scoped) | Paginated transaction list filterable by `batch_id`, `validation_status`, `start_date`, `end_date`. `field_staff` sees own rows only. |
| `GET /api/v1/transactions/batches/{batch_id}` | All 4 roles (RLS-scoped) | Detailed self-healing metrics & row comparison for a batch. |
| `GET /api/v1/agent/actions` | `owner`, `ops_manager`, `finance_staff` | Lists `pending_actions` filterable by `status` and `action_type`, enriched with linked transaction data. |
| `POST /api/v1/agent/approve/{action_id}` | `owner`, `ops_manager` | Executes atomic `public.approve_action` using JWT `current_user.user_id` (ignores any client `approver_id`). Accepts optional `ClarifyResolutionIn` (`assigned_category`, `transaction_type`, `keyword`, `save_to_memory`, optional balanced `lines`). |
| `POST /api/v1/agent/reject/{action_id}` | `owner`, `ops_manager` | Executes atomic `public.reject_action` with optional `reason`. |
| `GET /api/v1/ledger` | `owner`, `ops_manager`, `finance_staff` | Returns double-entry journals grouped by `journal_id` (`total_debit`, `total_credit`, `is_balanced`) + account balance summary. |
| `GET /api/v1/episodic-memory` | `owner`, `ops_manager`, `finance_staff` | Lists learned case-insensitive keyword-to-category rules. |
| `GET /api/v1/audit-logs` | `owner`, `ops_manager`, `finance_staff` | Chronological immutable audit logs filterable by `actor_type` (`human` / `ai_agent`) and `event_name`. |
| `GET /api/v1/cashflow-insights` | `owner`, `ops_manager`, `finance_staff` | Returns 6-month (or 3-month) periodic cashflow metrics, `trend_status`, `top_drivers`, and `causal_summary`. |
| `POST /api/v1/agent/plan` | `owner`, `ops_manager`, `finance_staff` | Runs LangGraph Economist + Business Advisor orchestration; returns `run_id`, exact `Decimal` metrics, ranked `top_drivers`, causal narrative, created `pending_action_ids`, and `trace_events`. |
| `POST /api/v1/agent/what-if` | `owner`, `ops_manager`, `finance_staff` | Runs structured or natural-language what-if simulation inside the isolated 5s Python runner; returns `baseline` vs `projected` (`income`, `expense`, `net_profit`, `delta_profit`, `delta_pct`), monthly breakdown, and optional `pending_action_id`. |
| `GET /api/v1/agent/runs/{run_id}/stream` | `owner`, `ops_manager`, `finance_staff` | `text/event-stream` SSE endpoint streaming live Glass-Box reasoning trace events (or replaying persisted `agent_runs.trace_events` if completed). |

---

## 3. Server-Sent Events (SSE) Contract

**Endpoint:** `GET /api/v1/agent/runs/{run_id}/stream` (`Content-Type: text/event-stream`)

Each SSE `data:` frame is a JSON object matching `AgentTraceEvent`:
```json
{
  "run_id": "uuid",
  "seq": 1,
  "timestamp": "2026-12-30T10:15:02Z",
  "agent": "data_engineer | economist | business_advisor | orchestrator",
  "event_type": "step_started | tool_called | tool_result | self_heal_retry | pending_action_created | fallback_triggered | run_completed | run_failed",
  "summary": "Safe human-readable reasoning summary (zero secrets, zero raw system prompts)",
  "metadata": {
    "tool_name": "analyze_income_expense_trend",
    "retry": 1
  }
}
```

**Security Invariant:** The SSE serializer MUST redact/exclude any secret configured in `Settings` (`GEMINI_API_KEY`, `GROQ_API_KEY`, `DATABASE_URL`, `SUPABASE_JWT_SECRET`) and MUST NEVER emit raw system prompts.

---

## 4. Core TypeScript Interfaces (`frontend/src/types/contracts.ts`)

- **Auth & RBAC:** `UserRole`, `PermissionsSummary`, `UserProfile`
- **Ingestion & Cleaning:** `ValidationStatus`, `TransactionRow`, `UploadBatchSummary`
- **Bookkeeping:** `LedgerLine`, `JournalEntryGroup`, `AccountBalanceSummary`
- **Analytics & What-If:** `TrendStatus`, `CategoryDriver`, `CashflowInsight`, `AgentPlanRequest`, `AgentPlanResponse`, `WhatIfRequest`, `WhatIfSimulationResult`
- **Governance & Memory:** `ActionType`, `ActionStatus`, `PendingAction`, `ClarifyResolutionRequest`, `EpisodicRule`, `AuditLogEntry`
- **Observability & Envelopes:** `AgentTraceEvent`, `ApiResponse<T>`, `ProblemDetail`
