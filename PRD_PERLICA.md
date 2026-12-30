# Product Requirements Document (PRD) & AI Execution Instructions
**Project Name:** PERLICA — AI Agent for Data Treatment, Bookkeeping, Causal Analysis, and Evaluation for MSMEs (UMKM)  
**Team:** `pemulaizintampil` (Telkom University Purwokerto — TECH LEAGUE 2026)  
**Target Deadline:** January 6, 2027  
**Team Size:** 4 Engineers (Parallel Non-Blocking Monorepo Workflow: `backend/` + `frontend/`)

---

## 0. AI EXECUTION RULES (MANDATORY FOR AI CODERS)
- **YOUR ROLE:** Act as a Senior Full-Stack / AI Systems Engineer & Principal Financial UI/UX Architect.
- **WORKFLOW:** This document is divided into **6 Phases**, from *Cleanup & Foundation* to *What-If Sandbox, SSE Trace & Production Polish*, partitioned across **4 Roles** working in parallel without blocking each other.
- **STOPPING RULE (CRITICAL):** Execute ONLY the Phase (or Role within a Phase) requested by the user. If the user prompts `"Phase 1 - Role BE"`, you MUST execute **ONLY the Role BE scope for Phase 1**. Upon completion, you **MUST STOP** and wait for the next user instruction. You **MUST NOT** advance to the next phase or perform tasks belonging to another Role without explicit instruction.
- **RESPECT ROLE BOUNDARIES:** You MUST strictly adhere to **Strict Role Boundaries (Section 7.2)**. You MUST NOT modify folders or files belonging to another Role.
- **PERLICA NON-NEGOTIABLE PRINCIPLES:**
  1. **Zero-Hallucination Math:** LLMs **MUST NOT** calculate or fabricate financial numbers in free-form text. All aggregations, net profit, *growth/downturn* rates, and *what-if* simulations MUST be computed using tested Python functions (`Decimal` / `pandas`) or a *restricted Python runner* (5-second timeout).
  2. **Mandatory Human-in-the-Loop (HITL):** AI agents **MUST NOT** execute direct `INSERT`/`UPDATE` statements against the `ledger` or `cashflow_insights` tables. All permanent mutations MUST enter `pending_actions` (`WAITING_APPROVAL`) and MUST ONLY be executed via atomic database functions upon approval by an `owner` or `ops_manager`.
- **TESTING & SELF-AUDIT:** After completing any phase or task:
  - For **Backend/DB/QA-Backend** tasks: you MUST run `ruff check .` and `pytest` inside `backend/`.
  - For **Frontend/QA-UI** tasks: you MUST run `npm run lint` and `npm run build` (`tsc -b && vite build`) inside `frontend/`, and verify the **Pre-Flight Self-Audit Checklist (Section 5.8)**.

---

## 1. Project Overview & Vibe
- **Vision & Problem Background:**
  Growing MSMEs (UMKM) in Indonesia (distribution, wholesale trading, and field services with 10–50 employees) still rely heavily on manual recording by field staff (*field sales*, collectors, operations). Field validation identified 4 core pain points:
  1. **Recapitulation Burden & Messy Raw Data:** Daily field logs and CSV/Excel files frequently contain inconsistent currency formats (`"Rp 1.250rb"`, `"1250000"`, `"1,250,000.00"`), inconsistent dates, duplicate rows, and missing values (consuming an average of ~45 minutes/day).
  2. **Disconnection Between Field Transactions & Bookkeeping + Lack of Causal Analysis:** Field data does not flow directly into a general ledger (*double-entry ledger*). Generic AI chatbots fail on dirty data and output only final numbers without explaining cause-and-effect relationships (*causal reasoning*).
  3. **Difficulty Tracking Cashflow Growth & Downturn Trends:** MSME owners often discover cashflow problems only when liquidity runs low due to the lack of fast, accurate cross-period cashflow comparisons.
  4. **Boundaries of AI in Policy Decision-Making:** AI lacks full empathy and operational field context; therefore, every permanent journal posting and budget adjustment MUST remain under human control (*Human-in-the-Loop*).

- **5 Core PERLICA MVP Features:**
  1. **Autonomous Self-Healing Data Treatment & Transaction Extraction:** The *Data Engineer Agent* inspects CSV/Excel files or raw transaction inputs, generates/executes `pandas` normalization until validation passes (maximum **3 retry iterations**), flags duplicates, and holds unclear rows as `ambiguous` without fabricating numbers.
  2. **General Ledger Accounting, Causal Analysis & *What-If* Simulation:** The *Economist Agent* drafts balanced journal entries (*debit = credit*), computes net profit margins using hallucination-free `Decimal` arithmetic, attributes profit increase/decrease drivers per category, and executes *what-if* scenario simulations inside a *restricted Python runner* (5-second timeout).
  3. **Business Growth & Downturn Diagnostics (*Task Decomposition*):** The *Business Advisor Agent* decomposes high-level owner instructions into ordered sub-tasks (fetch 6-month history -> compute *growth/downturn* -> trace cost/revenue anomaly triggers -> draft efficiency recommendations).
  4. **Human-in-the-Loop (HITL) Approval Gate & *Episodic Memory*:** All journal drafts, ambiguous transaction clarifications, and policy recommendations are held in `pending_actions` (`WAITING_APPROVAL`). Category clarification outcomes are persisted to `episodic_memory` so identical keywords are automatically recognized in subsequent periods.
  5. **Glass-Box Reasoning Trace (SSE) & Immutable Audit Trail:** Streams inter-agent reasoning steps and *tool* calls in *real-time* via *Server-Sent Events (SSE)* and permanently records all human/agent authorization history in `audit_logs`.

- **Target Audience (4 RBAC User Roles):**
  1. **`owner` (Business Owner / Pemilik Usaha):** Issues diagnostic & *what-if* simulation instructions in the *AI Ops Command Center*, approves/rejects journal drafts & policy recommendations in the *Approval Inbox*, and accesses the *Ledger*, *Cashflow Insights*, *Episodic Memory*, and *Audit Trail*.
  2. **`ops_manager` (Operations Manager / Manajer Operasional):** Uploads transaction recaps, clarifies ambiguous transactions, approves/rejects items in the *Approval Inbox*, and monitors daily/monthly operational trends.
  3. **`finance_staff` (Finance Staff / Staf Keuangan):** Uploads transaction CSV/Excel files, views *self-healing* results, and reads the *Ledger* and *Cashflow Insights* (without *approve/reject* authority).
  4. **`field_staff` (Field Staff / Petugas Lapangan — Sales/Collectors):** Uploads daily field transactions and monitors the validation status of their own uploads (cannot access the company *Ledger* or *Approval Inbox*).

- **Design Vibe:** **Modern Monochromatic & High-Precision Financial Ops UI**
  Built on a sharp `zinc`-based monochromatic palette (*Light mode default* with full *Dark mode* support), pitch-black Primary CTAs (`bg-zinc-900`), `Inter` typography paired with `JetBrains Mono` (`tabular-nums` MUST be applied to all Rupiah amounts, Debit/Credit balances, *growth/downturn* percentages, journal codes, and *audit log* timestamps), *hairline borders* (`border-zinc-200/80`), and a high-information-density layout that is clean and accountable for MSME financial operations.

---

## 2. Tech Stack & Core Tools (Aligned with Proposal & Current Repo Foundation)

> [!IMPORTANT]
> **Architectural Alignment with Repo Foundation:**
> Unlike a full-stack monolith built on Server Actions, this repository uses a **Separated Monorepo (`frontend/` + `backend/`)** architecture as specified in the PERLICA Proposal:
> 1. **`backend/`** already provides a Python 3.12 (`uv`) foundation with FastAPI, `asyncpg` with RLS transactions (`app/config/db.py`), Supabase JWKS/HS256 JWT verification (`app/features/auth/jwt.py`), RFC 7807 error formatting (`app/errors/`), `structlog` (`app/log/`), and local Docker Postgres + Supabase shim (`supabase/local/00_supabase_shim.sql`). Legacy domain code (the `BERSAMA` *spike*) **MUST be removed in Phase 1** and replaced with PERLICA domain modules.
> 2. **`frontend/`** is **already initialized with Vite 8 + React 19 + TypeScript**. Because all business logic, AI orchestration, and database access reside in FastAPI (`backend/`), keeping **Vite + React 19 SPA** in `frontend/` (deployed to Vercel) is the most appropriate, lightweight choice aligned with the existing repo without migrating to Next.js.
> 3. **Model & Execution Updates (Aligned with `backend/be-plan.md`):** Uses `gemini-3.5-flash-lite` (or `gemini-2.5-flash` via env `GEMINI_MODEL`) as the primary LLM, Groq `openai/gpt-oss-120b` (via env `GROQ_MODEL`, replacing deprecated models) as the *low-latency fallback*, LangGraph `1.x`, and a **Non-Interrupt Approval mechanism backed by Atomic Database Functions** so approval state remains durable even when the Render Free Tier container (512 MB RAM) sleeps or restarts.

- **Frontend (`frontend/`):** React 19, Vite 8, TypeScript, React Router v7 (`react-router-dom`), Tailwind CSS v4, Shadcn UI / Radix UI, Lucide Icons (`lucide-react`), Recharts (cashflow, causal attribution, & *what-if* simulation charts), React Hook Form + Zod, `@supabase/supabase-js` (strictly for browser Supabase Auth sessions).
- **Backend & AI Orchestrator (`backend/`):** Python 3.12+ (`uv`), FastAPI 0.115+, Uvicorn, Pydantic v2, `pydantic-settings`, LangGraph 1.x, `google-genai` (Gemini API), `groq` (Groq API fallback), `asyncpg` (PostgreSQL driver with RLS enforcement), `pyjwt[crypto]`, `structlog`, `httpx`, `python-multipart`.
- **Data Treatment & Quantitative Engine (`backend/`):** `pandas`, `numpy`, `scipy`, `openpyxl`, Python standard `decimal.Decimal` + isolated `subprocess` (AST validation, import allowlist, memory cap, 5-second timeout).
- **Database, Auth & Governance:** Supabase (PostgreSQL 15+, Supabase Auth JWT, Row Level Security, Atomic PL/pgSQL RPC `approve_action` & `reject_action`).
- **Hosting & QA:** Vercel Hobby (`frontend/`), Render Free Tier 512 MB RAM (`backend/`), `pytest` + `pytest-asyncio` + `ruff`, Swagger UI (`/docs`), and Apache JMeter.

---

## 3. Global Architecture Standards
- **Strict Separation of Concerns:**
  - `frontend/` **MUST ONLY** call Supabase for login session authentication (`supabase.auth`) and MUST route all data and agent operations to the `backend/` FastAPI server with the `Authorization: Bearer <access_token>` header. `frontend/` **MUST NOT** query or mutate financial Supabase tables directly from the browser.
  - `backend/` MUST verify JWTs via `TokenVerifier` (`app/features/auth/jwt.py`), execute user read queries inside `db.user_tx(claims)` to enforce PostgreSQL RLS, and execute authorized mutations through `db.service_tx()` / atomic PostgreSQL functions.
- **TypeScript (`frontend/`):** `any` **MUST NOT** be used. All API request/response types and SSE event payloads MUST be strictly defined in `frontend/src/types/contracts.ts`. Custom `.css` files outside Tailwind's `src/index.css` MUST NOT be created.
- **Standard API Envelope & Error Format (`backend/`):**
  - Successful REST API responses MUST use a structured Pydantic envelope:
    ```json
    {
      "success": true,
      "data": { ... },
      "meta": { "request_id": "..." }
    }
    ```
  - Error responses MUST preserve the **RFC 7807 Problem Details (`application/problem+json`)** standard already provided in `backend/app/errors/exceptions.py` (`type`, `title`, `status`, `detail`, `request_id`).
- **Standard SSE Event Format (`GET /api/v1/agent/runs/{run_id}/stream`):**
  Every *Glass-Box Reasoning Trace* event MUST be emitted as JSON matching:
  ```json
  {
    "run_id": "uuid",
    "seq": 1,
    "timestamp": "2026-12-30T10:15:02Z",
    "agent": "data_engineer | economist | business_advisor | orchestrator",
    "event_type": "step_started | tool_called | tool_result | self_heal_retry | pending_action_created | fallback_triggered | run_completed | run_failed",
    "summary": "Ringkasan penalaran aman tanpa mengekspos API key atau raw system prompt",
    "metadata": { "tool_name": "analyze_income_expense_trend", "retry": 1 }
  }
  ```
- **Zero-Hallucination Financial Arithmetic:** All monetary values in Python MUST use `Decimal` (2 decimal places) and in PostgreSQL MUST use `numeric(15,2)`. `float` MUST NOT be used for general ledger balances.
- **UI States:** Every page and data panel in `frontend/` MUST implement all **4 Mandatory UI States** (*Ideal, Skeleton Loading, Empty State, Error State*).
- **RBAC Matrix (MUST Be Enforced in Both Backend Dependencies & RLS):**

| Action / Endpoint | `owner` | `ops_manager` | `finance_staff` | `field_staff` |
| :--- | :-: | :-: | :-: | :-: |
| Upload transactions & view own upload status | Yes | Yes | Yes | Yes |
| View all transactions, *Ledger*, & *Cashflow Insights* | Yes | Yes | Yes | **No** |
| Run `/agent/plan` analysis & `/agent/what-if` simulation | Yes | Yes | Yes | **No** |
| View *Approval Inbox*, *Episodic Memory*, & *Audit Logs* | Yes | Yes | Yes *(read-only)* | **No** |
| **Approve / Reject** `pending_actions` & save memory rules | **Yes** | **Yes** | **No** | **No** |

---

## 4. Environment Variables

### A. Backend (`backend/.env`)
```env
APP_ENV=development
LOG_FORMAT=console
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# PostgreSQL (Local Docker port 54329 or Supabase Connection String; set cache=0 when using Supavisor transaction pooler)
DATABASE_URL=postgresql://postgres:postgres@localhost:54329/perlica
DB_STATEMENT_CACHE_SIZE=0

# Supabase Auth & JWT Verification
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=[ISI_PUBLISHABLE_ANON_KEY]
SUPABASE_JWKS_URL=https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json
SUPABASE_JWT_SECRET=[ISI_UNTUK_DEV_LOKAL_MIN_32_KARAKTER]
SUPABASE_JWT_AUDIENCE=authenticated
SUPABASE_JWT_ISSUER=

# LLM Engine (Primary: Gemini, Fallback: Groq)
GEMINI_API_KEY=[ISI_NANTI]
GEMINI_MODEL=gemini-3.5-flash-lite
GROQ_API_KEY=[ISI_NANTI]
GROQ_MODEL=openai/gpt-oss-120b
LLM_TIMEOUT_SECONDS=20

# Guardrails & Sandbox Limits (Render 512 MB Safe)
MAX_UPLOAD_MB=5
MAX_UPLOAD_ROWS=2000
SELF_HEAL_MAX_RETRIES=3
SANDBOX_TIMEOUT_SECONDS=5
```

### B. Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=[ISI_PUBLISHABLE_ANON_KEY]
VITE_DEMO_MODE=true
```

---

## 5. THE "ANTI-AI SLOP" UI/UX MANIFESTO (CRITICAL)

> [!IMPORTANT]
> **System Instruction for AI Coders, Role `FE`, & Role `QA`:**
> This repository enforces `antislop` rules in `AGENTS.md`. When running UI prompts (`FE` or `QA`), always include `"Use antislop during for this session."` on the first line of the prompt so the mode activates immediately without interactive prompts. You **MUST** comply with every visual standard, financial typography rule, and hard ban below.

### 5.1. Color, Gradients & Atmospheric Restraint
- **MUST NOT (HARD BAN):**
  - MUST NOT use cliché AI accent colors such as `blue-600`, `indigo-600`, `purple-600`, or `violet-600` for primary buttons, primary charts, or card accents.
  - MUST NOT use dull `bg-gray-100` / `bg-gray-200` backgrounds.
  - **MUST NOT** use gradient text, multi-color gradient buttons, *glowing aurora blobs* in backgrounds, or *fake hacker neon terminal* styling on the *Glass-Box Reasoning Trace* panel.
  - MUST NOT scatter `backdrop-blur` across components; restrict it **only** to the *sticky topbar* and *modal overlays*.
- **MUST:**
  - Use a crisp, clean monochromatic `zinc` palette.
  - **Surface Hierarchy:** `bg-white` for primary cards/tables, `bg-zinc-50/80` for dashboard page canvases & secondary trace areas, `bg-zinc-100` for active/hover states.
  - **Primary CTA:** `bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs` (Dark mode: `bg-zinc-100 hover:bg-zinc-200 text-zinc-900`).
  - **Semantic Financial & Governance Colors (Functional Indicators Only):**
    - Verified / Executed / Balanced / Growth / Income: `bg-emerald-50 text-emerald-700 border-emerald-200/60`
    - Waiting Approval / Ambiguous / Self-Healing Retry: `bg-amber-50 text-amber-700 border-amber-200/60`
    - Rejected / Downturn / Validation Error / Expense Spike: `bg-red-50 text-red-700 border-red-200/60`

### 5.2. Layout, Spacing & Borders
- **MUST NOT:**
  - MUST NOT use heavy drop shadows (`shadow-lg`, `shadow-xl`, `shadow-2xl`) or `rounded-3xl` on standard components.
  - **MUST NOT create "Card inside Card"** (stacked *nested bordered boxes*) or colored left accent stripes (`border-l-4 border-indigo-500`).
  - MUST NOT use generic AI landing templates (*Centered Title + "AI Powered" Pill Badge + 3 Identical Cards*).
- **MUST:**
  - **Information Density:** Use `p-4` to `p-6` with `gap-4` or `gap-6` so business owners can inspect cashflow summaries, approval queues, and agent reasoning traces at a glance with minimal scrolling.
  - **Border & Shadow Formula:** `bg-white border border-zinc-200/80 shadow-xs rounded-xl`.
  - **Concentric Radius:** Outer containers/Modals `rounded-xl`, Inputs/Buttons/Selects `rounded-lg`, functional status Badges `rounded-md`.
  - **Compositional Variety:** Use *Sidebar + Workspace*, *Split Pane* (left: instructions & analysis output, right: *live Glass-Box SSE Trace*), precision bookkeeping tables, and divided row lists (`divide-y divide-zinc-200/60`) for *audit logs* and *episodic memory*.

### 5.3. Typography & Realistic Copywriting (Indonesian MSME Operational Context)
- **MUST NOT:**
  - **MUST NOT** use em dashes (`—`) in agent-authored UI copy (use colons `:`, commas `,`, parentheses `()`, or periods `.` per `antislop` Hard Gate R-02).
  - **MUST NOT** use placeholder copy (`"Lorem Ipsum"`, `"John Doe"`, `"Test Transaction"`, `"Click Here"`) or empty hype jargon (`"AI-Powered Revolutionary Accounting"`, `"100x Faster Profit"`, `"Seamless Next-Gen Bookkeeping"`).
- **MUST:**
  - **Typography Hierarchy:**
    - Page Title: `text-2xl font-semibold tracking-tight text-zinc-900`
    - Section Heading: `text-base sm:text-lg font-semibold tracking-tight text-zinc-900`
    - Item / Account Title: `text-sm font-medium text-zinc-900`
    - Body / Reasoning Copy: `text-sm leading-relaxed text-zinc-600`
    - Metadata / Timestamp: `text-xs font-normal text-zinc-500`
  - **Financial Numbers & Codes (`tabular-nums` & `font-mono`):** All Rupiah amounts (`Rp 18.450.000`), Debit/Credit figures, growth percentages (`+8,4%` / `-14,2%`), CSV row counts, journal reference codes (`JRN-202612-019`), and SSE/audit timestamps **MUST** use `tabular-nums` (plus `font-mono` for IDs, codes, and technical logs).
  - **Contextual Copywriting for Indonesian Distribution & Field MSMEs:**
    - Sample Transactions: `"Setoran Penagihan Rute Banyumas Utara (Toko Sumber Rejeki)"`, `"Pembelian Solar Armada Box B-9412-KQA"`, `"Transfer Masuk Bpk. H. Slamet (belum ada keterangan kategori)"`.
    - Sample Ledger Accounts: `"1101 - Kas Operasional"`, `"4101 - Pendapatan Penjualan Grosir"`, `"5204 - Beban BBM & Transportasi Lapangan"`.
    - Sample Users: `"H. Budi Santoso (Pemilik Usaha • UD Berkah Jaya Distribusi)"`, `"Rina Kartika (Manajer Operasional)"`, `"Dimas Pratama (Staf Lapangan)"`.
    - Specific CTAs: `"Unggah & Bersihkan CSV"`, `"Setujui & Posting ke Buku Besar"`, `"Simpan Aturan Kategori"`, `"Jalankan Simulasi Skenario"`.

### 5.4. Iconography & Charts (Icons & Recharts Visualizations)
- **MUST NOT:**
  - **MUST NOT** use emojis (🚀, ✨, ⚡, 💰, 📊, 🤖) anywhere in JSX/HTML, nor cliché AI icons (*Sparkles*, *Magic Wand*, *Robot*).
  - MUST NOT style Recharts charts with neon rainbow palettes or heavy gridlines.
- **MUST:**
  - Use literal, functional SVG icons from `lucide-react` (`FileSpreadsheet`, `CheckCircle2`, `AlertTriangle`, `Scale`, `History`, `SlidersHorizontal`) sized `size-4` (buttons/badges) or `size-5` (navigation).
  - For **Recharts**: use restrained bar/line colors (`#18181b` / `zinc-900` for Income or Baseline, `#71717a` / `zinc-500` for Expense or Simulation Projection, `#dc2626` strictly to highlight downturn anomalies), subtle horizontal gridlines (`stroke="#e4e4e7" strokeDasharray="3 3"`), no vertical gridlines, and clean tooltips framed with `border-zinc-200`.

### 5.5. Micro-Interactions, UI States & Accessibility
- **MUST NOT:** MUST NOT use `transition-all` or `hover:scale-105` on cards. MUST NOT strip focus outlines without an accessible replacement.
- **MUST:**
  - Use targeted transitions: `transition-[color,background-color,border-color,transform,opacity] duration-150 ease-out`.
  - Button press feedback: `active:scale-[0.98]` + `cursor-pointer` on all active controls and `disabled:opacity-50 disabled:cursor-not-allowed`.
  - Accessibility focus ring: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2`.
  - **4 Mandatory UI States:** *Ideal State*, *Skeleton Loader* (`animate-pulse bg-zinc-200/70`), structured *Empty State* with 1 relevant CTA, and *Error State* displaying both `detail` and `request_id` from backend RFC 7807 responses.

### 5.6. Component-Specific Standards (PERLICA Domain Components)
- **A. General Ledger (*Ledger*) & Transactions Table:**
  - Container: `overflow-x-auto border border-zinc-200/80 rounded-xl bg-white shadow-xs`.
  - Text/account columns left-aligned (`text-left`), validation status badges left/center-aligned, while **Amount, Debit, Credit, Net Profit, and Growth Percentage columns MUST be right-aligned (`text-right font-mono tabular-nums font-medium`)**. Journal total rows MUST display balance proof (`Total Debit == Total Kredit`).
- **B. *Approval Inbox* Card (HITL Gate):**
  - Transparently display: Action Type (`approve_ledger` / `clarify_transaction` / `policy_recommendation`), requesting agent, reasoning summary (*reasoning*), pre-execution journal/category impact *preview* table, plus **Setujui & Posting** (`bg-zinc-900 text-white`) and **Tolak** (`border border-zinc-300 bg-white text-zinc-700`) buttons. Specifically for `clarify_transaction`, provide a category *select/input* and a checkbox *"Ingat kata kunci ini ke Episodic Memory"*.
- **C. *Glass-Box Reasoning Trace* Panel (SSE):**
  - Chronological step list with step status indicators (*running spinner*, *completed check*, *retry warning*), agent name (`font-mono text-xs`), invoked *tool* name, and result summary. Render cleanly on `bg-zinc-50/80`, never as a fake black hacker terminal.

### 5.7. Code Cleanliness & Semantic Architecture
- Use semantic HTML5 elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<aside>`), `<button type="button">` for actions, `<button type="submit">` for forms, and explicit `<label htmlFor="...">` for every input.
- MUST NOT leave generic AI comments that restate the code, dead code, or *placebo* controls (e.g., filter/export buttons that only trigger a toast with no real action).

### 5.8. Pre-Flight Self-Audit Checklist (Mandatory Before PR)
- [ ] Zero `indigo-*`, `purple-*`, `violet-*`, `blue-600`, rainbow gradients, or *aurora glow* effects?
- [ ] Zero emojis or *Sparkles/Magic* icons in JSX/HTML, and zero em dashes (`—`) in UI copy?
- [ ] All Rupiah amounts, Debit/Credit values, percentages, account codes, and timestamps use `tabular-nums`?
- [ ] Zero dead controls (*placebo controls*) and every data page implements *Empty, Loading, Error, & Ideal States*?
- [ ] All interactive controls are keyboard-accessible (`Tab`, `Enter`, `Escape`) with `focus-visible:ring-2` and comfortable tap/click targets?
- [ ] Zero `transition-all` usage, and `npm run build` / `pytest` + `ruff check` pass 100% with zero errors?

---

## 6. GIT WORKFLOW & BRANCHING SOP (CONFLICT-FREE — MANDATORY FOR TEAM)

> [!CAUTION]
> **HARD REPOSITORY RULES:**
> 1. Team members **MUST NOT** commit or push directly to `main`.
> 2. **REVIEW & MERGE BY REPO OWNER ONLY:** Reviewing PRs, verifying conflicts, and clicking **Merge Pull Request** into `main` MUST be performed exclusively by the **Repo Owner / Lead**.

### 6.1. Branch Naming Standard
Required format: `<type>/<role>-<short-feature-name>`
- **Backend & AI (`be`):** `feat/be-clean-foundation`, `feat/be-data-engineer-agent`, `feat/be-whatif-sse`
- **Frontend (`fe`):** `feat/fe-app-shell-auth`, `feat/fe-upload-healing-ui`, `feat/fe-approval-ledger-ui`
- **Database & Governance (`db`):** `feat/db-perlica-schema-rls`, `feat/db-atomic-approval-rpc`
- **Data Seed, Integration & QA (`qa`):** `feat/qa-contracts-mocks`, `feat/qa-seed-6months`, `feat/qa-wire-e2e`

### 6.2. Daily Git Command Sequence
```bash
# 1. Always branch from the latest main
git checkout main
git fetch origin
git pull origin main
git checkout -b feat/<role>-<nama-fitur>

# 2. Commit progress using Conventional Commits
git status
git add <path-folder-role-kamu>
git commit -m "feat(be): tambah endpoint upload csv dan validasi ukuran"

# 3. MUST sync with main before pushing to prevent conflicts
git fetch origin
git pull origin main

# 4. Push to your own branch & open a Pull Request to main
git push -u origin feat/<role>-<nama-fitur>
```

---

## 7. TEAM STRUCTURE, STRICT ROLE BOUNDARIES & PARALLEL WORKFLOW (4 ENGINEERS)

### 7.1. Division of 4 Roles for Team `pemulaizintampil` (Zero Overlap)
The Proposal specifies 4 team members. To **eliminate file conflicts** between backend and database contributors, responsibilities are strictly partitioned into **4 Exclusive Zones**:

| Code | Team Member | Specific Role | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **`BE`** | **Rifki Nauval Dzaki** | **Lead Backend & AI Engineer** | FastAPI architecture (`backend/app/`), JWT/RBAC guard integration, LangGraph Multi-Agent orchestration (*Data Engineer, Economist, Business Advisor*), LLM Engine (Gemini + Groq fallback), *restricted Python sandbox*, and SSE *Glass-Box Trace*. |
| **`FE`** | **Muhammad Fabian Syauqi Mazaya** | **Frontend Engineer** | Builds all feature pages & Recharts visualizations in `frontend/src/pages/` and `frontend/src/components/features/` against TypeScript contracts & mock data first, then consumes live REST + SSE endpoints. |
| **`DB`** | **Royhan Muhammad Sabila** | **Database, RLS & Atomic RPC Engineer** | Converts legacy MySQL schema to PostgreSQL (`backend/supabase/migrations/`), designs RBAC & Row Level Security (RLS), general ledger balance constraints, and atomic PL/pgSQL functions `approve_action` & `reject_action`. |
| **`QA`** | **Ade Farhan Gunawan** | **Data Seed, API Contract & Integration QA Engineer** | Owns shared type contracts (`docs/contracts/`, `frontend/src/types/contracts.ts`, `frontend/src/mocks/`), base UI primitives (`frontend/src/components/ui` & `shared`), 6-month synthetic MSME dataset + messy CSV generators (`backend/scripts/`), `FE` ↔ `BE` integration *wiring*, `backend/tests/` + JMeter suites, and *Anti-AI Slop* audits. |

### 7.2. Strict Role Boundaries (Conflict-Free Folder Ownership)

| Role | Exclusive Zone (ALLOWED to Edit/Create) | Restricted Zone (MUST NOT Touch) |
| :--- | :--- | :--- |
| **`BE`** | `backend/app/**`<br>`backend/pyproject.toml`<br>`backend/Dockerfile`<br>`backend/.env.example` | `frontend/**`<br>`backend/supabase/migrations/**`<br>`backend/scripts/**` |
| **`FE`** | `frontend/src/pages/**`<br>`frontend/src/components/features/**`<br>`frontend/src/hooks/**`<br>`frontend/src/App.tsx` | `backend/**`<br>`frontend/src/components/ui/**`<br>`frontend/src/mocks/**`<br>`frontend/src/types/contracts.ts` |
| **`DB`** | `backend/supabase/migrations/**`<br>`backend/supabase/local/**`<br>`backend/docker-compose.local.yml`<br>`docs/erd_notes.md` | `frontend/**`<br>`backend/app/**`<br>`backend/scripts/**` |
| **`QA`** | `docs/contracts/**`<br>`frontend/src/types/contracts.ts`<br>`frontend/src/mocks/**`<br>`frontend/src/lib/**`<br>`frontend/src/components/ui/**`<br>`frontend/src/components/shared/**`<br>`backend/scripts/**`<br>`backend/tests/**` | `backend/supabase/migrations/**`<br>Internal logic of `backend/app/**` *(except reporting bugs via tests)* |

### 7.3. Non-Blocking Parallel Workflow

```mermaid
flowchart LR
    C["Contract Kickoff\n(OpenAPI + contracts.ts + mocks)"] --> DB["DB: SQL Migrations + RLS + RPC\n(feat/db-*)"]
    C --> BE["BE: FastAPI + LangGraph + Tools\n(feat/be-*)"]
    C --> FE["FE: UI Pages + Recharts via Mocks\n(feat/fe-*)"]
    C --> QA["QA: Shared UI + Seed Data + Pytest\n(feat/qa-*)"]
    DB --> M["PR Review & Merge to main\n(Repo Owner)"]
    BE --> M
    FE --> M
    QA --> M
    M --> W["QA Wiring & Smoke Test\n(Swap Mocks -> Live FastAPI & SSE)"]
```

---

## 8. Database Schema Blueprint (Supabase PostgreSQL — Improvements over Legacy `init.sql`)

This schema resolves all 6 structural defects in the initial MySQL schema documented in `backend/be-plan.md`:

1. **`public.users` & RBAC (`public.roles`, `public.user_roles`):**
   - `users`: `id` (`uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`), `full_name` (`varchar(100)`), `email` (`varchar(150) UNIQUE`), `created_at`, `updated_at`. *(The `social_account` table is removed because Supabase Auth handles OAuth/identities natively.)*
   - `roles`: `code` (`varchar(30) PRIMARY KEY`: `'owner'`, `'ops_manager'`, `'finance_staff'`, `'field_staff'`), `description`.
   - `user_roles`: `user_id` (FK `users.id`), `role_code` (FK `roles.code`), `PRIMARY KEY (user_id, role_code)`. Trigger `on_auth_user_created` MUST automatically sync new users with default role `'field_staff'`.
2. **`public.transactions` (Supports Malformed & Ambiguous Raw Rows):**
   - `id` (`uuid PK`), `uploaded_by` (`uuid FK users.id`), `upload_batch_id` (`uuid NOT NULL`), `source_file` (`varchar(255)`), `row_number` (`integer`), `raw_data` (`jsonb NOT NULL`), `transaction_date` (`date NULL`), `transaction_type` (`varchar(15) NULL CHECK IN ('income', 'expense')`), `category` (`varchar(100) NULL`), `description` (`text NOT NULL DEFAULT ''`), `raw_amount` (`text`), `amount` (`numeric(15,2) NULL`), `currency` (`varchar(10) DEFAULT 'IDR'`), `duplicate_of` (`uuid NULL FK transactions.id`), `validation_status` (`varchar(30) NOT NULL DEFAULT 'raw' CHECK IN ('raw', 'cleaned', 'ambiguous', 'duplicate', 'verified', 'rejected')`), `cleaning_notes` (`text`), `created_at` (`timestamptz`).
   - **Critical Constraint:** `CHECK (validation_status IN ('raw', 'ambiguous', 'duplicate', 'rejected') OR (transaction_date IS NOT NULL AND transaction_type IS NOT NULL AND amount IS NOT NULL AND amount > 0))`.
3. **`public.ledger` (True Double-Entry Bookkeeping):**
   - `id` (`uuid PK`), `journal_id` (`uuid NOT NULL`), `line_no` (`smallint NOT NULL`), `transaction_id` (`uuid NULL FK transactions.id` — **NOT UNIQUE** so 1 transaction can have Debit & Credit lines), `entry_date` (`date NOT NULL`), `account_code` (`varchar(20) NOT NULL`), `account_name` (`varchar(100) NOT NULL`), `entry_type` (`varchar(10) NOT NULL CHECK IN ('debit', 'credit')`), `amount` (`numeric(15,2) NOT NULL CHECK (amount > 0)`), `category` (`varchar(100) NOT NULL`), `notes` (`text`), `approved_by` (`uuid NOT NULL FK users.id`), `approved_at` (`timestamptz DEFAULT now()`), `UNIQUE (journal_id, line_no)`.
4. **`public.cashflow_insights`:**
   - `id` (`uuid PK`), `period_label` (`varchar(50) UNIQUE`, e.g. `'2026-12'`), `start_date` (`date`), `end_date` (`date`), `total_income` (`numeric(15,2)`), `total_expense` (`numeric(15,2)`), `net_profit` (`numeric(15,2)`), `growth_rate_pct` (`numeric(8,2) NULL`), `trend_status` (`varchar(20) CHECK IN ('growth', 'downturn', 'stable')`), `top_drivers` (`jsonb NOT NULL DEFAULT '[]'`), `causal_summary` (`text NOT NULL`), `generated_at` (`timestamptz`).
5. **`public.pending_actions` (HITL Queue):**
   - `id` (`uuid PK`), `run_id` (`uuid NULL`), `action_type` (`varchar(50) CHECK IN ('approve_ledger', 'clarify_transaction', 'adjust_budget', 'policy_recommendation')`), `target_transaction_id` (`uuid NULL FK transactions.id`), `payload` (`jsonb NOT NULL`), `reasoning` (`text NOT NULL`), `status` (`varchar(30) NOT NULL DEFAULT 'WAITING_APPROVAL' CHECK IN ('WAITING_APPROVAL', 'EXECUTED', 'REJECTED')`), `requested_by_agent` (`varchar(50) NOT NULL`), `reviewed_by` (`uuid NULL FK users.id`), `review_notes` (`text NULL`), `created_at` (`timestamptz`), `reviewed_at` (`timestamptz NULL`).
6. **`public.episodic_memory` (Case-Insensitive Unique Keyword):**
   - `id` (`uuid PK`), `keyword` (`varchar(100) NOT NULL`), `assigned_category` (`varchar(100) NOT NULL`), `default_account_code` (`varchar(20) NULL`), `rule_description` (`text`), `source_action_id` (`uuid NULL FK pending_actions.id`), `created_by` (`uuid FK users.id`), `created_at` (`timestamptz`).
   - **Unique Index:** `CREATE UNIQUE INDEX episodic_memory_keyword_lower_uidx ON public.episodic_memory (lower(trim(keyword)));`.
7. **`public.audit_logs` (Immutable Governance Trail):**
   - `id` (`uuid PK`), `action_id` (`uuid NULL FK pending_actions.id`), `actor_type` (`varchar(20) CHECK IN ('human', 'ai_agent')`), `actor_id` (`uuid NULL FK users.id`), `agent_name` (`varchar(50) NULL`), `event_name` (`varchar(100) NOT NULL`), `details` (`jsonb NOT NULL DEFAULT '{}'`), `created_at` (`timestamptz DEFAULT now()`).
8. **Atomic PostgreSQL Transaction Functions (`public.approve_action` & `public.reject_action`):**
   - Locks the target `pending_actions` row (`SELECT ... FOR UPDATE`), rejects if status is not `'WAITING_APPROVAL'` (anti *double-approval*), verifies the reviewer holds `'owner'` or `'ops_manager'`, validates `debit == credit` for `approve_ledger`, writes to `ledger` / `transactions` / `episodic_memory`, updates status to `'EXECUTED'`, and inserts into `audit_logs` within **a single atomic database transaction**.

---

## 9. Execution Phases & Ready-to-Use AI Prompts (Phase 1 – Phase 6)

> [!TIP]
> **How to Use the Prompt Boxes Below:**
> Each team member copies and pastes the prompt box matching their **Role** (`BE`, `FE`, `DB`, or `QA`) for the active Phase into their AI Coding Assistant.

---

### Phase 1: Cleanup Legacy Code, Monorepo Foundation, Contracts & Design System
**Phase 1 Goal:** Remove legacy code from the previous project (`BERSAMA`) in `backend/`, install core UI/Tailwind/Router packages in `frontend/`, bootstrap the local PostgreSQL schema, and lock down shared API type contracts (`contracts.ts`) and *Anti-AI Slop* UI primitives.

#### 1A. Phase 1 Tasks & Deliverables per Role
- **Role `BE` (`feat/be-clean-foundation`):**
  - Remove all legacy `BERSAMA` domain modules (`app/ai/`, `app/features/agents/`, `app/gateway/`, `app/policy/`, `app/retrieval/`, `app/worker/`, `app/billing.py`) while preserving solid infrastructure (`app/config/db.py`, `app/features/auth/jwt.py`, `app/errors/`, `app/log/`).
  - Update `backend/pyproject.toml` to `perlica-backend` with PERLICA dependencies (`fastapi`, `uvicorn[standard]`, `pydantic`, `pydantic-settings`, `asyncpg`, `pyjwt[crypto]`, `structlog`, `httpx`, `python-multipart`, `pandas`, `numpy`, `scipy`, `openpyxl`, `langgraph>=1.0`, `google-genai`, `groq`), update `backend/.env.example`, and rebuild a clean `backend/app/main.py` with `GET /api/v1/health`.
- **Role `DB` (`feat/db-postgres-bootstrap`):**
  - Update `backend/docker-compose.local.yml` (database `perlica` on port `54329`) and align `backend/supabase/local/00_supabase_shim.sql`.
  - Delete `backend/supabase/migrations/init.sql` (broken MySQL syntax) and create the first PostgreSQL migration `backend/supabase/migrations/0001_init_perlica_schema.sql` containing all core Section 8 tables (`users`, `roles`, `user_roles`, `transactions`, `ledger`, `cashflow_insights`, `pending_actions`, `episodic_memory`, `audit_logs`) plus initial seeding of the 4 standard roles.
- **Role `QA` (`feat/qa-contracts-and-ui-primitives`):**
  - Install Tailwind CSS v4, `lucide-react`, `recharts`, `react-router-dom`, `@supabase/supabase-js`, `zod`, `react-hook-form`, `@hookform/resolvers`, `clsx`, `tailwind-merge` in `frontend/package.json` (initial kickoff coordination).
  - Create `frontend/src/types/contracts.ts` (all PERLICA domain interfaces, RBAC types, API envelopes, and SSE events), `frontend/src/mocks/perlicaMocks.ts` (realistic Indonesian distribution MSME data), `frontend/src/lib/apiClient.ts`, and base components in `frontend/src/components/ui/` and `frontend/src/components/shared/` (`PageHeader`, `StatusBadge`, `EmptyState`, `SkeletonBlock`, `ErrorBanner`).
- **Role `FE` (`feat/fe-app-shell-and-overview`):**
  - Build a responsive *App Shell* in `frontend/src/components/features/layout/` (role-aware monochromatic `zinc` Sidebar, Sticky Topbar `h-14`, fully functional Light/Dark mode toggle, and Mobile Drawer) plus the routing skeleton in `frontend/src/App.tsx` and initial Landing/Overview page in `frontend/src/pages/`.

#### 1B. Ready-to-Use AI Prompts — Phase 1

##### Prompt Phase 1 — Role `BE` (Lead Backend & AI Engineer)
```text
You are executing **Phase 1 - Role BE (Lead Backend & AI Engineer)** for **PERLICA** (AI Agent for Data Treatment, Bookkeeping, Causal Analysis, and Evaluation for MSMEs (UMKM)).

HARD RULES & FOLDER BOUNDARIES:
1. Create or ensure you are working on branch `feat/be-clean-foundation`.
2. YOUR EXCLUSIVE ZONE (ALLOWED to edit/create ONLY): `backend/app/**`, `backend/pyproject.toml`, `backend/Dockerfile`, `backend/.env.example`.
3. RESTRICTED ZONE (MUST NOT TOUCH): `frontend/**`, `backend/supabase/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 1 Role BE, then STOP after verification.

CURRENT CONTEXT:
The `backend/` directory currently contains leftover code from another project (`bersama-backend-spike`) with broken imports in `app/main.py`, `app/billing.py`, and `app/worker/runner.py`.

PHASE 1 SPECIFIC TASKS:
1. Remove legacy BERSAMA domain code: delete `backend/app/ai/`, `backend/app/features/agents/`, `backend/app/features/common/`, `backend/app/gateway/`, `backend/app/policy/`, `backend/app/retrieval/`, `backend/app/worker/`, and `backend/app/billing.py`.
2. PRESERVE and refine the existing infrastructure modules:
   - `backend/app/config/db.py` (asyncpg pool with `user_tx` and `service_tx`)
   - `backend/app/config/settings.py` (align environment variables to PERLICA: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWKS_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_JWT_AUDIENCE`, `SUPABASE_JWT_ISSUER`, `GEMINI_API_KEY`, `GEMINI_MODEL="gemini-3.5-flash-lite"`, `GROQ_API_KEY`, `GROQ_MODEL="openai/gpt-oss-120b"`, `LLM_TIMEOUT_SECONDS=20`, `MAX_UPLOAD_MB=5`, `MAX_UPLOAD_ROWS=2000`, `SELF_HEAL_MAX_RETRIES=3`, `SANDBOX_TIMEOUT_SECONDS=5`)
   - `backend/app/features/auth/jwt.py` (TokenVerifier JWKS/HS256 + `HTTPBearer`)
   - `backend/app/errors/` (RFC 7807 `application/problem+json`)
   - `backend/app/log/` (`structlog` with `x-request-id`)
3. Update `backend/pyproject.toml`:
   - Set `name = "perlica-backend"`, PERLICA project description, Python `>=3.12`.
   - Declare dependencies: `fastapi>=0.115,<1`, `uvicorn[standard]>=0.30`, `pydantic>=2.8,<3`, `pydantic-settings>=2.4,<3`, `asyncpg>=0.29`, `pyjwt[crypto]>=2.9`, `structlog>=24.1`, `httpx>=0.27`, `python-multipart>=0.0.9`, `pandas>=2.2`, `numpy>=1.26`, `scipy>=1.13`, `openpyxl>=3.1`, `langgraph>=1.0`, `google-genai>=1.0`, `groq>=0.11`. Dev dependencies: `pytest>=8`, `pytest-asyncio>=0.24`, `ruff>=0.6`.
4. Update `backend/.env.example` and `backend/Dockerfile` to match the new settings and stay memory-efficient for Render Free Tier (512 MB RAM).
5. Rebuild `backend/app/main.py` cleanly with title `"PERLICA API"`, CORS & `x-request-id` middleware, RFC 7807 exception handlers, standard envelope schema `ApiResponse[T]` (`success: bool`, `data: T`, `meta: dict`), and router `GET /api/v1/health` (checking app readiness and optional database connectivity). Ensure both `uvicorn app.main:app` and `--factory` start without import errors.

MANDATORY VERIFICATION BEFORE STOPPING:
- Sync dependencies (`uv sync` or `pip install -e ".[dev]"` in the backend venv), run `ruff check app`, and verify import via `python -c "from app.main import create_app; app = create_app(); print(app.title)"`.
- Report the list of deleted/updated files and verification results, then STOP.
```

##### Prompt Phase 1 — Role `DB` (Database, RLS & Atomic RPC Engineer)
```text
You are executing **Phase 1 - Role DB (Database, RLS & Atomic RPC Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Create or ensure you are working on branch `feat/db-postgres-bootstrap`.
2. YOUR EXCLUSIVE ZONE (ALLOWED to edit/create ONLY): `backend/supabase/migrations/**`, `backend/supabase/local/**`, `backend/docker-compose.local.yml`, `docs/erd_notes.md`.
3. RESTRICTED ZONE (MUST NOT TOUCH): `frontend/**`, `backend/app/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 1 Role DB, then STOP.

CURRENT PROBLEM CONTEXT:
`backend/supabase/migrations/init.sql` currently uses MySQL syntax (backticks, inline `enum(...)`, `COMMENT`), enforces `UNIQUE` on `ledger.transaction_id` which breaks double-entry bookkeeping, enforces `NOT NULL` on `amount` & `transaction_date` in `transactions` preventing raw malformed rows from being stored, duplicates auth via `social_account`, and `docker-compose.local.yml` still references missing `bersama` migration files.

PHASE 1 SPECIFIC TASKS:
1. Update `backend/docker-compose.local.yml`:
   - Set `POSTGRES_DB: perlica` on port `54329:5432`, mount `./supabase/local/00_supabase_shim.sql` and `./supabase/migrations/0001_init_perlica_schema.sql`.
2. Clean up `backend/supabase/local/00_supabase_shim.sql` to provide roles `anon`, `authenticated`, `service_role`, local table `auth.users`, and function `auth.uid()` backed by `request.jwt.claims`.
3. Delete legacy `backend/supabase/migrations/init.sql` and create `backend/supabase/migrations/0001_init_perlica_schema.sql` in **pure PostgreSQL 15+ syntax** (fully compatible with both Supabase Cloud and local Postgres):
   - `public.users` (`id uuid PK REFERENCES auth.users(id) ON DELETE CASCADE`, `full_name`, `email UNIQUE`, `created_at`, `updated_at`) — WITHOUT `social_account`.
   - `public.roles` (`code varchar(30) PK`, `description text`) + initial seed for 4 roles: `'owner'`, `'ops_manager'`, `'finance_staff'`, `'field_staff'`.
   - `public.user_roles` (`user_id uuid FK`, `role_code varchar(30) FK`, `PRIMARY KEY (user_id, role_code)`).
   - Trigger `on_auth_user_created` that automatically inserts a `public.users` row and default role `'field_staff'` in `public.user_roles`.
   - `public.transactions` with `upload_batch_id uuid`, `row_number int`, `raw_data jsonb NOT NULL`, `transaction_date date NULL`, `transaction_type varchar(15) NULL`, `category varchar(100) NULL`, `description text NOT NULL DEFAULT ''`, `raw_amount text`, `amount numeric(15,2) NULL`, `currency varchar(10) NOT NULL DEFAULT 'IDR'`, `duplicate_of uuid NULL REFERENCES public.transactions(id)`, `validation_status varchar(30) NOT NULL DEFAULT 'raw'`, `cleaning_notes text`, `created_at timestamptz`. Add a `CHECK` constraint enforcing that rows with status `'cleaned'` or `'verified'` MUST have non-null `transaction_date`, `transaction_type IN ('income','expense')`, and `amount > 0`.
   - `public.ledger` for double-entry bookkeeping: `id uuid PK`, `journal_id uuid NOT NULL`, `line_no smallint NOT NULL`, `transaction_id uuid NULL REFERENCES public.transactions(id)` (NOT UNIQUE), `entry_date date NOT NULL`, `account_code varchar(20) NOT NULL`, `account_name varchar(100) NOT NULL`, `entry_type varchar(10) NOT NULL CHECK (entry_type IN ('debit','credit'))`, `amount numeric(15,2) NOT NULL CHECK (amount > 0)`, `category varchar(100) NOT NULL`, `notes text`, `approved_by uuid NOT NULL REFERENCES public.users(id)`, `approved_at timestamptz NOT NULL DEFAULT now()`, `UNIQUE (journal_id, line_no)`.
   - `public.cashflow_insights`, `public.pending_actions`, `public.episodic_memory` (with a case-insensitive unique index on `lower(trim(keyword))`), and `public.audit_logs`.
   - Add indexes on primary query columns (`transactions(upload_batch_id, validation_status)`, `transactions(transaction_date)`, `ledger(entry_date)`, `ledger(journal_id)`, `pending_actions(status, created_at DESC)`, `audit_logs(created_at DESC)`) plus standard PostgreSQL `COMMENT ON TABLE/COLUMN` annotations.
4. Document the ERD relationships and changes from the legacy schema in `docs/erd_notes.md`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Review all SQL syntax to ensure zero MySQL backticks, invalid types, or reversed FK ordering. If Docker is running, start the local Postgres container and verify `00_supabase_shim.sql` and `0001_init_perlica_schema.sql` execute cleanly with zero errors. Report results, then STOP.
```

##### Prompt Phase 1 — Role `QA` (Data Seed, API Contract & Integration QA Engineer)
```text
Use antislop during for this session.

You are executing **Phase 1 - Role QA (Data Seed, API Contract & Integration QA Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Create or ensure you are working on branch `feat/qa-contracts-and-ui-primitives`.
2. YOUR EXCLUSIVE ZONE (ALLOWED to edit/create ONLY): `docs/contracts/**`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/src/index.css`, `frontend/src/types/contracts.ts`, `frontend/src/mocks/**`, `frontend/src/lib/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`.
3. RESTRICTED ZONE (MUST NOT TOUCH): `backend/app/**`, `backend/supabase/**`, `frontend/src/pages/**`, `frontend/src/components/features/**`.
4. Complete ONLY Phase 1 Role QA, then STOP.

MANDATORY DESIGN STANDARDS (ANTI-AI SLOP):
- Monochromatic `zinc` palette (Light mode default + Dark mode via `.dark` class). MUST NOT use `indigo-*`, `purple-*`, `violet-*`, `blue-600`, rainbow gradients, emojis, Sparkles/Magic icons, or em dashes in UI copy.
- Rupiah amounts, Debit/Credit figures, percentages, account codes, and timestamps MUST use `tabular-nums` (and `font-mono` for codes/IDs/table amounts).
- Targeted transitions (`transition-[color,background-color,border-color,transform,opacity] duration-150 ease-out`), `cursor: pointer` in base CSS for all active interactive controls, `cursor: not-allowed` for disabled controls, and focus ring `focus-visible:ring-2 focus-visible:ring-zinc-900`.

PHASE 1 SPECIFIC TASKS:
1. Set up base packages in `frontend/`: install and configure Tailwind CSS, `lucide-react`, `recharts`, `react-router-dom`, `@supabase/supabase-js`, `zod`, `react-hook-form`, `@hookform/resolvers`, `clsx`, `tailwind-merge`. Configure `frontend/src/index.css` with `zinc` color tokens for Light & Dark modes plus `Inter` and `JetBrains Mono` fonts.
2. Create strict TypeScript contracts with zero `any` in `frontend/src/types/contracts.ts`:
   - `UserRole` (`'owner' | 'ops_manager' | 'finance_staff' | 'field_staff'`), `UserProfile`
   - `TransactionRow`, `UploadBatchSummary`, `ValidationStatus`
   - `LedgerLine`, `JournalEntryGroup` (including total debit, total credit, `is_balanced`)
   - `CashflowInsight`, `CategoryDriver`
   - `PendingAction`, `ActionType` (`'approve_ledger' | 'clarify_transaction' | 'adjust_budget' | 'policy_recommendation'`), `ActionStatus`
   - `EpisodicRule`, `AuditLogEntry`
   - `AgentTraceEvent` (SSE format), `AgentPlanRequest`, `WhatIfRequest`, `WhatIfSimulationResult`
   - `ApiResponse<T>` and `ProblemDetail` (RFC 7807)
3. Create `frontend/src/lib/formatters.ts` (precision IDR Rupiah formatter, signed `+/-` percentage formatter, Indonesian WIB date formatter) and `frontend/src/lib/apiClient.ts` (`fetch` wrapper with Bearer token injection, `ProblemDetail` parsing, and mock vs real API switching via `VITE_DEMO_MODE`).
4. Create realistic Indonesian distribution MSME mock data (`UD Berkah Jaya Distribusi`, Purwokerto) in `frontend/src/mocks/perlicaMocks.ts`: 4 user profiles per role, 6 months of `CashflowInsight` (including 1 downturn month triggered by fuel cost spikes & returns), sample raw/cleaned/ambiguous transaction batches, balanced double-entry journal drafts, `PendingAction` queue items, `EpisodicRule` entries, `AuditLogEntry` history, and simulated `AgentTraceEvent` sequences.
5. Build clean UI primitives in `frontend/src/components/ui/` (`Button`, `Card`, `Input`, `Select`, `Badge`, `Dialog`, `Tabs`, `Table`, `Skeleton`) and shared components in `frontend/src/components/shared/` (`PageHeader`, `StatusBadge`, `MoneyCell`, `EmptyState`, `ErrorBanner`).
6. Document the concise REST & SSE contract reference in `docs/contracts/api_contract_v1.md` as the shared source of truth for `BE` and `FE`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run build` and `npm run lint` in `frontend/` until both pass with 0 errors. Report verification results, then STOP.
```

##### Prompt Phase 1 — Role `FE` (Frontend Engineer)
```text
Use antislop during for this session.

You are executing **Phase 1 - Role FE (Frontend Engineer)** for **PERLICA** (run after initial `contracts.ts` and `ui/shared` primitives from Phase 1 QA are available, or use compatible standard types).

HARD RULES & FOLDER BOUNDARIES:
1. Create or ensure you are working on branch `feat/fe-app-shell-and-overview`.
2. YOUR EXCLUSIVE ZONE (ALLOWED to edit/create ONLY): `frontend/src/pages/**`, `frontend/src/components/features/**`, `frontend/src/hooks/**`, `frontend/src/App.tsx`, `frontend/src/App.css` (remove default Vite template CSS so it does not break layout).
3. RESTRICTED ZONE (MUST NOT TOUCH): `backend/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`, `frontend/src/mocks/**`, `frontend/src/types/contracts.ts`.
4. Complete ONLY Phase 1 Role FE, then STOP.

DESIGN DIRECTION (DESIGN READ):
Operational financial governance workspace for Indonesian distribution MSME owners and staff, high-precision monochromatic `zinc` aesthetic (full Light & Dark mode support), dial ENERGY 1 / RHYTHM 2 / MOTION 1.
- MUST NOT use emojis, Sparkles/Magic/Robot icons, `indigo/purple/blue-600` colors, decorative gradients, dead controls (placebo), broken navigation links, or em dashes in UI copy.
- All financial figures, percentages, and codes MUST use `tabular-nums`.

PHASE 1 SPECIFIC TASKS:
1. Create session & theme hooks in `frontend/src/hooks/useTheme.ts` (Light/Dark toggle persisted in `localStorage`, working cleanly in both themes) and `frontend/src/hooks/useDemoSession.ts` (allowing active role switching across `owner`, `ops_manager`, `finance_staff`, `field_staff` backed by `perlicaMocks` prior to real Auth integration in Phase 2).
2. Build a responsive *Workspace App Shell* in `frontend/src/components/features/layout/`:
   - `AppSidebar.tsx`: contextual navigation that adapts menus to the active RBAC role (e.g., `field_staff` sees only `"Unggah Transaksi"` & `"Riwayat Unggahan Saya"`, while `owner`/`ops_manager` see `"Ringkasan Kas"`, `"Unggah & Self-Healing"`, `"AI Ops & Simulasi"`, `"Approval Inbox"` with a `tabular-nums` `WAITING_APPROVAL` counter, `"Buku Besar"`, and `"Audit & Memori"`).
   - `AppTopbar.tsx`: sticky `h-14` header showing the business unit (`"UD Berkah Jaya Distribusi"`), active user role indicator, quick demo role switcher, and Light/Dark mode toggle button.
   - Clean mobile navigation drawer with zero horizontal overflow at 360px+ viewports.
3. Configure real `react-router-dom` routing in `frontend/src/App.tsx` for all application routes so **zero navbar/sidebar links are dead**:
   - `/overview` (initial Executive Overview page with current-month cashflow KPIs from mock data + all 4 Mandatory UI States)
   - `/transactions`, `/ai-ops`, `/approvals`, `/ledger`, `/audit` (structured functional placeholder pages for upcoming phases displaying module readiness & mock data summaries with zero fake controls)
   - Role-based route guard (if `field_staff` navigates to `/ledger` or `/approvals`, render a clear *Access Restricted* panel with a button returning to `/transactions`).

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run lint` and `npm run build` in `frontend/`.
- Verify the full Anti-AI Slop checklist (Light & Dark mode contrast, keyboard focus, zero mobile overflow, zero em dashes/emojis, `tabular-nums` on numbers). Report results, then STOP.
```

---

### Phase 2: Row Level Security (RLS), Supabase Auth JWT/RBAC & Login Page
**Phase 2 Goal:** Lock down all PostgreSQL tables with Row Level Security (RLS), implement FastAPI RBAC middleware and `/api/v1/auth/me`, build the Frontend Login page + Session Guard, and create seed scripts for all 4 RBAC user roles.

#### 2A. Phase 2 Tasks & Deliverables per Role
- **Role `DB` (`feat/db-rls-policies`):**
  - Create migration `backend/supabase/migrations/0002_rls_and_rbac_helpers.sql` containing SQL helper function `public.has_role(role_codes text[])` backed by `auth.uid()`, enable `ENABLE ROW LEVEL SECURITY` on all tables, and define strict RLS policies (e.g., `field_staff` can only `SELECT/INSERT` their own `transactions` rows; `finance_staff`, `ops_manager`, `owner` can `SELECT` financial data; permanent mutations to `ledger`, `cashflow_insights`, and `audit_logs` are restricted strictly to `service_role` / atomic backend functions).
- **Role `BE` (`feat/be-auth-rbac-guard`):**
  - Build a clean PERLICA `backend/app/features/auth/` module: Supabase JWT verification, user role lookup from `public.users` + `public.user_roles`, `require_roles(*allowed_roles)` dependency throwing RFC 7807 `403 Forbidden` when unauthorized, and `GET /api/v1/auth/me` returning user profile, `roles` list, and action permissions.
- **Role `FE` (`feat/fe-login-and-rbac-guard`):**
  - Build `/login` with form validation (`react-hook-form` + `zod`), `@supabase/supabase-js` `signInWithPassword` integration plus *Quick Demo Role Login* for live judge demos, and `ProtectedRoute` enforcing role-based route protection.
- **Role `QA` (`feat/qa-auth-seed-and-tests`):**
  - Create `backend/scripts/seed_users.py` to seed 4 realistic demo user accounts in local Postgres (`owner`, `ops_manager`, `finance_staff`, `field_staff`) and print ready-to-use HS256 JWT tokens for Swagger UI, plus RBAC unit & integration tests in `backend/tests/test_auth_rbac.py`.

#### 2B. Ready-to-Use AI Prompts — Phase 2

##### Prompt Phase 2 — Role `DB` (Database, RLS & Atomic RPC Engineer)
```text
You are executing **Phase 2 - Role DB (Database, RLS & Atomic RPC Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/db-rls-policies`.
2. YOUR EXCLUSIVE ZONE: `backend/supabase/migrations/**`, `backend/supabase/local/**`, `docs/erd_notes.md`.
3. RESTRICTED ZONE: `frontend/**`, `backend/app/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 2 Role DB, then STOP.

PHASE 2 SPECIFIC TASKS:
Create migration `backend/supabase/migrations/0002_rls_and_rbac_helpers.sql` enforcing **Row Level Security (RLS)** across all PERLICA tables:
1. Create `SECURITY DEFINER` helper functions with `SET search_path = public`:
   - `public.current_user_roles() RETURNS text[]`: returns all `role_code` values from `public.user_roles` for `auth.uid()`.
   - `public.has_any_role(allowed text[]) RETURNS boolean`: returns `true` if `auth.uid()` holds any role in `allowed`.
2. Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` (with proper grants for `authenticated` and controlled bypass for `service_role`) on: `users`, `roles`, `user_roles`, `transactions`, `ledger`, `cashflow_insights`, `pending_actions`, `episodic_memory`, `audit_logs`.
3. Enforce the RLS policy matrix:
   - `users` & `user_roles`: authenticated users may read their own profile; `owner` and `ops_manager` may read the team user list.
   - `roles`: all `authenticated` users may `SELECT`.
   - `transactions`:
     * `INSERT`: all 4 roles may `INSERT` only when `uploaded_by = auth.uid()`.
     * `SELECT`: `owner`, `ops_manager`, and `finance_staff` may `SELECT` all rows; `field_staff` may `SELECT` ONLY rows where `uploaded_by = auth.uid()`.
     * `UPDATE/DELETE`: prohibited directly for `authenticated` (MUST go through backend `service_role` / atomic functions).
   - `ledger`, `cashflow_insights`, `pending_actions`, `episodic_memory`, `audit_logs`:
     * `SELECT`: allowed ONLY for `owner`, `ops_manager`, and `finance_staff` (`field_staff` completely denied).
     * `INSERT/UPDATE/DELETE`: prohibited directly from `authenticated` (all writes MUST execute via backend `service_role` or authorized atomic functions to guarantee 100% Zero Unauthorized Writes).
4. Update `docs/erd_notes.md` with the per-role RLS matrix table.

MANDATORY VERIFICATION BEFORE STOPPING:
- Verify sequential execution of `00_supabase_shim.sql` -> `0001_init_perlica_schema.sql` -> `0002_rls_and_rbac_helpers.sql` against Postgres (or audit every table/column/role identifier and `search_path`). Report results, then STOP.
```

##### Prompt Phase 2 — Role `BE` (Lead Backend & AI Engineer)
```text
You are executing **Phase 2 - Role BE (Lead Backend & AI Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/be-auth-rbac-guard`.
2. YOUR EXCLUSIVE ZONE: `backend/app/**`.
3. RESTRICTED ZONE: `frontend/**`, `backend/supabase/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 2 Role BE, then STOP.

PHASE 2 SPECIFIC TASKS:
1. Build the PERLICA authentication & RBAC layer in `backend/app/features/auth/`:
   - Preserve Supabase JWT verification in `jwt.py` (supporting JWKS for Supabase Cloud and HS256 `SUPABASE_JWT_SECRET` for local testing).
   - Create `schemas.py` with `RoleCode = Literal["owner", "ops_manager", "finance_staff", "field_staff"]`, `AuthenticatedUser` (`user_id: UUID`, `email: str`, `full_name: str`, `roles: list[RoleCode]`, `claims: dict`), and `PermissionsSummary` (`can_upload`, `can_view_ledger`, `can_run_agents`, `can_approve`).
   - Create `repository.py` & `service.py` to fetch/sync profiles from `public.users` and `public.user_roles` (if a valid token has no synced `public.users` row yet, safely upsert with default role `'field_staff'`).
   - Create FastAPI dependencies `get_current_user` and factory `require_roles(*allowed: RoleCode)` in `backend/app/deps/` returning RFC 7807 `401 Unauthorized` for missing/invalid tokens and `403 Forbidden` (clearly stating required roles) when the user lacks permissions.
2. Create `backend/app/features/auth/router.py` and register it in `app/main.py`:
   - `GET /api/v1/auth/me`: returns `ApiResponse[UserProfileOut]` with user identity, `roles` list, and `permissions` object.
3. Remove any remaining unused legacy BERSAMA OAuth redirect code in `app/features/auth/` to keep the codebase focused, lightweight, and free of dead code.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check app` and verify that the FastAPI OpenAPI schema (`/openapi.json`) exposes the Bearer Auth security scheme cleanly on `/api/v1/auth/me`. Report results, then STOP.
```

##### Prompt Phase 2 — Role `FE` (Frontend Engineer)
```text
Use antislop during for this session.

You are executing **Phase 2 - Role FE (Frontend Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/fe-login-and-rbac-guard`.
2. YOUR EXCLUSIVE ZONE: `frontend/src/pages/**`, `frontend/src/components/features/**`, `frontend/src/hooks/**`, `frontend/src/App.tsx`.
3. RESTRICTED ZONE: `backend/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`, `frontend/src/mocks/**`, `frontend/src/types/contracts.ts`.
4. Complete ONLY Phase 2 Role FE, then STOP.

PHASE 2 SPECIFIC TASKS:
1. Build the `/login` page (`frontend/src/pages/LoginPage.tsx`) using a clean, Anti-AI Slop *asymmetric split-screen* layout:
   - Left pane: functional overview of PERLICA's MSME financial governance pipeline (*Data Treatment -> Exact Code Analysis -> Human Approval -> General Ledger & Audit Log*; zero fabricated statistics, zero emojis, zero purple/blue gradients).
   - Right pane: precision Login Form (`react-hook-form` + `zod`) with explicit `<label>` elements above Email & Password inputs (`h-10`), inline validation messages, loading spinner during submission, and Supabase Auth (`signInWithPassword`) or `/api/v1/auth/me` profile fetching.
   - Include a **Competition Demo Quick Login** panel (4 structured buttons for `"H. Budi Santoso - Owner"`, `"Rina Kartika - Manajer Operasional"`, `"Sari Rahmawati - Staf Keuangan"`, `"Dimas Pratama - Staf Lapangan"`) that works immediately when `VITE_DEMO_MODE=true` or with local demo tokens so competition judges can test all 4 roles in 1 click.
2. Create `AuthProvider` / `useAuth` in `frontend/src/hooks/useAuth.ts` and `RoleGuard` in `frontend/src/components/features/auth/RoleGuard.tsx`:
   - Hydrate session on app startup (render a clean skeleton loader while loading).
   - After login, redirect `field_staff` directly to `/transactions`, and all other roles to `/overview`.
   - Hide/disable approval controls for `finance_staff` and block restricted routes for `field_staff`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run lint` and `npm run build` in `frontend/`.
- Verify keyboard navigation on `/login`, Light & Dark mode contrast, and zero horizontal overflow on mobile viewports. Report results, then STOP.
```

##### Prompt Phase 2 — Role `QA` (Data Seed, API Contract & Integration QA Engineer)
```text
You are executing **Phase 2 - Role QA (Data Seed, API Contract & Integration QA Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/qa-auth-seed-and-tests`.
2. YOUR EXCLUSIVE ZONE: `backend/scripts/**`, `backend/tests/**`, `frontend/src/lib/**`.
3. RESTRICTED ZONE: `backend/app/**`, `backend/supabase/migrations/**`, `frontend/src/pages/**`, `frontend/src/components/features/**`.
4. Complete ONLY Phase 2 Role QA, then STOP.

PHASE 2 SPECIFIC TASKS:
1. Remove legacy BERSAMA contents from `backend/scripts/seed_demo.py` and create `backend/scripts/seed_users.py` to seed 4 PERLICA demo users into local Postgres (`auth.users`, `public.users`, and `public.user_roles`):
   - `owner`: H. Budi Santoso (`budi.owner@berkahjaya.id`)
   - `ops_manager`: Rina Kartika (`rina.ops@berkahjaya.id`)
   - `finance_staff`: Sari Rahmawati (`sari.finance@berkahjaya.id`)
   - `field_staff`: Dimas Pratama (`dimas.field@berkahjaya.id`)
   The script MUST be idempotent (`ON CONFLICT DO UPDATE`) and print HS256 JWT tokens for each role so the team can use them immediately in Swagger UI (`/docs`) and Frontend.
2. Delete all legacy BERSAMA test files in `backend/tests/` (`test_ai_math.py`, `test_gateway_billing.py`, `test_grounding_pii_policy.py`, `test_flow.py`, `test_leaks.py`) and build the new PERLICA test foundation:
   - `backend/tests/conftest.py`: FastAPI `AsyncClient` fixture, JWT generator helpers for all 4 roles (`owner`, `ops_manager`, `finance_staff`, `field_staff`), expired tokens, and invalid-signature tokens.
   - `backend/tests/unit/test_auth_jwt_rbac.py`: tests valid JWT verification, `401` rejection for missing/expired/invalid tokens, and `403` rejection on `require_roles` per the Section 3 RBAC matrix.
   - `backend/tests/integration/test_rls_isolation.py` (marked `@pytest.mark.integration`): tests directly against Postgres that `field_staff` cannot read other users' `transactions` and cannot read `ledger` or `pending_actions`.
3. Ensure `frontend/src/lib/supabaseClient.ts` cleanly supplies Supabase access tokens to `apiClient.ts`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check scripts tests` and `pytest tests/unit` in `backend/` until all unit tests pass. Report results, then STOP.
```

---

### Phase 3: Raw Transaction Ingestion (CSV/Excel) & Autonomous Self-Healing Data Engineer Agent
**Phase 3 Goal:** Implement Core Feature #1 — raw CSV/XLSX ingestion from field staff, lossless `raw_data` persistence, `episodic_memory` rule matching, *Data Engineer Agent* *self-healing* cycle (max 3 iterations), and automatic `clarify_transaction` queuing for ambiguous rows without fabricating numbers.

#### 3A. Phase 3 Tasks & Deliverables per Role
- **Role `DB` (`feat/db-ingestion-batch-tracking`):**
  - Create migration `backend/supabase/migrations/0003_upload_batches_and_memory_lookup.sql` for summary table `public.upload_batches` (`id`, `uploaded_by`, `filename`, `total_rows`, `cleaned_rows`, `ambiguous_rows`, `duplicate_rows`, `failed_rows`, `retry_count`, `status`, `created_at`), a SQL lookup function matching `episodic_memory` against transaction descriptions, and a deduplication index on `(transaction_date, amount, lower(trim(description)))`.
- **Role `BE` (`feat/be-upload-and-data-engineer-agent`):**
  - Build the LLM Engine wrapper (`backend/app/llm/`) with **Google Gemini** (`google-genai`) as primary and **Groq** (`groq`) as *automatic fallback*.
  - Build `POST /api/v1/transactions/upload` (validating `MAX_UPLOAD_MB` & `MAX_UPLOAD_ROWS`, supporting `.csv` & `.xlsx`, storing every raw row into `transactions.raw_data` with status `'raw'`) and `GET /api/v1/transactions` (filterable by status, batch, date, respecting `field_staff` RLS).
  - Build the LangGraph **Data Engineer Agent** (`backend/app/agents/data_engineer.py` & `backend/app/tools/cleaning.py`): normalizes inconsistent Rupiah strings (`"Rp 1.250.000"`, `"1,25 jt"`, `"1250rb"`), normalizes Indonesian date formats, detects duplicates, applies `episodic_memory` rules, executes *self-healing retries* up to **3 times** on normalization/validation failure, marks rows lacking clear category/amount as `'ambiguous'` + creates `pending_actions` (`clarify_transaction`), and writes `audit_logs` (`SELF_HEALING_COMPLETED`).
- **Role `FE` (`feat/fe-upload-and-healing-preview`):**
  - Build `/transactions` (`frontend/src/pages/TransactionsPage.tsx`): CSV/Excel upload dropzone + daily field transaction entry form, *Self-Healing* progress indicator (retry count, cleaned, duplicate, and ambiguous counts in `tabular-nums`), and *Before (`raw_amount` / `raw_data`) vs After (`amount` / `cleaning_notes`)* comparison table with status filters.
- **Role `QA` (`feat/qa-messy-datasets-and-healing-tests`):**
  - Create the 6-month synthetic MSME dataset (`backend/scripts/seed_demo.py`) plus 3 realistic messy CSV/Excel sample files in `backend/scripts/sample_data/` (mixed Rupiah formats, `dd/mm/yyyy` vs `"12 Des 2026"` dates, duplicate rows, missing values, and ambiguous rows for judge demos), plus automated unit tests in `backend/tests/unit/test_data_engineer_cleaning.py` (verifying 0 fabricated numbers, strict 3-retry cap, and exact cleaned totals matching source rows).

#### 3B. Ready-to-Use AI Prompts — Phase 3

##### Prompt Phase 3 — Role `DB` (Database, RLS & Atomic RPC Engineer)
```text
You are executing **Phase 3 - Role DB (Database, RLS & Atomic RPC Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/db-ingestion-batch-tracking`.
2. YOUR EXCLUSIVE ZONE: `backend/supabase/migrations/**`, `docs/erd_notes.md`.
3. RESTRICTED ZONE: `frontend/**`, `backend/app/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 3 Role DB, then STOP.

PHASE 3 SPECIFIC TASKS:
Create migration `backend/supabase/migrations/0003_upload_batches_and_memory_lookup.sql`:
1. Create `public.upload_batches` to track upload & self-healing progress per file:
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `uploaded_by uuid NOT NULL REFERENCES public.users(id)`
   - `source_file varchar(255) NOT NULL`
   - `total_rows integer NOT NULL DEFAULT 0 CHECK (total_rows >= 0)`
   - `cleaned_rows integer NOT NULL DEFAULT 0`
   - `ambiguous_rows integer NOT NULL DEFAULT 0`
   - `duplicate_rows integer NOT NULL DEFAULT 0`
   - `failed_rows integer NOT NULL DEFAULT 0`
   - `heal_retry_count smallint NOT NULL DEFAULT 0 CHECK (heal_retry_count BETWEEN 0 AND 3)`
   - `status varchar(30) NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'needs_clarification', 'failed'))`
   - `error_summary text`
   - `created_at timestamptz NOT NULL DEFAULT now()`, `completed_at timestamptz`
2. Link `public.transactions.upload_batch_id` to `public.upload_batches(id) ON DELETE CASCADE` and enforce RLS on `upload_batches` (all roles may view batches they uploaded; `owner`, `ops_manager`, `finance_staff` may view all batches).
3. Create fast read SQL function `public.match_episodic_category(p_description text)` matching keywords from `public.episodic_memory` (case-insensitive substring/word match, ordered by longest keyword first so the most specific rule wins).
4. Add a composite index on `public.transactions (transaction_date, amount)` to accelerate cross-upload duplicate detection.
5. Update documentation in `docs/erd_notes.md`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Verify all PostgreSQL DDL is valid, migration ordering is consistent with `0001` and `0002`, and RLS on `upload_batches` is enabled. Report results, then STOP.
```

##### Prompt Phase 3 — Role `BE` (Lead Backend & AI Engineer)
```text
You are executing **Phase 3 - Role BE (Lead Backend & AI Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/be-upload-and-data-engineer-agent`.
2. YOUR EXCLUSIVE ZONE: `backend/app/**`.
3. RESTRICTED ZONE: `frontend/**`, `backend/supabase/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 3 Role BE, then STOP.

NON-NEGOTIABLE PRINCIPLES:
- **MUST NOT fabricate missing amounts or dates.** If an amount is missing/unparseable or the category cannot be determined from deterministic rules or `episodic_memory`, mark the row `'ambiguous'` and create a `pending_actions` entry of type `'clarify_transaction'`.
- The maximum *self-healing* retry cap is **3 iterations** (`settings.self_heal_max_retries = 3`). Use `Decimal` for all monetary conversions.

PHASE 3 SPECIFIC TASKS:
1. Build the LLM Engine module in `backend/app/llm/client.py`:
   - Use `google-genai` (`settings.gemini_model`) as the primary provider with *structured output / native tool calling*.
   - On Gemini timeout, rate-limit, or error, automatically *fallback* to `groq` (`settings.groq_model`) and emit a `fallback_triggered` event. Also support deterministic offline mode when both API keys are empty during unit tests.
2. Build the transactions feature in `backend/app/features/transactions/`:
   - `POST /api/v1/transactions/upload` (accessible to all 4 roles): accepts `.csv` or `.xlsx` uploads (or a JSON array of daily entries), validates size `<= MAX_UPLOAD_MB` and rows `<= MAX_UPLOAD_ROWS`, creates an `upload_batches` record, persists every raw row verbatim to `transactions.raw_data` with `validation_status = 'raw'`, then invokes the *Data Engineer Agent* pipeline.
   - `GET /api/v1/transactions`: pagination & filters by `batch_id`, `validation_status`, `start_date`, `end_date` inside `db.user_tx(user.claims)` so `field_staff` RLS automatically scopes results to their own rows.
   - `GET /api/v1/transactions/batches/{batch_id}`: detailed *self-healing* results for a batch.
3. Build the LangGraph **Data Engineer Agent** in `backend/app/agents/data_engineer.py` and cleaning tools in `backend/app/tools/cleaning.py`:
   - Normalize messy Indonesian Rupiah formats (`"Rp 1.450.000,-"`, `"1.450rb"`, `"1,45 jt"`, `"IDR 1450000"`) into exact `Decimal(15,2)` and checksum-verify against raw text.
   - Normalize varied date formats (`"30/12/2026"`, `"30-12-26"`, `"30 Des 2026"`, `"2026-12-30"`).
   - Detect duplicate rows within the same batch and against existing transactions (`validation_status = 'duplicate'`, populate `duplicate_of`).
   - Check `episodic_memory` first before requesting LLM or human category classification.
   - **Self-Healing Loop (LangGraph Conditional Edge):** When non-standard formats fail base parsers, the agent generates/runs a `pandas` normalization rule inside a restricted runner, validates outputs, and if `validation_errors` remain with `retry_count < 3`, loops back to `data_engineer_heal` with the previous error context.
   - For every `'cleaned'` row, create a balanced double-entry journal draft (`debit == credit`) in `pending_actions` (`action_type = 'approve_ledger'`, `status = 'WAITING_APPROVAL'`). For `'ambiguous'` rows, create `pending_actions` (`action_type = 'clarify_transaction'`). Write a summary to `audit_logs` (`event_name = 'SELF_HEALING_COMPLETED'`).

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check app` and locally test Rupiah/date normalization and the LangGraph state graph. Report created endpoints and modules, then STOP.
```

##### Prompt Phase 3 — Role `FE` (Frontend Engineer)
```text
Use antislop during for this session.

You are executing **Phase 3 - Role FE (Frontend Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/fe-upload-and-healing-preview`.
2. YOUR EXCLUSIVE ZONE: `frontend/src/pages/**`, `frontend/src/components/features/**`, `frontend/src/hooks/**`.
3. RESTRICTED ZONE: `backend/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`, `frontend/src/mocks/**`, `frontend/src/types/contracts.ts`.
4. Complete ONLY Phase 3 Role FE, then STOP.

PHASE 3 SPECIFIC TASKS:
Build the complete **Data Upload & Self-Healing Preview (`/transactions`)** page in `frontend/src/pages/TransactionsPage.tsx` and `frontend/src/components/features/transactions/`:
1. **File Upload & Field Quick-Entry Panel:**
   - `.csv` / `.xlsx` upload dropzone with client-side extension & 5 MB max size validation, a real sample field CSV download button generated client-side (not a dead button), plus an alternative `"Input Catatan Transaksi Harian"` tab for mobile `field_staff`.
   - Display an informative *Self-Healing Status Bar* during upload (e.g., reading raw rows -> normalizing formats & checking duplicates -> complete).
2. **Batch Summary Metric Cards (`tabular-nums`):**
   - Display Total Rows, Cleaned (`emerald`), Needs Clarification / Ambiguous (`amber`), Skipped Duplicates, and *Self-Healing* Retry Count (`0/3` through `3/3`).
   - If `ambiguous` rows exist and the active user is `owner` or `ops_manager`, render a direct link to `/approvals` to resolve clarifications.
3. **Raw vs Self-Healing Comparison Table:**
   - Functional status filter tabs (`"Semua"`, `"Cleaned"`, `"Ambiguous"`, `"Duplicate"`, `"Verified"`) and description search that actively filter rows.
   - Columns: Date, Description & Agent Notes (`cleaning_notes`), Category, Raw Input (`raw_amount` in `font-mono text-xs text-zinc-500`), Cleaned Amount (`text-right font-mono tabular-nums font-medium`), and `StatusBadge`.
   - Implement all 4 Mandatory UI States (*Ideal*, *Skeleton Loading*, *Empty State* with CTA focusing the dropzone, and *Error State* showing RFC 7807 error details).

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run lint` and `npm run build` in `frontend/`.
- Verify mobile responsiveness for field staff (360px), `tabular-nums` on all numbers, zero purple/indigo colors, zero emojis, and zero em dashes. Report results, then STOP.
```

##### Prompt Phase 3 — Role `QA` (Data Seed, API Contract & Integration QA Engineer)
```text
You are executing **Phase 3 - Role QA (Data Seed, API Contract & Integration QA Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/qa-messy-datasets-and-healing-tests`.
2. YOUR EXCLUSIVE ZONE: `backend/scripts/**`, `backend/tests/**`, `frontend/src/mocks/**`.
3. RESTRICTED ZONE: `backend/app/**`, `backend/supabase/migrations/**`, `frontend/src/pages/**`, `frontend/src/components/features/**`.
4. Complete ONLY Phase 3 Role QA, then STOP.

PHASE 3 SPECIFIC TASKS:
1. Create the main synthetic dataset generator `backend/scripts/seed_demo.py` for **UD Berkah Jaya Distribusi** covering the **last 6 months (July 2026 – December 2026)**:
   - July–November 2026 MUST show a healthy growth trend in wholesale grocery & retail distribution sales.
   - December 2026 MUST be intentionally designed with a traceable **net profit downturn** scenario: sharp spike in out-of-town route fuel/logistics costs, increased warehouse overtime expenses, and declining collections from one major route.
   - Seed initial `episodic_memory` rules, balanced `ledger` history for July–November, and active December `pending_actions` items for live demos.
2. Create 3 upload-ready test CSV files in `backend/scripts/sample_data/`:
   - `01_rekap_lapangan_kotor.csv`: 25 rows with messy Rupiah formats (`"Rp 2.450.000"`, `"350rb"`, `"1,2 jt"`), mixed dates (`"28/12/2026"`, `"28 Des 2026"`), 2 exact duplicate rows, and 3 ambiguous rows (`"Transfer Pak Slamet"`, `"Biaya tak terduga rute timur"`, plus 1 row with a blank amount).
   - `02_transaksi_bersih_desember.csv`: clean control file whose exact total income & expense are pre-calculated for accuracy verification.
   - `03_oversized_or_corrupt.csv`: negative test file to verify clean validation error handling.
3. Write comprehensive tests in `backend/tests/unit/test_data_engineer_cleaning.py`:
   - Test Indonesian Rupiah & date parsers across all messy format variations.
   - Verify that rows with missing amounts are NEVER filled with guessed numbers (MUST become `'ambiguous'`).
   - Verify the *self-healing loop* terminates at most on retry #3.
   - Verify keywords already stored in `episodic_memory` map automatically without creating duplicate `clarify_transaction` items.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check scripts tests` and `pytest tests/unit` in `backend/` until all tests pass. Report results, then STOP.
```

---

### Phase 4: Human-in-the-Loop (HITL) Approval Gate, Double-Entry Ledger & Episodic Memory
**Phase 4 Goal:** Implement Core Features #4 & #5 — atomic anti-*double-approval* gate, general ledger balance enforcement (`Total Debit == Total Kredit`), persistence of clarification rules into `episodic_memory`, and immutable logging to `audit_logs`.

#### 4A. Phase 4 Tasks & Deliverables per Role
- **Role `DB` (`feat/db-atomic-approval-rpc`):**
  - Create migration `backend/supabase/migrations/0004_atomic_approval_functions.sql` containing atomic PL/pgSQL functions `public.approve_action(p_action_id uuid, p_reviewer_id uuid, p_override_payload jsonb DEFAULT NULL)` and `public.reject_action(p_action_id uuid, p_reviewer_id uuid, p_reason text)`:
    - Lock the `pending_actions` row with `FOR UPDATE`.
    - Verify the reviewer holds `'owner'` or `'ops_manager'`.
    - Reject re-execution if status is not `'WAITING_APPROVAL'`.
    - For `approve_ledger`: validate journal lines are non-empty and `SUM(debit) == SUM(credit)` before inserting into `public.ledger` and updating `transactions.validation_status = 'verified'`.
    - For `clarify_transaction`: update transaction category/type, optionally upsert keyword into `public.episodic_memory` (`ON CONFLICT (lower(trim(keyword))) DO UPDATE`), and either enqueue a ready-to-post `approve_ledger` draft or post balanced journal lines directly per reviewer payload.
    - Insert an immutable record into `public.audit_logs` in the same transaction. Only `service_role` may execute these functions.
- **Role `BE` (`feat/be-approval-ledger-audit-api`):**
  - Build governance & bookkeeping endpoints in `backend/app/features/governance/` and `backend/app/features/ledger/`:
    - `GET /api/v1/agent/actions` (*Approval Inbox* list with status & action type filters).
    - `POST /api/v1/agent/approve/{action_id}` (MUST derive `reviewer_id` **exclusively from JWT**, never trusting `approver_id` from request body; requires `owner` or `ops_manager`; invokes DB function `approve_action`).
    - `POST /api/v1/agent/reject/{action_id}` (requires `owner` or `ops_manager`; invokes `reject_action`).
    - `GET /api/v1/ledger` (general ledger grouped by `journal_id` with account balance summary & balance check).
    - `GET /api/v1/episodic-memory` and `GET /api/v1/audit-logs`.
- **Role `FE` (`feat/fe-approval-inbox-ledger-audit`):**
  - Build **Approval Inbox (`/approvals`)**, **General Ledger (`/ledger`)**, and **Audit Trail & Episodic Memory (`/audit`)** per Section 5.6.A & 5.6.B component standards.
- **Role `QA` (`feat/qa-approval-concurrency-tests`):**
  - Write high-priority security & financial integrity tests in `backend/tests/`: *double-approval* concurrency test (2 parallel approve calls post only 1 journal), unauthorized access test (`field_staff` & `finance_staff` receive `403` on approve/reject), unbalanced journal rejection (`debit != credit`), and `episodic_memory` reuse cycle.

#### 4B. Ready-to-Use AI Prompts — Phase 4

##### Prompt Phase 4 — Role `DB` (Database, RLS & Atomic RPC Engineer)
```text
You are executing **Phase 4 - Role DB (Database, RLS & Atomic RPC Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/db-atomic-approval-rpc`.
2. YOUR EXCLUSIVE ZONE: `backend/supabase/migrations/**`, `docs/erd_notes.md`.
3. RESTRICTED ZONE: `frontend/**`, `backend/app/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 4 Role DB, then STOP.

PHASE 4 SPECIFIC TASKS:
Create migration `backend/supabase/migrations/0004_atomic_approval_functions.sql` closing all security gaps in the initial proposal snippet (double-approval race conditions, unbalanced journals, and approver spoofing):
1. Create PL/pgSQL function `public.approve_action(p_action_id uuid, p_reviewer_id uuid, p_resolution jsonb DEFAULT NULL) RETURNS jsonb`:
   - Verify `p_reviewer_id` holds role `'owner'` or `'ops_manager'` in `public.user_roles`; otherwise `RAISE EXCEPTION` with SQLSTATE `42501` (`insufficient_privilege`).
   - Lock the target row: `SELECT * INTO v_action FROM public.pending_actions WHERE id = p_action_id FOR UPDATE;`. If not found -> error `P0002`. If `v_action.status <> 'WAITING_APPROVAL'` -> error `23505` / message `"Action already processed"`.
   - Branch execution by `v_action.action_type`:
     * `'approve_ledger'`: parse the `lines` array from payload, verify at least 2 lines, every line has `amount > 0`, and `SUM(debit) = SUM(credit)` exactly (`numeric(15,2)`). If off by even Rp 0.01, abort (`RAISE EXCEPTION 'Unbalanced journal entry'`). Insert all lines into `public.ledger` under one new `journal_id` with `approved_by = p_reviewer_id`. If `target_transaction_id` is set, update its status to `'verified'`.
     * `'clarify_transaction'`: read `assigned_category`, `transaction_type`, `keyword`, and `save_to_memory` from `COALESCE(p_resolution, v_action.payload)`. Update `public.transactions` (`category`, `transaction_type`, `validation_status = 'cleaned'`). If `save_to_memory = true` and `keyword` is non-empty, upsert into `public.episodic_memory` (`ON CONFLICT ((lower(trim(keyword)))) DO UPDATE SET assigned_category = EXCLUDED.assigned_category, source_action_id = p_action_id, created_by = p_reviewer_id`). If resolution also includes balanced journal lines, post directly to `public.ledger` and mark the transaction `'verified'`.
     * `'adjust_budget'` / `'policy_recommendation'`: record the approved policy decision in execution details.
   - Update `public.pending_actions` to `status = 'EXECUTED'`, `reviewed_by = p_reviewer_id`, `reviewed_at = now()`.
   - Insert an immutable record into `public.audit_logs` (`action_id = p_action_id`, `actor_type = 'human'`, `actor_id = p_reviewer_id`, `event_name = 'ACTION_APPROVED'`, `details = ...`).
   - Return a JSON execution summary (`action_id`, `status`, `journal_id` if applicable).
2. Create `public.reject_action(p_action_id uuid, p_reviewer_id uuid, p_reason text DEFAULT NULL) RETURNS jsonb` with `FOR UPDATE` locking, `'owner'|'ops_manager'` role check, status update to `'REJECTED'`, and `public.audit_logs` insertion (`event_name = 'ACTION_REJECTED'`).
3. Execute `REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated` and `GRANT EXECUTE` on both functions **EXCLUSIVELY to `service_role`**, ensuring only the JWT-verified FastAPI backend can invoke them.

MANDATORY VERIFICATION BEFORE STOPPING:
- Verify PL/pgSQL syntax and transaction scenarios (success, double-approve failure, unbalanced journal failure, `field_staff` role failure). Report results, then STOP.
```

##### Prompt Phase 4 — Role `BE` (Lead Backend & AI Engineer)
```text
You are executing **Phase 4 - Role BE (Lead Backend & AI Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/be-approval-ledger-audit-api`.
2. YOUR EXCLUSIVE ZONE: `backend/app/**`.
3. RESTRICTED ZONE: `frontend/**`, `backend/supabase/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 4 Role BE, then STOP.

CRITICAL SECURITY RULES:
- You **MUST NOT** accept `approver_id` / `reviewer_id` from client request bodies or query parameters. Approver identity MUST be taken strictly from `current_user.user_id` derived from the verified JWT, and approve/reject endpoints MUST be guarded by `require_roles("owner", "ops_manager")`.

PHASE 4 SPECIFIC TASKS:
1. Build the Approval Gate & Governance module in `backend/app/features/governance/`:
   - `GET /api/v1/agent/actions` (`require_roles("owner", "ops_manager", "finance_staff")`): list `pending_actions` (filterable by `status`, `action_type`, newest first, enriched with linked transaction info where applicable).
   - `POST /api/v1/agent/approve/{action_id}` (`require_roles("owner", "ops_manager")`): accepts optional clarification resolution payload (`ClarifyResolutionIn` for category selection & `episodic_memory` keyword), calls atomic PostgreSQL function `public.approve_action` inside `db.service_tx()`, and maps SQL errors (`Action already processed` -> `409 Conflict`, `Unbalanced journal entry` -> `422 Unprocessable Entity`, `not found` -> `404 Not Found`) to RFC 7807 format.
   - `POST /api/v1/agent/reject/{action_id}` (`require_roles("owner", "ops_manager")`): accepts rejection `reason`, invokes `public.reject_action`.
   - `GET /api/v1/episodic-memory` (`require_roles("owner", "ops_manager", "finance_staff")`): list category rules learned from human clarifications.
   - `GET /api/v1/audit-logs` (`require_roles("owner", "ops_manager", "finance_staff")`): chronological audit trail filterable by `actor_type` (`human` / `ai_agent`) and `event_name`.
2. Build the General Ledger module in `backend/app/features/ledger/`:
   - `GET /api/v1/ledger` (`require_roles("owner", "ops_manager", "finance_staff")`): returns ledger entries grouped by `journal_id` (including `Decimal` total debit, total credit, `is_balanced` flag, and per-account balance summary).
3. Register all new routers in `backend/app/main.py`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check app` and verify the OpenAPI schema for all new endpoints. Report results, then STOP.
```

##### Prompt Phase 4 — Role `FE` (Frontend Engineer)
```text
Use antislop during for this session.

You are executing **Phase 4 - Role FE (Frontend Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/fe-approval-inbox-ledger-audit`.
2. YOUR EXCLUSIVE ZONE: `frontend/src/pages/**`, `frontend/src/components/features/**`, `frontend/src/hooks/**`.
3. RESTRICTED ZONE: `backend/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`, `frontend/src/mocks/**`, `frontend/src/types/contracts.ts`.
4. Complete ONLY Phase 4 Role FE, then STOP.

PHASE 4 SPECIFIC TASKS:
1. Build **Approval Inbox (`/approvals`)** in `frontend/src/pages/ApprovalsPage.tsx` and `frontend/src/components/features/approvals/`:
   - Status filter tabs: `"Menunggu Persetujuan (WAITING_APPROVAL)"`, `"Sudah Dieksekusi (EXECUTED)"`, `"Ditolak (REJECTED)"`.
   - Each card displays: Action type badge (`"Pengesahan Jurnal"`, `"Klarifikasi Transaksi Ambigu"`, `"Rekomendasi Kebijakan"`), requesting agent, creation timestamp (`tabular-nums`), and an agent reasoning box (*Glass-Box Reasoning*).
   - For `approve_ledger`: render a preview table of paired Debit & Credit lines (`text-right font-mono tabular-nums`) with balance proof badge `"Seimbang (Debit = Kredit)"`.
   - For `clarify_transaction`: provide an Accounting Category select/input, transaction type (`"Pemasukan"` / `"Pengeluaran"`), trigger keyword input (e.g., `"Pak Slamet"`), and checkbox `"Simpan kata kunci ke Episodic Memory untuk unggahan berikutnya"`.
   - Action buttons: **"Setujui & Eksekusi"** (`bg-zinc-900 text-white`) and **"Tolak"** (opens rejection reason dialog). When active user is `finance_staff`, render *Read-Only* mode with clear copy stating only `Owner` or `Manajer Operasional` may approve.
2. Build **General Ledger (`/ledger`)** in `frontend/src/pages/LedgerPage.tsx`:
   - Top metric cards: Total Debit, Total Credit, Ledger Balance Status, and Verified Journal Count (`tabular-nums`).
   - Precision Double-Entry Journal Table (grouped by `journal_id` with `font-mono` reference code, date, account code & name, right-aligned Debit column, right-aligned Credit column, and approver name).
   - Real Ledger CSV Export feature that generates and downloads a `.csv` file from the active table data (not a placebo button).
3. Build **Audit Trail & Episodic Memory (`/audit`)** in `frontend/src/pages/AuditPage.tsx`:
   - Tab 1: *Immutable Audit Logs* in divided-row format (`divide-y divide-zinc-200/60`) distinguishing `"Manusia"` vs `"Agen AI"` actors, event name (`ACTION_APPROVED`, `SELF_HEALING_COMPLETED`, etc.), `font-mono tabular-nums` timestamp, and expandable compact JSON details.
   - Tab 2: *Episodic Memory Rules* listing learned keyword -> category mappings along with source action ID references.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run lint` and `npm run build` in `frontend/`.
- Verify all 4 Mandatory UI States across all three pages, `tabular-nums` legibility, Escape key handling on the rejection dialog, and full Anti-AI Slop compliance. Report results, then STOP.
```

##### Prompt Phase 4 — Role `QA` (Data Seed, API Contract & Integration QA Engineer)
```text
You are executing **Phase 4 - Role QA (Data Seed, API Contract & Integration QA Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/qa-approval-concurrency-tests`.
2. YOUR EXCLUSIVE ZONE: `backend/tests/**`, `backend/scripts/**`, `frontend/src/mocks/**`.
3. RESTRICTED ZONE: `backend/app/**`, `backend/supabase/migrations/**`, `frontend/src/pages/**`, `frontend/src/components/features/**`.
4. Complete ONLY Phase 4 Role QA, then STOP.

PHASE 4 SPECIFIC TASKS:
Write critical test suites guaranteeing **Mandatory HITL & Zero Unauthorized Execution** in `backend/tests/`:
1. `backend/tests/unit/test_governance_endpoints.py`:
   - Verify `field_staff` and `finance_staff` are always rejected with HTTP `403` (`application/problem+json`) when calling `POST /api/v1/agent/approve/{id}` or `POST /api/v1/agent/reject/{id}`.
   - Verify that even if a request body injects a spoofed `{"approver_id": "uuid-owner"}`, the backend ignores it and uses `sub` from the JWT.
2. `backend/tests/integration/test_atomic_approval_gate.py` (`@pytest.mark.integration`):
   - **Double Approval (Race Condition):** Dispatch 2 parallel `POST /api/v1/agent/approve/{action_id}` requests (`asyncio.gather`) with an `owner` token. Verify exactly 1 succeeds (`200`), 1 is rejected (`409 Conflict`), `ledger` rows are posted **exactly once**, and `audit_logs` records the approval cleanly.
   - **Unbalanced Journal:** Create a `pending_actions` item with Debit Rp 1.000.000 and Credit Rp 950.000, attempt approval -> verify rejection (`422`) and **0 rows** inserted into `ledger`.
   - **Episodic Memory Reuse:** Approve one `clarify_transaction` mapping keyword `"Toko Makmur"` -> category `"Penjualan Grosir"`, verify the rule is persisted in `episodic_memory`, then upload a new transaction with description `"Setoran Toko Makmur Minggu 4"` and verify automatic mapping without creating a new `clarify_transaction`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check tests scripts` and `pytest tests/unit` (plus `pytest tests/integration` if `TEST_DATABASE_URL` / local Postgres is active). Report results, then STOP.
```

---

### Phase 5: Economist & Business Advisor Agents (Zero-Hallucination Growth/Downturn & Causal Analysis)
**Phase 5 Goal:** Implement Core Features #2 & #3 — full multi-agent orchestration (`Data Engineer` -> `Economist` -> `Business Advisor`), exact Python `Decimal`/`pandas` *growth/downturn* and profit-change causal attribution (zero hallucination), queuing policy recommendation drafts into `pending_actions`, and Recharts cashflow analytics visualization.

#### 5A. Phase 5 Tasks & Deliverables per Role
- **Role `DB` (`feat/db-cashflow-aggregation-views`):**
  - Create migration `backend/supabase/migrations/0005_cashflow_summary_functions.sql` containing monthly & per-category aggregation views/functions (`public.v_monthly_cashflow_by_category`) over `'verified'`/`'cleaned'` transactions and `ledger` entries to speed up *Economist Agent* queries with minimal RAM usage on Render 512 MB.
- **Role `BE` (`feat/be-economist-advisor-orchestrator`):**
  - Build deterministic quantitative calculation tools in `backend/app/tools/finance_math.py` (`get_cashflow_history`, `analyze_income_expense_trend`, per-category delta attribution using `Decimal`, safe divide-by-zero handling when prior period is `0`).
  - Build LangGraph **Economist Agent** and **Business Advisor Agent** (`backend/app/agents/economist.py`, `advisor.py`, and main graph `orchestrator.py`): decompose high-level owner instructions (*task decomposition*), run exact Python math, constrain the LLM (Gemini primary / Groq fallback) **strictly to interpreting code-computed figures**, update diagnostic summaries, and enqueue efficiency recommendations into `pending_actions` (`policy_recommendation` / `adjust_budget`).
  - Expose `POST /api/v1/agent/plan` and `GET /api/v1/cashflow-insights`.
- **Role `FE` (`feat/fe-overview-causal-analytics`):**
  - Complete **Cashflow Overview & Diagnostics (`/overview`)**: `tabular-nums` financial KPIs, 6-month Income vs Expense & Net Profit **Recharts** chart, *Causal Attribution Drivers* panel (top cost/revenue drivers of the current month's profit swing in Rupiah & percentages), and direct navigation to recommendation drafts in the *Approval Inbox*.
- **Role `QA` (`feat/qa-financial-math-verification`):**
  - Write math accuracy verification tests in `backend/tests/unit/test_economist_math_and_fallback.py`: cross-check *Economist Agent* outputs against independent spreadsheet calculations to Rp 0.01 precision, test prior-period = 0 edge cases, verify LLMs can never override Python-computed figures, and test *automatic fallback* from Gemini to Groq under simulated Gemini failure.

#### 5B. Ready-to-Use AI Prompts — Phase 5

##### Prompt Phase 5 — Role `DB` (Database, RLS & Atomic RPC Engineer)
```text
You are executing **Phase 5 - Role DB (Database, RLS & Atomic RPC Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/db-cashflow-aggregation-views`.
2. YOUR EXCLUSIVE ZONE: `backend/supabase/migrations/**`, `docs/erd_notes.md`.
3. RESTRICTED ZONE: `frontend/**`, `backend/app/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 5 Role DB, then STOP.

PHASE 5 SPECIFIC TASKS:
Create migration `backend/supabase/migrations/0005_cashflow_summary_functions.sql` so the backend does not load thousands of raw rows into 512 MB RAM for 6–12 month aggregations:
1. Create SQL View `public.v_monthly_category_totals` with `security_invoker = true` (so caller RLS remains strictly enforced):
   - Groups `public.transactions` with status `'cleaned'` or `'verified'` by month (`to_char(transaction_date, 'YYYY-MM') AS period_label`), `transaction_type` (`income`/`expense`), and `COALESCE(category, 'Uncategorized')`.
   - Outputs `tx_count`, `total_amount numeric(15,2)`, `min_date`, `max_date`.
2. Create agent execution trace table `public.agent_runs` to support *plan* history and *SSE Glass-Box Trace*:
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `requested_by uuid NOT NULL REFERENCES public.users(id)`
   - `run_type varchar(30) NOT NULL CHECK (run_type IN ('upload_heal', 'diagnostic_plan', 'what_if'))`
   - `instruction text NOT NULL`
   - `status varchar(20) NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed'))`
   - `model_used varchar(80)`, `used_fallback boolean NOT NULL DEFAULT false`
   - `result_summary jsonb`, `trace_events jsonb NOT NULL DEFAULT '[]'`
   - `created_at timestamptz NOT NULL DEFAULT now()`, `completed_at timestamptz`
   - Enable RLS on `agent_runs` (`owner`, `ops_manager`, `finance_staff` may `SELECT`; writes via backend `service_role`).
3. Add supporting constraint/index on `public.cashflow_insights(period_label)` for efficient per-period insight upserts.

MANDATORY VERIFICATION BEFORE STOPPING:
- Verify PostgreSQL 15+ syntax (`security_invoker = true`, `numeric(15,2)`, `agent_runs` RLS) is valid and documented in `docs/erd_notes.md`. Report results, then STOP.
```

##### Prompt Phase 5 — Role `BE` (Lead Backend & AI Engineer)
```text
You are executing **Phase 5 - Role BE (Lead Backend & AI Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/be-economist-advisor-orchestrator`.
2. YOUR EXCLUSIVE ZONE: `backend/app/**`.
3. RESTRICTED ZONE: `frontend/**`, `backend/supabase/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 5 Role BE, then STOP.

NON-NEGOTIABLE PRINCIPLES:
- **Zero-Hallucination Math:** All `total_income`, `total_expense`, `net_profit`, `growth_rate_pct`, and per-category deltas (`delta_amount`, `contribution_pct`) MUST be computed using `Decimal` in tested Python functions. The LLM MUST receive only pre-computed numbers to author causal narratives and recommendations grounded strictly in those figures.
- Safely handle division by zero: if prior-period profit or income `== 0`, set `growth_rate_pct = None` and express the change in absolute Rupiah terms.

PHASE 5 SPECIFIC TASKS:
1. Build deterministic financial math tools in `backend/app/tools/finance_math.py`:
   - `get_cashflow_history(conn, start_date, end_date)`: fetches monthly & per-category aggregates.
   - `analyze_income_expense_trend(records)`: computes per period using `Decimal` (`ROUND_HALF_UP`): `total_income`, `total_expense`, `net_profit`, `profit_margin_pct`, `mom_growth_rate_pct`, `trend_status` classification (`'growth'` if `> 2%`, `'downturn'` if `< -2%`, else `'stable'`), and **Top Causal Drivers** (ranking revenue/expense categories contributing the largest net profit delta between the current and prior month).
2. Build **Economist Agent** (`backend/app/agents/economist.py`), **Business Advisor Agent** (`backend/app/agents/advisor.py`), and integrate them in **LangGraph Multi-Agent Orchestrator** (`backend/app/agents/orchestrator.py`):
   - *Task Decomposition:* Accepts owner instructions (e.g., `"Analisis tren pemasukan dan pengeluaran 6 bulan terakhir, temukan penyebab penurunan laba bulan ini, dan siapkan opsi efisiensi"`) and decomposes them into structured sub-tasks.
   - *Economist Node:* Invokes `get_cashflow_history` & `analyze_income_expense_trend`, producing a *causal insight* narrative that MUST cite exact Python-computed figures.
   - *Business Advisor Node:* Drafts 1–3 concrete efficiency policy recommendations with code-computed Rupiah impact estimates and persists them to `pending_actions` (`action_type = 'policy_recommendation'` or `'adjust_budget'`, `status = 'WAITING_APPROVAL'`).
   - Persist run traces to `agent_runs` (including `model_used` and `used_fallback` if switched from Gemini to Groq).
3. Build endpoints in `backend/app/features/analytics/`:
   - `POST /api/v1/agent/plan` (`require_roles("owner", "ops_manager", "finance_staff")`): runs diagnostic orchestration and returns `run_id`, periodic metrics, *top causal drivers*, causal narrative, created `pending_action_ids`, and `trace_events` summary.
   - `GET /api/v1/cashflow-insights` (`require_roles("owner", "ops_manager", "finance_staff")`): returns 6-month insight history with category breakdowns for dashboard charts.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check app` and verify zero unsafe `float` arithmetic on Rupiah balances. Report results, then STOP.
```

##### Prompt Phase 5 — Role `FE` (Frontend Engineer)
```text
Use antislop during for this session.

You are executing **Phase 5 - Role FE (Frontend Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/fe-overview-causal-analytics`.
2. YOUR EXCLUSIVE ZONE: `frontend/src/pages/**`, `frontend/src/components/features/**`, `frontend/src/hooks/**`.
3. RESTRICTED ZONE: `backend/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`, `frontend/src/mocks/**`, `frontend/src/types/contracts.ts`.
4. Complete ONLY Phase 5 Role FE, then STOP.

PHASE 5 SPECIFIC TASKS:
Build the complete **Cashflow Overview & Causal Diagnostics (`/overview`)** page in `frontend/src/pages/OverviewPage.tsx` and `frontend/src/components/features/analytics/`:
1. **Current-Month Primary Metrics Row (`tabular-nums`):**
   - Current Month Income, Current Month Expense, Net Profit & Margin (`%`), MoM Change Rate (`StatusBadge` `Growth` / `Downturn` / `Stable`), and `WAITING_APPROVAL` queue count.
2. **6-Month Trend Recharts Visualization (`CashflowTrendChart.tsx`):**
   - Clean composed/bar chart with disciplined monochromatic palette (`#18181b` for Income, `#a1a1aa` for Expense, crisp line for Net Profit; highlight *downturn* month point with functional red `#dc2626`).
   - Functional period range selector (`"3 Bulan"` / `"6 Bulan"`) that updates both the chart and underlying summary data.
   - Precision Rupiah `tabular-nums` tooltip with high contrast in both Light and Dark modes.
3. ***Causal Attribution Drivers* Panel (`CausalDriversPanel.tsx`):**
   - Displays top drivers of the latest month's profit change vs prior month (e.g., `"Beban BBM & Transportasi Lapangan: +Rp 6.800.000 (+42,5%)"`, `"Penjualan Rute Banyumas Utara: -Rp 4.200.000 (-11,0%)"`) with thin horizontal proportion bars and the *Economist Agent* *Causal Summary*.
   - Include real action buttons **"Jalankan Diagnostik Ulang di AI Ops"** (navigates to/triggers analysis in `/ai-ops`) and **"Tinjau Rekomendasi Efisiensi"** (navigates to related items in `/approvals`).

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run lint` and `npm run build` in `frontend/`.
- Ensure Recharts uses explicit container height (`ResponsiveContainer` inside fixed-height wrapper to prevent CLS / 0-dimension warnings), all numbers use `tabular-nums`, and all 4 Mandatory UI States are implemented. Report results, then STOP.
```

##### Prompt Phase 5 — Role `QA` (Data Seed, API Contract & Integration QA Engineer)
```text
You are executing **Phase 5 - Role QA (Data Seed, API Contract & Integration QA Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/qa-financial-math-verification`.
2. YOUR EXCLUSIVE ZONE: `backend/tests/**`, `backend/scripts/**`, `frontend/src/mocks/**`.
3. RESTRICTED ZONE: `backend/app/**`, `backend/supabase/migrations/**`, `frontend/src/pages/**`, `frontend/src/components/features/**`.
4. Complete ONLY Phase 5 Role QA, then STOP.

PHASE 5 SPECIFIC TASKS:
Write mathematical accuracy & model resilience tests for Phase 5 in `backend/tests/unit/test_economist_math_and_fallback.py`:
1. **Independent Spreadsheet Accuracy Verification:**
   - Construct a 6-month verified transaction dataset with manually pre-computed values exact to the cent (`Decimal`).
   - Run `analyze_income_expense_trend` and assert `total_income`, `total_expense`, `net_profit`, `growth_rate_pct`, and `top_drivers` ordering match **100% exactly** with zero float rounding error.
2. **Divide-by-Zero & Single-Period Edge Cases:**
   - Test when prior month `net_profit = Decimal("0.00")` or only 1 month of data exists -> verify zero `ZeroDivisionError` and `growth_rate_pct is None`.
3. **Anti-Hallucination & Fallback Test:**
   - Simulate primary Gemini provider throwing timeout / HTTP 503 -> verify LLM client automatically switches to Groq fallback, `used_fallback == True`, `/api/v1/agent/plan` returns a valid response, and policy recommendations are saved to `pending_actions` with status `'WAITING_APPROVAL'` (never mutating `ledger` directly).

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check tests` and `pytest tests/unit` in `backend/` until 100% green. Report results, then STOP.
```

---

### Phase 6: Dynamic What-If Python Sandbox, Live Glass-Box SSE Trace & Final Production Wiring
**Phase 6 Goal:** Complete Core Feature #2 (*What-If Simulator*) and #5 (*Live Glass-Box Reasoning Trace via SSE*), harden the *restricted Python runner* with AST allowlists & 5-second timeout, wire all `frontend/` pages to live `backend/` endpoints, and audit Vercel & Render (512 MB RAM) deployment readiness.

#### 6A. Phase 6 Tasks & Deliverables per Role
- **Role `BE` (`feat/be-whatif-sandbox-and-sse`):**
  - Build **Restricted Python Runner** (`backend/app/tools/sandbox.py`) for *what-if* simulations: strict AST validation (blocking `import os/sys/subprocess/socket/pathlib/shutil`, blocking `__import__`, `open`, `eval`, `exec`, dunder `__*__` attribute access; allowing only `math`, `decimal`, `statistics`, `pandas`, `numpy`), executed in an isolated `subprocess` with empty `env={}`, memory cap, and **hard 5-second timeout**.
  - Build `POST /api/v1/agent/what-if` (supporting both structured parameter simulations and *Economist Agent* natural-language scenario expressions, returning *Baseline vs Projected* comparisons and monthly projections).
  - Build event broker & **Server-Sent Events** endpoint `GET /api/v1/agent/runs/{run_id}/stream` (`text/event-stream`) streaming *real-time* reasoning steps (and replaying `agent_runs.trace_events` for completed runs) without leaking API keys or raw system prompts.
- **Role `DB` (`feat/db-final-indexes-and-security-audit`):**
  - Create migration `backend/supabase/migrations/0006_final_indexes_and_grants_audit.sql`: add *append-only* protection triggers on `public.audit_logs` (blocking `UPDATE` and `DELETE` even if invoked accidentally), audit all foreign key indexes, and finalize ERD notes for the Proposal PDF Appendix.
- **Role `FE` (`feat/fe-ai-ops-sse-and-whatif-simulator`):**
  - Build the competition showcase page **AI Ops Command Center & What-If Simulator (`/ai-ops`)** in `frontend/src/pages/AiOpsPage.tsx`:
    - *Split-Pane Workspace*: Left = Owner diagnostic prompt input + realistic MSME preset prompts + decomposition & recommendation outputs; Right = **Live Glass-Box Reasoning Trace** subscribed to SSE (`EventSource` / fetch stream) showing each agent, tool call, duration, model fallback indicator, and links to generated `pending_actions`.
    - **What-If Scenario Simulator** Tab/Panel: precision controls (*sliders / numeric inputs* in `tabular-nums` for selling price `%`, fuel/logistics cost efficiency `%`, sales volume `%`, or custom scenario) + **Recharts** *Baseline vs What-If Scenario* comparison chart + `"Ajukan Skenario sebagai Draf Kebijakan ke Approval Inbox"` button.
- **Role `QA` (`feat/qa-e2e-wiring-sandbox-and-prod-audit`):**
  - Wire all `frontend/` pages to live `backend/` FastAPI + SSE endpoints (`VITE_DEMO_MODE=false` with graceful offline fallback), write sandbox security tests (`backend/tests/unit/test_sandbox_security.py` verifying blocks on `import os`, file access, infinite loops > 5s), create a lightweight JMeter/smoke test script for `/plan`, `/approve`, and `/what-if`, and run the **Pre-Flight Self-Audit Checklist (Section 5.8)** across the entire repository.

#### 6B. Ready-to-Use AI Prompts — Phase 6

##### Prompt Phase 6 — Role `BE` (Lead Backend & AI Engineer)
```text
You are executing **Phase 6 - Role BE (Lead Backend & AI Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/be-whatif-sandbox-and-sse`.
2. YOUR EXCLUSIVE ZONE: `backend/app/**`.
3. RESTRICTED ZONE: `frontend/**`, `backend/supabase/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 6 Role BE, then STOP.

SANDBOX & SSE SECURITY RULES:
- MUST NOT execute LLM-generated code with `exec()` inside the main FastAPI process.
- MUST NOT leak `GEMINI_API_KEY`, `GROQ_API_KEY`, `DATABASE_URL`, or raw system prompts in SSE events.

PHASE 6 SPECIFIC TASKS:
1. Build **Restricted Python Runner** in `backend/app/tools/sandbox.py` (`execute_analysis_code`):
   - Parse code with Python's `ast` module prior to execution:
     * Reject all `Import` / `ImportFrom` nodes outside the strict allowlist `{"math", "decimal", "statistics"}` (inject financial data as clean JSON via subprocess stdin to stay lightweight under 512 MB RAM without repeatedly importing heavy libraries, or allow `numpy`/`pandas` strictly when needed).
     * Reject dangerous calls (`open`, `eval`, `exec`, `compile`, `__import__`, `getattr`, `setattr`, `globals`, `locals`, `breakpoint`, `input`) and any attribute access starting with double underscores (`__*`).
   - Run inside a Python `subprocess` (`asyncio.create_subprocess_exec`) with flag `-I` (isolated mode), empty environment, JSON input via `stdin`, structured JSON output via `stdout`, and **hard timeout `settings.sandbox_timeout_seconds` (5.0 seconds)** (on timeout, call `process.kill()` and return a clean timeout error).
2. Build **What-If Simulator** endpoint `POST /api/v1/agent/what-if` (`require_roles("owner", "ops_manager", "finance_staff")`):
   - Support structured scenario parameters (e.g., percentage adjustments per revenue/cost category) as well as natural-language *what-if* prompts translated by the *Economist Agent* into calculation scripts executed via `execute_analysis_code`.
   - Return exact `baseline` vs `projected` figures (`income`, `expense`, `net_profit`, `delta_profit`, `delta_pct`), per-period projection breakdown, *Economist Agent* explanation, and option to enqueue `pending_actions` when proposing a new budget target.
3. Build **Glass-Box Reasoning Trace SSE** in `backend/app/features/trace/`:
   - Implement a lightweight in-memory async pub/sub broker per `run_id` that also persists events to `agent_runs.trace_events`.
   - Expose `GET /api/v1/agent/runs/{run_id}/stream` (`StreamingResponse` with `media_type="text/event-stream"`, supporting Bearer header or verified short-lived stream ticket / query token for `EventSource`): stream events matching Section 3 SSE format (`step_started`, `tool_called`, `tool_result`, `self_heal_retry`, `pending_action_created`, `fallback_triggered`, `run_completed`) until completion.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `ruff check app` and manually test `execute_analysis_code` against valid code, `import os`, and `while True: pass` (MUST terminate in <= 5 seconds). Report results, then STOP.
```

##### Prompt Phase 6 — Role `DB` (Database, RLS & Atomic RPC Engineer)
```text
You are executing **Phase 6 - Role DB (Database, RLS & Atomic RPC Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/db-final-indexes-and-security-audit`.
2. YOUR EXCLUSIVE ZONE: `backend/supabase/migrations/**`, `docs/erd_notes.md`.
3. RESTRICTED ZONE: `frontend/**`, `backend/app/**`, `backend/scripts/**`, `backend/tests/**`.
4. Complete ONLY Phase 6 Role DB, then STOP.

PHASE 6 SPECIFIC TASKS:
1. Create closing migration `backend/supabase/migrations/0006_final_indexes_and_grants_audit.sql`:
   - Add a `BEFORE UPDATE OR DELETE ON public.audit_logs` trigger that unconditionally executes `RAISE EXCEPTION 'audit_logs bersifat immutable (append-only)'`, preventing tampering or deletion of MSME governance audit trails.
   - Add a `BEFORE UPDATE OR DELETE ON public.ledger` trigger rejecting mutation/deletion of approved general ledger entries (accounting corrections MUST only occur via new reversing journal entries through the approval gate).
   - Audit and add indexes on all unindexed foreign keys (`transactions(uploaded_by)`, `pending_actions(target_transaction_id)`, `pending_actions(reviewed_by)`, `audit_logs(action_id)`, `agent_runs(requested_by, created_at DESC)`) for optimal query performance on Supabase Free Tier.
2. Complete `docs/erd_notes.md` with a full Mermaid `erDiagram` of all final PERLICA tables so the team can render and export it directly into the Technical Proposal Appendix.

MANDATORY VERIFICATION BEFORE STOPPING:
- Verify sequential consistency across all migrations `0001` through `0006` and Mermaid `erDiagram` syntax validity. Report results, then STOP.
```

##### Prompt Phase 6 — Role `FE` (Frontend Engineer)
```text
Use antislop during for this session.

You are executing **Phase 6 - Role FE (Frontend Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/fe-ai-ops-sse-and-whatif-simulator`.
2. YOUR EXCLUSIVE ZONE: `frontend/src/pages/**`, `frontend/src/components/features/**`, `frontend/src/hooks/**`.
3. RESTRICTED ZONE: `backend/**`, `frontend/src/components/ui/**`, `frontend/src/components/shared/**`, `frontend/src/mocks/**`, `frontend/src/types/contracts.ts`.
4. Complete ONLY Phase 6 Role FE, then STOP.

PHASE 6 SPECIFIC TASKS:
Build the competition showcase page **AI Ops Command Center & What-If Simulator (`/ai-ops`)** in `frontend/src/pages/AiOpsPage.tsx` and `frontend/src/components/features/ai-ops/`:
1. **Tab 1 — AI Ops Command Center & Live Glass-Box Reasoning Trace (Split Pane):**
   - **Left Pane (Instructions & Diagnostic Output):**
     * Owner instruction textarea with explicit `<label>` and 3 contextual MSME *Quick Prompt* buttons (e.g., `"Analisis tren 6 bulan terakhir & cari penyebab laba Desember turun"`, `"Identifikasi pos pengeluaran paling boros kuartal ini & ajukan efisiensi"`, `"Periksa transaksi belum terverifikasi dan susun draf buku besar"`).
     * Structured results display: sub-task decomposition, exact numeric summary (`tabular-nums`), causal explanation (*Economist Agent*), and draft recommendation cards (*Business Advisor Agent*) linking directly to `/approvals`.
   - **Right Pane (`GlassBoxTracePanel.tsx` — Live SSE):**
     * Create hook `useAgentTraceStream.ts` subscribing to SSE `GET /api/v1/agent/runs/{run_id}/stream` (plus staged mock streaming playback in offline demo mode).
     * Render a real-time step-by-step timeline: sequence number, agent badge (`data_engineer`, `economist`, `business_advisor`), invoked *tool* name (`font-mono text-xs`), timestamp, warning badges for *Self-Healing Retry* or *Groq Fallback*, and final status. Styling MUST remain clean on `bg-zinc-50/80` (MUST NOT use fake black/neon-green hacker terminal styling).
2. **Tab 2 — What-If Scenario Simulator (`WhatIfSimulatorPanel.tsx`):**
   - Precision parameter controls with labels and `font-mono tabular-nums` readouts:
     * Fuel & Logistics Cost Adjustment (`-30%` to `+30%`)
     * Wholesale Selling Price Adjustment (`-20%` to `+20%`)
     * Sales Volume Change (`-30%` to `+30%`)
     * Optional custom scenario prompt input + **"Hitung Simulasi Kode Python"** and **"Reset Parameter"** buttons.
   - Side-by-side comparison cards: *Baseline Net Profit*, *Projected What-If Net Profit*, and *Rupiah & Percentage Impact Delta* (`tabular-nums`).
   - Clean, high-contrast **Recharts** *Baseline vs What-If Projection* chart supporting both Light and Dark modes, plus **"Ajukan Skenario sebagai Draf Kebijakan ke Approval Inbox"** button.

MANDATORY VERIFICATION BEFORE STOPPING:
- Run `npm run lint` and `npm run build` in `frontend/`.
- Test all keyboard interactions, verify running indicator animations respect `prefers-reduced-motion`, zero `transition-all`, zero emojis/em dashes, and responsive behavior from mobile to wide desktop. Report results, then STOP.
```

##### Prompt Phase 6 — Role `QA` (Data Seed, API Contract & Integration QA Engineer)
```text
Use antislop during for this session.

You are executing **Phase 6 - Role QA (Data Seed, API Contract & Integration QA Engineer)** for **PERLICA**.

HARD RULES & FOLDER BOUNDARIES:
1. Pull the latest `main`, then create branch `feat/qa-e2e-wiring-sandbox-and-prod-audit`.
2. YOUR EXCLUSIVE ZONE: `backend/tests/**`, `backend/scripts/**`, `frontend/src/lib/**`, `docs/contracts/**`. (Specifically for this final integration wiring stage, you are permitted to update endpoint calls in `frontend/src/lib/apiClient.ts` so they align 100% with FastAPI responses.)
3. RESTRICTED ZONE: `backend/supabase/migrations/**`.
4. Complete ONLY Phase 6 Role QA, then STOP.

PHASE 6 SPECIFIC TASKS:
1. **Restricted Python Sandbox Security Tests (`backend/tests/unit/test_sandbox_security.py`):**
   - Verify malicious code is deterministically rejected: `import os`, `import subprocess`, `import socket`, `__import__('os')`, `open('/etc/passwd')`, `().__class__.__bases__`, and `eval('1+1')`.
   - Verify timeout enforcement: execute `while True: pass` and assert termination within `<= 5.5` seconds with a safe timeout error without crashing the FastAPI worker.
   - Verify legitimate `Decimal` / *what-if* calculation scripts return accurate JSON numbers.
2. **SSE Streaming & Secret Leak Tests (`backend/tests/unit/test_sse_trace_safety.py`):**
   - Verify every SSE event on `/api/v1/agent/runs/{run_id}/stream` conforms to the `AgentTraceEvent` contract and assert secret values from `Settings` (e.g., dummy API keys) NEVER appear in the stream payload.
3. **End-to-End Smoke Test & Lightweight Load Script (`backend/scripts/smoke_test_e2e.py`):**
   - Execute the complete judge demo scenario end-to-end against the local server: Login all 4 roles -> `field_staff` uploads `01_rekap_lapangan_kotor.csv` -> verify *self-healing* & confirm `field_staff` is blocked from `/approve` -> `ops_manager` clarifies ambiguous transaction (saving to `episodic_memory`) -> `owner` runs `/agent/plan` & `/agent/what-if` -> `owner` approves journal & verifies `ledger` balance + `audit_logs`.
4. **Final Anti-AI Slop & Build Audit:**
   - Scan all of `frontend/src/` against the **Pre-Flight Self-Audit Checklist (Section 5.8)**: verify 0 banned colors (`indigo/purple/violet`), 0 JSX emojis, 0 `transition-all`, 0 `any` types, `tabular-nums` on all monetary values, then run `npm run lint` & `npm run build` in `frontend/` and `ruff check .` & `pytest` in `backend/`.
   - Document deployment readiness audit results (Vercel + Render 512 MB RAM) in `docs/contracts/release_readiness_report.md`.

MANDATORY VERIFICATION BEFORE STOPPING:
- Verify all build, lint, and test commands in both `backend/` and `frontend/` pass 100% green. Report audit summary, then STOP.
```

---

## 10. Competition Readiness & Submission Checklist (Target: January 6, 2027)

- [ ] **Acceptance Check 1 (Self-Healing):** Messy field CSV is automatically cleaned (max 3 retries), and rows lacking clear amounts/categories are held as `ambiguous` with zero fabricated numbers.
- [ ] **Acceptance Check 2 (Idempotent Approval):** Clicking/sending `POST /api/v1/agent/approve/{id}` twice for the same action posts the journal to `ledger` exactly once (`409 Conflict` on the second call).
- [ ] **Acceptance Check 3 (RBAC Enforcement):** `field_staff` and `finance_staff` accounts are rejected (`403 Forbidden`) when attempting to approve/reject actions; `field_staff` cannot view `ledger`.
- [ ] **Acceptance Check 4 (Balanced Double-Entry & Immutable Audit):** Every `journal_id` in `ledger` satisfies `Total Debit == Total Kredit` and has a corresponding immutable entry in `audit_logs`.
- [ ] **Acceptance Check 5 (Zero-Hallucination Math):** Total income, expense, net profit, and percentage changes on `/overview` & `/ai-ops` match manual calculations on the control CSV file 100%.
- [ ] **Acceptance Check 6 (Episodic Memory):** Transaction keywords clarified by `owner`/`ops_manager` map automatically on subsequent uploads without re-asking the same question.
- [ ] **Acceptance Check 7 (Model Resilience):** When Gemini calls fail or are disabled, Groq fallback automatically takes over and the live demo scenario completes smoothly.
- [ ] **Deployment & Deliverables:** Frontend live on Vercel, Backend live on Render (warmed up before judging), ERD & 5 real application screenshots inserted into the Proposal PDF Appendix replacing all placeholders.
