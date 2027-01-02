# PERLICA — Final ERD, PostgreSQL Migration Chain & Governance Notes

## 1. Fixes Applied from Legacy `init.sql` (MySQL -> PostgreSQL 15+)

| # | Issue in Legacy `init.sql` | Fix in PERLICA PostgreSQL Migrations (`0001` – `0007`) |
| :- | :--- | :--- |
| 1 | Used MySQL syntax (backticks, inline `enum(...)`, inline `COMMENT '...'`) that fails on Supabase PostgreSQL. | Rewritten cleanly for PostgreSQL 15+ using `CHECK` constraints and standard `COMMENT ON TABLE/COLUMN`. |
| 2 | `ledger.transaction_id` had a `UNIQUE` constraint, preventing a single transaction from having both debit and credit lines. | Dropped `UNIQUE` on `transaction_id`; added `journal_id`, `line_no`, `account_code`, and `UNIQUE (journal_id, line_no)` to support true double-entry bookkeeping. |
| 3 | `transactions.amount` and `transaction_date` were `NOT NULL` with no `raw_data` column, preventing incomplete raw rows from being stored before self-healing. | Added `upload_batch_id` (FK to `upload_batches`), `row_number`, `raw_data jsonb NOT NULL`, and `duplicate_of`; made `transaction_date`, `transaction_type`, and `amount` nullable only for `raw`, `ambiguous`, `duplicate`, or `rejected` rows via `transactions_clean_fields_chk`. |
| 4 | Standalone `users` and `social_account` tables duplicated Supabase Auth and stored provider tokens. | Removed `social_account`; linked `public.users.id` directly to `auth.users(id) ON DELETE CASCADE` via `on_auth_user_created` (which syncs `public.users` without auto-assigning a role on OAuth signup so access waits for owner approval). |
| 5 | No RBAC model, no RLS, and non-atomic approval logic vulnerable to race-condition double-posting. | Added `roles`/`user_roles`, enforced RLS across every table, added `approve_action` & `reject_action` PL/pgSQL atomic RPCs (`FOR UPDATE` + `SUM(debit) = SUM(credit)`), and locked `ledger` & `audit_logs` as append-only immutable tables. |
| 6 | Unique index on `episodic_memory (keyword, assigned_category)` allowed the same keyword to map to multiple categories. | Replaced with a case-insensitive expression unique index on `lower(trim(keyword))` plus literal longest-match lookup via `match_episodic_category()`. |

---

## 2. Sequential Migration Catalog (`0001` – `0007`)

| Order | Migration File | Purpose & Key Objects |
| :-: | :--- | :--- |
| `00` | `supabase/local/00_supabase_shim.sql` | *(Local Docker/testing only)* Reproduces `anon`, `authenticated`, `service_role`, `auth.users`, and `auth.uid()`. |
| `0001` | `0001_init_perlica_schema.sql` | Core tables (`users`, `roles`, `user_roles`, `transactions`, `ledger`, `cashflow_insights`, `pending_actions`, `episodic_memory`, `audit_logs`), 4 RBAC role seeds, and core indexes. |
| `0002` | `0002_ai_providers.sql` | Multi-AI provider registry (`public.ai_providers`) with AES-256-GCM encrypted API keys, HMAC-SHA256 fingerprints, cooldown tracking, and `service_role`-only RLS. |
| `0003` | `0003_rls_and_rbac_helpers.sql` | `current_user_roles()` & `has_any_role(text[])` `SECURITY DEFINER` helpers and strict Row Level Security policies across core tables. |
| `0004` | `0004_upload_batches_and_memory_lookup.sql` | `public.upload_batches` table + RLS, `transactions.upload_batch_id` FK, `(transaction_date, amount)` deduplication index, and `match_episodic_category(text)`. |
| `0005` | `0005_atomic_approval_and_no_auto_role.sql` | Updates `handle_new_auth_user()` to sync `public.users` without auto-assigning a role on OAuth signup; adds `service_role`-only atomic PL/pgSQL RPCs `approve_action` & `reject_action`. |
| `0006` | `0006_cashflow_summary_and_agent_runs.sql` | `public.v_monthly_category_totals` view (`security_invoker = true` for low-RAM aggregation) and `public.agent_runs` durable Glass-Box SSE trace table + RLS. |
| `0007` | `0007_immutable_audit_and_ledger_triggers.sql` | Append-only `BEFORE UPDATE OR DELETE` triggers protecting `public.audit_logs` and `public.ledger` from post-approval tampering, plus supporting FK indexes. |

---

## 3. Complete Entity Relationship Diagram (Final — Ready for Proposal PDF Export)

```mermaid
erDiagram
    AUTH_USERS ||--|| USERS : "on_auth_user_created"
    USERS ||--o{ USER_ROLES : "assigned"
    ROLES ||--o{ USER_ROLES : "defines"
    USERS ||--o{ AI_PROVIDERS : "configures"
    USERS ||--o{ UPLOAD_BATCHES : "initiates"
    UPLOAD_BATCHES ||--o{ TRANSACTIONS : "contains"
    USERS ||--o{ TRANSACTIONS : "uploads"
    TRANSACTIONS ||--o{ TRANSACTIONS : "duplicate_of"
    TRANSACTIONS ||--o{ LEDGER : "posts balanced lines"
    USERS ||--o{ LEDGER : "approves"
    TRANSACTIONS ||--o{ PENDING_ACTIONS : "targets"
    USERS ||--o{ PENDING_ACTIONS : "reviews"
    PENDING_ACTIONS ||--o{ EPISODIC_MEMORY : "learns rule from"
    USERS ||--o{ EPISODIC_MEMORY : "confirms"
    PENDING_ACTIONS ||--o{ AUDIT_LOGS : "records decision"
    USERS ||--o{ AUDIT_LOGS : "human actor"
    USERS ||--o{ AGENT_RUNS : "requests"

    USERS {
        uuid id PK "FK auth.users(id)"
        varchar full_name
        varchar email UK
        timestamptz created_at
        timestamptz updated_at
    }
    ROLES {
        varchar code PK "owner | ops_manager | finance_staff | field_staff"
        text description
    }
    USER_ROLES {
        uuid user_id PK,FK
        varchar role_code PK,FK
        timestamptz assigned_at
    }
    AI_PROVIDERS {
        uuid id PK
        text slug UK
        text provider_type "gemini | groq | openai_compatible"
        text model_name
        text api_key_encrypted
        integer priority
        boolean is_enabled
        text status
        uuid updated_by FK
    }
    UPLOAD_BATCHES {
        uuid id PK
        uuid uploaded_by FK
        varchar source_file
        integer total_rows
        integer cleaned_rows
        integer ambiguous_rows
        integer duplicate_rows
        smallint heal_retry_count "0..3"
        varchar status
    }
    TRANSACTIONS {
        uuid id PK
        uuid uploaded_by FK
        uuid upload_batch_id FK
        jsonb raw_data
        date transaction_date
        varchar transaction_type "income | expense"
        varchar category
        text description
        text raw_amount
        numeric amount
        uuid duplicate_of FK
        varchar validation_status "raw | cleaned | ambiguous | duplicate | verified | rejected"
    }
    LEDGER {
        uuid id PK
        uuid journal_id "UK with line_no"
        smallint line_no
        uuid transaction_id FK
        date entry_date
        varchar account_code
        varchar account_name
        varchar entry_type "debit | credit"
        numeric amount
        uuid approved_by FK
    }
    CASHFLOW_INSIGHTS {
        uuid id PK
        varchar period_label UK
        date start_date
        date end_date
        numeric total_income
        numeric total_expense
        numeric net_profit
        numeric growth_rate_pct
        varchar trend_status "growth | downturn | stable"
        jsonb top_drivers
        text causal_summary
    }
    PENDING_ACTIONS {
        uuid id PK
        uuid run_id
        varchar action_type "approve_ledger | clarify_transaction | adjust_budget | policy_recommendation"
        uuid target_transaction_id FK
        jsonb payload
        text reasoning
        varchar status "WAITING_APPROVAL | EXECUTED | REJECTED"
        varchar requested_by_agent
        uuid reviewed_by FK
    }
    EPISODIC_MEMORY {
        uuid id PK
        varchar keyword "UK lower(trim(keyword))"
        varchar assigned_category
        varchar default_account_code
        uuid source_action_id FK
        uuid created_by FK
    }
    AUDIT_LOGS {
        uuid id PK
        uuid action_id FK
        varchar actor_type "human | ai_agent"
        uuid actor_id FK
        varchar agent_name
        varchar event_name
        jsonb details
        timestamptz created_at
    }
    AGENT_RUNS {
        uuid id PK
        uuid requested_by FK
        varchar run_type "upload_heal | diagnostic_plan | what_if"
        varchar status "running | completed | failed"
        varchar model_used
        boolean used_fallback
        jsonb trace_events
    }
```

---

## 4. Final Row Level Security (RLS), Views & RPC Governance Matrix

### Database Functions & Views
- `public.current_user_roles() RETURNS text[]` (`SECURITY DEFINER`, `SET search_path = public`)
- `public.has_any_role(allowed text[]) RETURNS boolean` (`SECURITY DEFINER`, `SET search_path = public`)
- `public.match_episodic_category(p_description text) RETURNS varchar(100)` (`SECURITY DEFINER`, literal longest-keyword match)
- `public.approve_action(p_action_id uuid, p_reviewer_id uuid, p_resolution jsonb)` (`service_role` EXECUTE only; locks `pending_actions FOR UPDATE`, enforces `owner`/`ops_manager` role and `SUM(debit) = SUM(credit)`, posts `ledger` / `episodic_memory`, and records `audit_logs` atomically)
- `public.reject_action(p_action_id uuid, p_reviewer_id uuid, p_reason text)` (`service_role` EXECUTE only; atomic rejection + `audit_logs`)
- `public.v_monthly_category_totals` (`WITH (security_invoker = true)` — respects caller's `transactions` RLS)
- `public.prevent_audit_log_mutation()` & `public.prevent_ledger_mutation()` (append-only immutability triggers blocking `UPDATE` and `DELETE`)

### Table-Level Access Matrix

| Object | `owner` | `ops_manager` | `finance_staff` | `field_staff` | Unassigned / `anon` | `service_role` (Backend / Atomic RPC) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `public.users` | `SELECT` all | `SELECT` all | `SELECT` own | `SELECT` own | `SELECT` own *(if authenticated)* | Full (`BYPASSRLS`) |
| `public.roles` | `SELECT` all | `SELECT` all | `SELECT` all | `SELECT` all | `SELECT` *(if authenticated)* | Full (`BYPASSRLS`) |
| `public.user_roles` | `SELECT` all | `SELECT` all | `SELECT` own | `SELECT` own | `SELECT` own *(empty until assigned)* | Full (`BYPASSRLS`) |
| `public.upload_batches` | `SELECT` all, `INSERT` own | `SELECT` all, `INSERT` own | `SELECT` all, `INSERT` own | `SELECT` **own only**, `INSERT` own | Denied | Full (`BYPASSRLS`) |
| `public.transactions` | `SELECT` all, `INSERT` own | `SELECT` all, `INSERT` own | `SELECT` all, `INSERT` own | `SELECT` **own only**, `INSERT` own | Denied | Full (`BYPASSRLS`) |
| `public.v_monthly_category_totals` | `SELECT` all | `SELECT` all | `SELECT` all | `SELECT` **own only** | Denied | Full (`BYPASSRLS`) |
| `public.ledger` *(append-only)* | `SELECT` all | `SELECT` all | `SELECT` all | **Denied** | Denied | `SELECT` & `INSERT` *(UPDATE/DELETE blocked by trigger)* |
| `public.cashflow_insights` | `SELECT` all | `SELECT` all | `SELECT` all | **Denied** | Denied | Full (`BYPASSRLS`) |
| `public.pending_actions` | `SELECT` all | `SELECT` all | `SELECT` all *(read-only)* | **Denied** | Denied | Full (`BYPASSRLS`) |
| `public.episodic_memory` | `SELECT` all | `SELECT` all | `SELECT` all *(read-only)* | **Denied** | Denied | Full (`BYPASSRLS`) |
| `public.audit_logs` *(append-only)* | `SELECT` all | `SELECT` all | `SELECT` all *(read-only)* | **Denied** | Denied | `SELECT` & `INSERT` *(UPDATE/DELETE blocked by trigger)* |
| `public.agent_runs` | `SELECT` all | `SELECT` all | `SELECT` all | `SELECT` **own only** | Denied | Full (`BYPASSRLS`) |
| `public.ai_providers` | Denied via direct SQL *(API owner-only)* | Denied via direct SQL | Denied via direct SQL | Denied via direct SQL | Denied | Full (`BYPASSRLS`) |
