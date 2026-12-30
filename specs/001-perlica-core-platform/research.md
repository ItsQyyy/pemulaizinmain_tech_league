# Technical Research & Architectural Decisions: PERLICA Core Platform

**Feature**: `001-perlica-core-platform` | **Date**: 2026-12-30  
**Sources**: `PRD_PERLICA.md`, `plan.md`, `backend/be-plan.md`, `docs/init.sql`, `.specify/memory/constitution.md` (v2.0.0)

This document resolves all technical unknowns, legacy schema defects, model deprecations, and architectural trade-offs before Phase 1 design and implementation.

---

## 1. Legacy Schema (`docs/init.sql`) Fixes for Supabase PostgreSQL 15+

**Decision:** Replace `docs/init.sql` (and `backend/supabase/migrations/init.sql`) with sequential pure-PostgreSQL 15+ migrations (`0001` through `0006`) incorporating all 6 structural fixes from `plan.md` / `backend/be-plan.md`.

**Rationale:** `docs/init.sql` uses MySQL syntax (backticks, inline `enum(...)`, inline `COMMENT`) that fails on Supabase PostgreSQL, enforces `UNIQUE` on `ledger.transaction_id` (breaking double-entry bookkeeping where one transaction requires Debit and Credit lines), requires `NOT NULL` on `transactions.amount` and `transaction_date` (blocking raw malformed row persistence), duplicates Supabase Auth via `social_account` storing provider tokens, omits Row Level Security (RLS), and allows duplicate `episodic_memory` keywords with different categories.

**Alternatives Considered:**
- Patching `init.sql` in-place with minimal regex replacements — rejected because structural keys (`ledger.journal_id`, `transactions.raw_data`, `auth.users` FK, RLS, and case-insensitive unique index on `episodic_memory`) require a clean PostgreSQL schema redesign.

---

## 2. Non-Interrupt Atomic Approval Flow vs. LangGraph Interrupt Checkpoints

**Decision:** End the LangGraph run immediately after staging a `pending_actions` row (`status = 'WAITING_APPROVAL'`). Execute approved payloads directly via atomic PostgreSQL PL/pgSQL functions (`public.approve_action` and `public.reject_action`) locked with `SELECT ... FOR UPDATE`, deriving `reviewer_id` strictly from verified JWT claims.

**Rationale:** Render Free Tier (512 MB RAM) sleeps idle containers and restarts workers unpredictably. Pausing LangGraph execution in memory or relying on fragile interrupt checkpoints risks losing approval state across restarts. Atomic DB execution also eliminates the race condition (double-approval), unbalanced journal risk, spoofed `approver_id`, and missing `audit_logs` columns identified in the initial proposal snippet.

**Alternatives Considered:**
- LangGraph `interrupt()` with Postgres checkpointer — rejected due to operational complexity, higher memory footprint on 512 MB RAM, and unnecessary coupling between graph state serialization and accounting finality.

---

## 3. Primary & Fallback LLM Selection (Post-Deprecation Alignment)

**Decision:** Configure Google Gemini via `google-genai` (`GEMINI_MODEL=gemini-3.5-flash-lite`, configurable to `gemini-2.5-flash`) as the primary provider, with Groq via `groq` (`GROQ_MODEL=openai/gpt-oss-120b`) as the automatic low-latency fallback on timeout (`LLM_TIMEOUT_SECONDS=20`), rate limit, or provider error. Pin LangGraph `1.x`.

**Rationale:** Per `backend/be-plan.md`, `gemini-2.5-flash` routes to `gemini-3.5-flash-lite`, and Groq retired `llama-3.3-70b-versatile` on free/developer tiers on August 16, 2026. LangGraph `0.2.x` in the original proposal is superseded by `1.x`. Making models env-configurable protects the live demo from sudden model deprecations.

**Alternatives Considered:**
- Keeping `litellm` from the legacy `BERSAMA` spike — rejected to keep dependencies minimal, predictable under 512 MB RAM, and aligned with native `google-genai` and `groq` SDK tool-calling semantics.

---

## 4. Deterministic Math & Restricted Python Runner for What-If Simulations

**Decision:** Run all standard financial reports, aggregations, margins, growth/downturn rates, and causal category attributions through fixed, unit-tested Python functions using `decimal.Decimal` (`ROUND_HALF_UP`, 2 decimal places) and `pandas`. Restrict dynamic LLM-generated Python strictly to custom *what-if* simulations and non-standard cleaning edge cases inside an isolated Python `subprocess` (`python -I`, empty `env={}`, JSON stdin/stdout, AST validation rejecting forbidden imports/builtins/dunder attribute access, memory cap, and hard 5-second timeout `SANDBOX_TIMEOUT_SECONDS=5`).

**Rationale:** Enforces Constitution Principle I (Zero-Hallucination Math) while avoiding `exec()` in the main FastAPI process and staying within Render's 512 MB RAM ceiling without requiring container-in-container runtimes (e.g., Docker/E2B). Note: As documented in `plan.md`, a subprocess runner significantly reduces risk but is not a full OS-level container sandbox.

**Alternatives Considered:**
- In-process `exec()` with `timeout` — rejected as unsafe (shared memory/secrets, cannot reliably kill CPU-bound loops in Python threads).
- External E2B / Firecracker microVM sandbox — deferred to post-MVP per competition scope and free-tier constraints.

---

## 5. Separated Monorepo Stack (`frontend/` Vite 8 SPA + `backend/` FastAPI + `asyncpg`)

**Decision:** Retain the existing Vite 8 + React 19 + TypeScript SPA in `frontend/` (deployed to Vercel Hobby) communicating exclusively with `backend/` FastAPI (deployed to Render Free Tier) over REST + SSE with `Authorization: Bearer <access_token>`. Use `asyncpg` with `db.user_tx(claims)` (enforcing PostgreSQL RLS) for user reads and `db.service_tx()` for authorized backend writes/RPCs; use `@supabase/supabase-js` in `frontend/` strictly for browser auth sessions (`supabase.auth`).

**Rationale:** `frontend/` is already initialized with Vite 8.4.5 + React 19.3.1 + TypeScript 6.0, and `backend/` already provides production-grade `asyncpg` RLS transaction helpers (`app/config/db.py`), JWKS/HS256 JWT verification (`app/features/auth/jwt.py`), RFC 7807 errors (`app/errors/`), and `structlog` (`app/log/`). Reusing this foundation avoids an unnecessary Next.js migration and enforces strict separation of concerns.

**Alternatives Considered:**
- Migrating `frontend/` to Next.js 15 App Router — rejected as redundant since all business logic, DB access, and AI orchestration live in FastAPI.
- Using `supabase-py` in `backend/` — rejected in favor of `asyncpg` with explicit `SET LOCAL request.jwt.claims` RLS transactions already implemented in `backend/app/config/db.py`.

---

## 6. Glass-Box Reasoning Trace via SSE & Secret Redaction

**Decision:** Implement a lightweight in-memory async pub/sub event broker per `run_id` paired with persistent storage in `public.agent_runs.trace_events` (`jsonb`), streamed via `GET /api/v1/agent/runs/{run_id}/stream` (`text/event-stream`). Completed runs replay stored events sequentially. Sanitize all event payloads to guarantee zero leakage of `GEMINI_API_KEY`, `GROQ_API_KEY`, `DATABASE_URL`, or raw system prompts.

**Rationale:** Supports live Glass-Box Trace rendering during active runs while surviving page reloads or Render worker restarts via database replay.

**Alternatives Considered:**
- WebSockets — rejected as unnecessary bidirectional overhead for unidirectional trace streaming.
- Redis pub/sub — rejected to avoid extra hosted infrastructure in the free-tier MVP.

---

## 7. Preservation of Indonesian Literal Sample Inputs for Tests & Demos

**Decision:** Keep all Indonesian MSME sample literals verbatim in seed data, CSV fixtures, mock datasets, and unit/integration tests — including currency formats (`"Rp 1.250rb"`, `"Rp 1.450.000,-"`, `"Rp 2.450.000"`, `"350rb"`, `"1,2 jt"`, `"IDR 1450000"`), dates (`"28/12/2026"`, `"28 Des 2026"`, `"30 Des 2026"`), descriptions (`"Transfer Pak Slamet"`, `"Biaya tak terduga rute timur"`, `"Setoran Toko Makmur Minggu 4"`), categories (`"Penjualan Grosir"`), accounts (`"1101 - Kas Operasional"`, `"4101 - Pendapatan Penjualan Grosir"`, `"5204 - Beban BBM & Transportasi Lapangan"`), and business identity (`"UD Berkah Jaya Distribusi"`).

**Rationale:** Ensures parsers, episodic memory matching, and competition demos are validated against authentic Indonesian MSME field data.
