# PERLICA — ERD Notes & Database Schema Migration (Phase 1)

## 1. Fixes from Legacy Schema (`init.sql` MySQL -> `0001_init_perlica_schema.sql` PostgreSQL 15+)

| # | Issue in Legacy `init.sql` | Fix in `0001_init_perlica_schema.sql` |
| :- | :--- | :--- |
| 1 | Used MySQL syntax (backticks `` ` ``, inline `enum(...)`, inline `COMMENT '...'`) which fails on Supabase PostgreSQL. | Rewritten completely for PostgreSQL 15+ using `CHECK` constraints and standard `COMMENT ON TABLE/COLUMN` statements. |
| 2 | `ledger.transaction_id` had a `UNIQUE` constraint, preventing a single transaction from having both Debit and Credit lines. | Removed `UNIQUE` from `transaction_id`; added `journal_id`, `line_no`, `account_code`, and `UNIQUE (journal_id, line_no)` to support proper double-entry bookkeeping. |
| 3 | `transactions.amount` and `transaction_date` were `NOT NULL` with no `raw_data` column, so incomplete or malformed raw rows could not be stored prior to self-healing. | Added `upload_batch_id`, `row_number`, `raw_data jsonb NOT NULL`, `duplicate_of`, and made `transaction_date`/`transaction_type`/`amount` nullable exclusively for `raw`, `ambiguous`, `duplicate`, or `rejected` rows (enforced via `transactions_clean_fields_chk`). |
| 4 | Standalone `users` table and `social_account` table storing `provider_token`, duplicating Supabase Auth. | Dropped `social_account`; `public.users.id` now references `auth.users(id) ON DELETE CASCADE` and syncs automatically via the `on_auth_user_created` trigger. |
| 5 | No RBAC structure to separate upload permissions, ledger read access, and approval authority. | Added `public.roles` (`owner`, `ops_manager`, `finance_staff`, `field_staff`) and `public.user_roles`, assigning `'field_staff'` as the default role for new users. |
| 6 | Unique index on `episodic_memory (keyword, assigned_category)` still allowed the same keyword to map to multiple different categories. | Replaced with a case-insensitive expression `UNIQUE INDEX` on `lower(trim(keyword))` so each keyword maps to a single canonical category. |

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

## 3. Upcoming Migration Notes (Role DB)
- **Phase 2 (`0002_rls_and_rbac_helpers.sql`):** Enable Row Level Security (RLS) across all tables and add `current_user_roles()` / `has_any_role()` helper functions.
- **Phase 3 (`0003_upload_batches_and_memory_lookup.sql`):** Add `public.upload_batches` (referenced by `transactions.upload_batch_id`) and the `match_episodic_category()` lookup function.
- **Phase 4 (`0004_atomic_approval_functions.sql`):** Add atomic PL/pgSQL functions `approve_action()` (enforcing `FOR UPDATE` row locking and exact `SUM(debit) = SUM(credit)` journal balance) and `reject_action()`.
