# PERLICA · Backend & Multi-Agent AI

**Performance, Ledger, Insight & Contract Agent**: an AI agent that helps MSMEs clean transaction data, keep books, understand why performance changed, and decide what to do next, with a human approving every permanent change.

Built by **pemulaizintampil** (Telkom University Purwokerto) for **Tech League 2026**, *Agentic Era: Human-AI Collaboration in the Digital Economy*, GDG on Campus IPB University.

> **Competition note.** This MVP uses **synthetic data only**. Submission deadline: **6 January 2027**.
>
> **Status.** This README describes the target MVP. See [`plan.md`](plan.md) for the schedule and [Status](#status) for progress.

## How it works

```
Upload / instruction
        │
        ▼
Data Engineer Agent ── clean, validate, retry (max 3)
        │        └──── unclear row ──► ask a human ──► episodic memory
        ▼
Economist Agent ────── growth/downturn, causes, what-if (computed in Python)
        │
        ▼
Business Advisor Agent ── recommendations with supporting figures
        │
        ▼
pending_actions (WAITING_APPROVAL)
        │  owner or ops_manager approves
        ▼
ledger / cashflow_insights + audit_logs
```

## Contents

| Part | Location | Notes |
| :--- | :--- | :--- |
| Database schema & RLS | `supabase/migrations/0001_init_perlica.sql` | PostgreSQL version of the team schema |
| Synthetic seed data | `scripts/seed_demo.py` | Six months of MSME income and expenses, including messy and ambiguous rows |
| API & domain features | `app/main.py`, `app/features/` | REST API and Server-Sent Events for the Glass-Box Reasoning Trace |
| Config & database | `app/config/` | `settings.py` and `db.py` |
| Auth & RBAC | `app/middleware/auth.py` | Supabase Auth; `owner`, `ops_manager`, `field_staff`, `finance_staff` |
| Orchestration | `app/agents/` | LangGraph graph with a conditional self-healing loop |
| Specialist agents | `app/agents/nodes/` | Data Engineer, Economist, Business Advisor |
| Agent tools | `app/tools/` | See [Agent tools](#agent-tools) |
| LLM engine | `app/llm/` | Gemini primary, Groq fallback, native tool calling |
| Approval & audit | `app/services/approval.py` | Calls the atomic `approve_action` database function |

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Backend | Python 3.11+, FastAPI, Uvicorn, Pydantic 2 |
| AI | LangGraph, `google-genai` (`gemini-3.5-flash-lite`), `groq` (`openai/gpt-oss-120b`) |
| Data | pandas, NumPy, SciPy, Supabase PostgreSQL |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS, Recharts |
| Hosting | Render (API), Vercel (web) |

## Getting started

Prerequisites: Python 3.11+, `pip` or [uv](https://docs.astral.sh/uv/), a Supabase project, and Gemini and Groq API keys.

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
```

Apply `supabase/migrations/0001_init_perlica.sql` with the Supabase CLI or SQL Editor, then:

```bash
python -m scripts.seed_demo
uvicorn app.main:app --reload --port 8000           # Swagger UI at /docs
```

### Environment variables

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_KEY` | Server-side key; never expose it to the frontend |
| `GEMINI_API_KEY` | Primary model |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `GROQ_API_KEY` | Fallback model |
| `GROQ_MODEL` | `openai/gpt-oss-120b` |

## API

All endpoints require a Supabase access token.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/transactions/upload` | Upload CSV/Excel rows |
| `POST` | `/api/v1/agent/plan` | Run an instruction through the agents |
| `GET` | `/api/v1/agent/runs/{run_id}/stream` | Reasoning trace (SSE) |
| `GET` | `/api/v1/agent/actions` | Approval inbox |
| `POST` | `/api/v1/agent/approve/{action_id}` | Approve and execute |
| `POST` | `/api/v1/agent/reject/{action_id}` | Reject |
| `POST` | `/api/v1/agent/what-if` | Simulate a scenario |
| `GET` | `/api/v1/audit-logs` | Audit trail |

Example instruction:

> Analyze the income and expense trend for the last 6 months, find why profit fell this month, and prepare efficiency options.

## Agent tools

| Tool | Purpose |
| :--- | :--- |
| `run_cleaning_script` | Normalize raw data with pandas |
| `execute_analysis_code` | Run analysis and what-if code (5-second timeout) |
| `get_cashflow_history` | Read income and expense history |
| `analyze_income_expense_trend` | Calculate growth or downturn |
| `save_episodic_rule` | Remember a confirmed categorization |
| `create_pending_action` | Queue a draft for approval |

## Data model

| Group | Tables |
| :--- | :--- |
| Identity & access | `users`, `roles`, `permissions`, `role_permissions`, `user_roles` |
| Finance | `transactions`, `ledger`, `cashflow_insights` |
| Agent & governance | `pending_actions`, `episodic_memory`, `audit_logs` |

## Safety principles

- **Human approval first.** Agents draft; only `owner` or `ops_manager` can execute.
- **Computed, not guessed.** Figures come from code, not from model-written text.
- **No invented data.** Unclear rows are marked `ambiguous` and sent to a human.
- **Traceable.** Tool calls, decisions and approvals are recorded.

## Testing

```bash
pytest
```

Priority cases: double approval, forbidden roles, unbalanced journals, ambiguous rows, blocked code in the runner, and model fallback.

## Status

- [ ] Schema and RLS
- [ ] Upload and self-healing
- [ ] Approval gate and audit trail
- [ ] Analysis agents
- [ ] What-if and reasoning trace
- [ ] Frontend integration
- [ ] Deployment

## Limitations

- Synthetic data only; no bank or POS integration.
- Single business per deployment.
- The code runner reduces risk but is not a fully isolated sandbox. Use container isolation before production.
- AI categorization and causal explanations can be wrong. Causes are drawn from changes in recorded data, not proven causality.
- Free-tier hosting can cause slow first requests.

## Roadmap

1. SAK EMKM, cash flow and profit and loss exports (PDF/Excel).
2. Offline-first PWA for field staff.
3. POS, payment gateway and e-commerce webhooks, with WhatsApp or email early warnings.

## Team

| Member | Role |
| :--- | :--- |
| Rifki Nauval Dzaki | Lead Backend & AI Engineer |
| Muhammad Fabian Syauqi Mazaya | Frontend Engineer |
| Royhan Muhammad Sabila | Database & Backend Support Engineer |
| Ade Farhan Gunawan | Database & Backend Support Engineer |