# PERLICA — Catatan ERD & Migrasi Skema Database (Phase 1)

## 1. Perbaikan dari Skema Lama (`init.sql` MySQL -> `0001_init_perlica_schema.sql` PostgreSQL 15+)

| # | Masalah pada `init.sql` Lama | Perbaikan di `0001_init_perlica_schema.sql` |
| :- | :--- | :--- |
| 1 | Menggunakan sintaks MySQL (backtick `` ` ``, inline `enum(...)`, inline `COMMENT '...'`) sehingga gagal di Supabase PostgreSQL. | Ditulis ulang penuh ke PostgreSQL 15+ menggunakan `CHECK` constraints dan `COMMENT ON TABLE/COLUMN`. |
| 2 | `ledger.transaction_id` memiliki constraint `UNIQUE`, sehingga satu transaksi tidak bisa memiliki baris Debit dan Kredit sekaligus. | Constraint `UNIQUE` pada `transaction_id` dihapus; ditambahkan `journal_id`, `line_no`, `account_code`, dan `UNIQUE (journal_id, line_no)` untuk *double-entry bookkeeping*. |
| 3 | `transactions.amount` dan `transaction_date` bersifat `NOT NULL` tanpa kolom `raw_data`, sehingga baris mentah yang rusak/kosong tidak dapat disimpan sebelum *self-healing*. | Ditambahkan `upload_batch_id`, `row_number`, `raw_data jsonb NOT NULL`, `duplicate_of`, serta `transaction_date`/`transaction_type`/`amount` dibuat nullable khusus untuk status `raw`, `ambiguous`, `duplicate`, atau `rejected` (dijaga dengan `transactions_clean_fields_chk`). |
| 4 | Tabel `users` berdiri sendiri dan terdapat `social_account` yang menyimpan `provider_token`, menduplikasi Supabase Auth. | Tabel `social_account` dihapus; `public.users.id` merujuk langsung ke `auth.users(id) ON DELETE CASCADE` dengan trigger `on_auth_user_created`. |
| 5 | Belum ada struktur RBAC untuk membedakan hak unggah, baca buku besar, dan hak persetujuan. | Ditambahkan `public.roles` (`owner`, `ops_manager`, `finance_staff`, `field_staff`) dan `public.user_roles`, dengan role default `'field_staff'` pada user baru. |
| 6 | Indeks unik `episodic_memory (keyword, assigned_category)` masih memungkinkan satu kata kunci dipetakan ke dua kategori berbeda. | Diganti menjadi `UNIQUE INDEX` berbasis ekspresi `lower(trim(keyword))` sehingga 1 kata kunci hanya memiliki 1 kategori kanonik. |

## 2. Ringkasan Relasi Entitas (ERD Phase 1)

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

## 3. Catatan Pengembangan Phase Berikutnya (Role DB)
- **Phase 2 (`0002_rls_and_rbac_helpers.sql`):** Mengaktifkan Row Level Security (RLS) di seluruh tabel serta fungsi helper `current_user_roles()` dan `has_any_role()`.
- **Phase 3 (`0003_upload_batches_and_memory_lookup.sql`):** Menambahkan tabel `public.upload_batches` (FK dari `transactions.upload_batch_id`) dan fungsi lookup `match_episodic_category()`.
- **Phase 4 (`0004_atomic_approval_functions.sql`):** Menambahkan fungsi PL/pgSQL atomik `approve_action()` (termasuk validasi keseimbangan `SUM(debit) = SUM(credit)` dan `FOR UPDATE`) serta `reject_action()`.
