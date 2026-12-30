# PERLICA — ERD & Database Schema Migration Notes (Phase 1)

## 1. Fixes Applied from Legacy `init.sql` (MySQL -> `0001_init_perlica_schema.sql` PostgreSQL 15+)

| # | Issue in Legacy `init.sql` | Fix in `0001_init_perlica_schema.sql` |
| :- | :--- | :--- |
| 1 | Used MySQL syntax (backticks, inline `enum(...)`, inline `COMMENT '...'`) that fails on Supabase PostgreSQL. | Rewritten cleanly for PostgreSQL 15+ using `CHECK` constraints and standard `COMMENT ON TABLE/COLUMN`. |
| 2 | `ledger.transaction_id` had a `UNIQUE` constraint, preventing a single transaction from having both debit and credit lines. | Dropped `UNIQUE` on `transaction_id`; added `journal_id`, `line_no`, `account_code`, and `UNIQUE (journal_id, line_no)` to support true double-entry bookkeeping. |
| 3 | `transactions.amount` and `transaction_date` were `NOT NULL` with no `raw_data` column, preventing incomplete raw rows from being stored before self-healing. | Added `upload_batch_id`, `row_number`, `raw_data jsonb NOT NULL`, and `duplicate_of`; made `transaction_date`, `transaction_type`, and `amount` nullable only for `raw`, `ambiguous`, `duplicate`, or `rejected` rows via `transactions_clean_fields_chk`. |
| 4 | Standalone `users` and `social_account` tables duplicated Supabase Auth and stored provider tokens. | Removed `social_account`; linked `public.users.id` directly to `auth.users(id) ON DELETE CASCADE` with the `on_auth_user_created` sync trigger. |
| 5 | No RBAC model existed to separate upload rights, ledger visibility, and approval authority. | Added `public.roles` (`owner`, `ops_manager`, `finance_staff`, `field_staff`) and `public.user_roles`, assigning `'field_staff'` by default to newly created users. |
| 6 | Unique index on `episodic_memory (keyword, assigned_category)` still allowed the same keyword to map to multiple different categories. | Replaced with a case-insensitive expression unique index on `lower(trim(keyword))` so each keyword maps to one canonical category. |

## 2. Entity Relationship Summary (Phase 1 ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| USERS : "sync via trigger"
    USERS ||--o{ USER_ROLES : "has"
    ROLES ||--o{ USER_ROLES : "assigned"
    USERS ||--o{ TRANSACTIONS : "uploads"
    TRANSACTIONS ||--o{ TRANSACTIONS : "duplicate_of"
    TRANSACTIONS ||--o{ LEDGER : "generates debit/credit lines"
    USERS ||--o{ LEDGER : "approves"
    TRANSACTIONS ||--o{ PENDING_ACTIONS : "targets"
    USERS ||--o{ PENDING_ACTIONS : "reviews"
    PENDING_ACTIONS ||--o{ EPISODIC_MEMORY : "creates rule from"
    USERS ||--o{ EPISODIC_MEMORY : "confirms"
    PENDING_ACTIONS ||--o{ AUDIT_LOGS : "logged in"
    USERS ||--o{ AUDIT_LOGS : "human actor"
```

## 3. Planned Upcoming Migrations (Role DB)
- **Phase 2 (`0002_rls_and_rbac_helpers.sql`):** Enable Row Level Security (RLS) across all tables and add `current_user_roles()` and `has_any_role()` helper functions.
- **Phase 3 (`0003_upload_batches_and_memory_lookup.sql`):** Add `public.upload_batches` (referenced by `transactions.upload_batch_id`) and the `match_episodic_category()` lookup function.
- **Phase 4 (`0004_atomic_approval_functions.sql`):** Add atomic PL/pgSQL functions `approve_action()` (with `FOR UPDATE` row locking and `SUM(debit) = SUM(credit)` balance enforcement) and `reject_action()`.
