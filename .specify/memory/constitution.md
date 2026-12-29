<!--
Sync Impact Report
- Version change: uninitialized template -> 1.0.0
- Modified principles:
  - [PRINCIPLE_1_NAME] -> I. Zero-Hallucination Math & Deterministic Execution (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] -> II. Mandatory Human-in-the-Loop (HITL) & Zero Unauthorized Writes (NON-NEGOTIABLE)
  - [PRINCIPLE_3_NAME] -> III. Bounded Self-Healing Data Treatment & Episodic Memory
  - [PRINCIPLE_4_NAME] -> IV. Glass-Box Observability & Auditable Multi-Agent Orchestration
  - [PRINCIPLE_5_NAME] -> V. MVP Simplicity & Competition Sprint Discipline
- Added sections:
  - Architecture & Technology Stack
  - MVP Guardrails & Development Workflow
- Removed sections: None
- Follow-up TODOs: None
-->

# PERLICA Constitution

## Core Principles

### I. Zero-Hallucination Math & Deterministic Execution (NON-NEGOTIABLE)

- Primary LLM MUST be Google Gemini (`gemini-2.5-flash` via `google-genai`) with Groq (`llama-3.3-70b-versatile`) configured as a low-latency fallback using native tool calling.
- Agents MUST NEVER fabricate, estimate, or calculate financial figures, aggregations, profit margins, growth/downturn rates, causal metrics, or what-if outcomes in plain text.
- All financial aggregations, margins, causal checks, and what-if scenario simulations MUST execute via verified database tools (`get_cashflow_history`, `analyze_income_expense_trend`) or the isolated Python sandbox (`execute_analysis_code`) enforcing a strict 5-second timeout.
- **Rationale**: MSME bookkeeping and financial diagnostics require 100% arithmetic accuracy; plain-text LLM arithmetic introduces hallucinations that invalidate business decisions.

### II. Mandatory Human-in-the-Loop (HITL) & Zero Unauthorized Writes (NON-NEGOTIABLE)

- Zero unauthorized writes: AI agents MUST NEVER directly execute permanent inserts or updates to `ledger` or `cashflow_insights`.
- Every permanent insert or update to `ledger` or `cashflow_insights` (including journal postings and budget/category adjustments) MUST be queued in `pending_actions` via `create_pending_action` with status `WAITING_APPROVAL` and MUST ONLY be executed through `POST /api/v1/agent/approve/{action_id}` after explicit approval by a Business Owner or Operations Manager.
- Every approval and executed agent action MUST write an immutable record to `audit_logs` capturing the action reference and approver identity.
- **Rationale**: AI lacks full field context and human empathy for final business policy; mandatory approval gating and immutable audit trails preserve MSME governance and accountability.

### III. Bounded Self-Healing Data Treatment & Episodic Memory

- The Data Engineer Agent's autonomous self-healing cleaning loop (`run_cleaning_script`) MUST be capped at a maximum of 3 retries per run; if validation still fails after 3 attempts, the agent MUST stop and surface the structured validation error rather than retrying indefinitely.
- Ambiguous transactions lacking a definitive category MUST trigger a LangGraph HITL interrupt checkpoint to request user clarification instead of guessing silently.
- Confirmed categorization rules from user clarifications MUST be persisted to `episodic_memory` via `save_episodic_rule` so subsequent runs reuse those rules without repeating the same clarification prompt.
- **Rationale**: Capping retries prevents unbounded latency and memory exhaustion on the 512 MB backend tier, while episodic memory converts human feedback into durable automation.

### IV. Glass-Box Observability & Auditable Multi-Agent Orchestration

- Multi-agent orchestration MUST run on LangGraph with three clearly separated specialist roles: Data Engineer Agent (self-healing cleaning loop), Economist Agent (database tools and dynamic Python sandbox), and Business Advisor Agent (task decomposition and policy recommendations).
- Inter-agent reasoning steps, tool invocations, HITL interrupts, and approval transitions MUST stream to the frontend in real time via Server-Sent Events (SSE) to render the Glass-Box Reasoning Trace.
- Backend API payloads and structured agent outputs MUST be validated with Pydantic v2, and frontend API integration MUST use strict TypeScript types.
- **Rationale**: Real-time reasoning transparency builds user trust in AI recommendations, while strict schema typing prevents integration regressions between backend and frontend.

### V. MVP Simplicity & Competition Sprint Discipline

- All ingestion, analytics, and demonstration workflows MUST use synthetic (dummy) data only; live bank integrations, physical POS hardware integrations, and post-MVP enterprise features MUST NOT be introduced during the MVP sprint.
- Code MUST remain modular, statically typed, and resource-conscious so the frontend deploys cleanly on Vercel Hobby and the backend runs reliably within Render Free Tier's 512 MB RAM ceiling before January 6, 2027.
- Architectural additions MUST map directly to the 5 core MVP features defined in `docs/perlica.md`; unnecessary abstractions or heavy runtime dependencies are prohibited.
- **Rationale**: Staying focused on MVP scope and free-tier resource constraints guarantees a stable, verifiable live deployment for TECH LEAGUE 2026.

## Architecture & Technology Stack

`docs/perlica.md` is the canonical product and technical source of truth for PERLICA. All implementations MUST conform to the following stack boundaries:

- **Backend (`backend/`)**: Python 3.11+, FastAPI, Uvicorn, LangGraph (Data Engineer Agent, Economist Agent, Business Advisor Agent), Pydantic v2, Server-Sent Events (SSE) for Glass-Box Reasoning Trace, `google-genai` (`gemini-2.5-flash`), `groq` (`llama-3.3-70b-versatile`), `pandas`/`numpy`/`scipy`, `supabase-py`, and `python-dotenv`.
- **Core Agent & Governance Endpoints**: `/api/v1/agent/plan`, `/api/v1/agent/approve/{action_id}`, `/api/v1/agent/what-if`, plus SSE endpoints for real-time Glass-Box Trace streaming.
- **Frontend (`frontend/`)**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, and Recharts.
- **Database**: Supabase PostgreSQL 15+ using UUID primary keys across exactly 7 core tables:
  1. `users`
  2. `transactions`
  3. `ledger`
  4. `cashflow_insights`
  5. `pending_actions`
  6. `episodic_memory`
  7. `audit_logs`
- **Deployment Targets**: Vercel Hobby (frontend) and Render Free Tier with 512 MB RAM (backend).

## MVP Guardrails & Development Workflow

- **Data & Scope Boundaries**: Use synthetic/dummy datasets exclusively. Defer live bank/POS webhooks, SAK EMKM PDF/Excel exports, offline-first PWA support, and container-level E2B sandboxes to post-competition phases.
- **Memory & Execution Budgets**: Keep backend worker memory footprint well below 512 MB RAM; avoid loading unbounded datasets into memory, enforce the 5-second Python sandbox timeout, and enforce the 3-retry self-healing loop limit.
- **Verification & Quality Gates**:
  - Every `/speckit.plan` document MUST pass a Constitution Check confirming Zero-Hallucination Math, HITL Approval Gating, Audit Logging, Bounded Self-Healing, and 512 MB RAM deployability.
  - Core endpoints (`/api/v1/agent/plan`, `/api/v1/agent/approve/{action_id}`, `/api/v1/agent/what-if`) and the Groq fallback path MUST be tested via Swagger UI / automated tests (and Apache JMeter where applicable) prior to live demo deployment.
  - Live deployments on Vercel and Render MUST be smoke-tested and stable before the January 6, 2027 deadline.

## Governance

- **Supremacy**: This constitution supersedes ad-hoc coding or workflow practices across the PERLICA repository and is anchored to `docs/perlica.md`.
- **Amendments**: Any modification to core principles, HITL controls, AI math rules, or the 7-table database contract MUST be documented as a constitution amendment, reviewed by the project leads, and recorded with an updated semantic version and ISO `Last Amended` date.
- **Versioning Policy**: Semantic versioning (`MAJOR.MINOR.PATCH`) applies:
  - `MAJOR`: Backward-incompatible governance changes, principle removals, or redefinitions.
  - `MINOR`: New principles/sections added or materially expanded guidance.
  - `PATCH`: Clarifications, wording improvements, or non-semantic refinements.
- **Compliance Review**: All pull requests, specification plans, and pre-release checks MUST verify compliance with Principles I–V. Any temporary deviation MUST be explicitly justified in the feature plan's Complexity Tracking table.

**Version**: 1.0.0 | **Ratified**: 2026-12-29 | **Last Amended**: 2026-12-29
