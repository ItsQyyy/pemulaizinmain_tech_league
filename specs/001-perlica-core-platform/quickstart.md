# Quickstart Validation Guide: PERLICA Core Platform

**Feature**: `001-perlica-core-platform`  
**References**: [data-model.md](./data-model.md) · [contracts/api-and-sse.md](./contracts/api-and-sse.md) · `PRD_PERLICA.md`

---

## 1. Prerequisites

- Python `3.12+` with `uv` (or `pip` inside a virtual environment)
- Node.js `20+` and `npm`
- Docker Desktop (for local PostgreSQL 15+ on port `54329`) or a Supabase Cloud project
- Optional for live LLM calls: `GEMINI_API_KEY` and `GROQ_API_KEY` (unit tests and offline demo mode work without keys)

---

## 2. Local Environment Setup

### 2.1. Start Local PostgreSQL & Apply Migrations (`0001`–`0006`)
```powershell
cd backend
docker compose -f docker-compose.local.yml up -d
```
Verify that `00_supabase_shim.sql` and migrations `0001_init_perlica_schema.sql` through `0006_final_indexes_and_grants_audit.sql` execute cleanly with zero errors.

### 2.2. Seed Users & 6-Month Synthetic MSME Dataset
```powershell
cd backend
uv sync --extra dev
uv run python scripts/seed_users.py
uv run python scripts/seed_demo.py
```
Expected seeded personas (`UD Berkah Jaya Distribusi`, July–December 2026):
- `owner`: H. Budi Santoso (`budi.owner@berkahjaya.id`)
- `ops_manager`: Rina Kartika (`rina.ops@berkahjaya.id`)
- `finance_staff`: Sari Rahmawati (`sari.finance@berkahjaya.id`)
- `field_staff`: Dimas Pratama (`dimas.field@berkahjaya.id`)

`seed_users.py` outputs HS256 JWT tokens for all 4 roles for immediate Swagger UI (`/docs`) and integration testing.

### 2.3. Start Backend & Frontend Servers
```powershell
# Terminal 1 — Backend (FastAPI on :8000)
cd backend
uv run uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend (Vite on :5173)
cd frontend
npm install
npm run dev
```

---

## 3. End-to-End Validation Scenarios

1. **Self-Healing Cleaning (`01_rekap_lapangan_kotor.csv`):**
   - Sign in as `field_staff` (`Dimas Pratama`), upload `backend/scripts/sample_data/01_rekap_lapangan_kotor.csv` containing mixed Indonesian literals (`"Rp 2.450.000"`, `"350rb"`, `"1,2 jt"`, `"28/12/2026"`, `"28 Des 2026"`, duplicates, `"Transfer Pak Slamet"`, `"Biaya tak terduga rute timur"`, and 1 blank-amount row).
   - **Expected:** Valid rows normalized cleanly (<= 3 retries), duplicates flagged, blank/ambiguous rows held as `ambiguous` with zero fabricated numbers, and `field_staff` blocked (`403`) from `/api/v1/ledger` and `/api/v1/agent/approve/{id}`.
2. **HITL Clarification & Episodic Memory Reuse:**
   - Sign in as `ops_manager` (`Rina Kartika`), open `/approvals`, clarify `"Toko Makmur"` -> `"Penjualan Grosir"` with `"Simpan kata kunci ke Episodic Memory untuk unggahan berikutnya"` checked.
   - Upload a new row `"Setoran Toko Makmur Minggu 4"`.
   - **Expected:** Automatically categorized as `"Penjualan Grosir"` without creating a repeat `clarify_transaction` action.
3. **Atomic Idempotent Approval & Balanced Ledger:**
   - Sign in as `owner` (`H. Budi Santoso`), send two parallel `POST /api/v1/agent/approve/{action_id}` calls for a balanced journal draft.
   - **Expected:** Exactly one returns `200` and posts balanced Debit/Credit rows to `ledger` + `ACTION_APPROVED` to `audit_logs`; the second returns `409 Conflict` (`Action already processed`). An unbalanced draft fails with `422` and writes 0 rows.
4. **Causal Growth/Downturn Diagnostics & Model Fallback:**
   - Trigger `POST /api/v1/agent/plan` with `"Analisis tren pemasukan dan pengeluaran 6 bulan terakhir, temukan penyebab penurunan laba bulan ini, dan siapkan opsi efisiensi"`.
   - **Expected:** Exact `Decimal` figures match `02_transaksi_bersih_desember.csv` / spreadsheet control to Rp 0.01, December downturn drivers are ranked accurately, policy recommendations stage in `pending_actions`, and disabling Gemini triggers Groq fallback with `used_fallback = true`.
5. **What-If Sandbox & Live SSE Glass-Box Trace:**
   - Run `POST /api/v1/agent/what-if` and subscribe to `GET /api/v1/agent/runs/{run_id}/stream`.
   - **Expected:** Ordered trace events stream with zero secret leakage; `import os`, `open('/etc/passwd')`, and `while True: pass` are rejected/killed within `<= 5.5` seconds.

---

## 4. Mandatory Quality & Verification Gates

```powershell
# Backend / DB / QA-Backend Gate
cd backend
ruff check .
pytest tests/unit
# With local Postgres running:
pytest tests/integration
uv run python scripts/smoke_test_e2e.py

# Frontend / QA-UI Gate
cd frontend
npm run lint
npm run build
```
In addition, verify every item in the **Pre-Flight Self-Audit Checklist (`PRD_PERLICA.md` Section 5.8)** before opening any UI PR.
