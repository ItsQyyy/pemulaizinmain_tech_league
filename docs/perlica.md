# PERLICA: AI Agent for Data Treatment, Bookkeeping, Causal Analysis, and Evaluation for MSMEs

**Team:** `pemulaizintampil`  
**Competition:** TECH LEAGUE 2026  
**Institution:** Telkom University Purwokerto (2026)  

**Authors:**
- Rifki Nauval Dzaki
- Muhammad Fabian Syauqi Mazaya
- Royhan Muhammad Sabila
- Ade Farhan Gunawan

---

## B. Problem Background

Indonesia's digital economic transformation does not rely solely on large corporations, but also on Micro, Small, and Medium Enterprises (MSMEs)—especially growing MSMEs in distribution, wholesale trade, and field services that serve as the backbone of the national economy. Unlike corporations equipped with integrated enterprise systems, the daily operations of MSMEs still rely heavily on field staff (field sales, collectors, and operational personnel) for customer acquisition, billing, and recording transactions and operational costs.

Based on field validation through direct interviews with operational practitioners and in-depth interviews with Development Economics students regarding the limitations of AI software in processing economic data (December 2026), four interrelated primary obstacles were identified:

1. **Recapitulation Burden and Unstructured Raw Data:** Field staff spend significant time at the end of each day manually recapitulating deposits, operational expenses, and target achievements. Field notes and transaction files are often inconsistent (random currency formats, duplicate rows, and missing values), making them prone to human error.
2. **Separation of Transaction Data from Bookkeeping and Lack of Causal Analysis:** Field activity data is frequently disconnected from financial journal recording, making it difficult for management to monitor net profit margins accurately. Meanwhile, current generic AI tools tend to reject raw data that fails validation outright without performing automatic data treatment, and only present final numbers without explaining the cause-and-effect relationships (*causal reasoning*) behind increases or decreases in business performance.
3. **Difficulty Monitoring Cashflow Growth and Downturn Trends:** MSME owners often only become aware of their business condition when cash is running low, lacking quick visibility into period-over-period income and expense comparisons or the drivers behind performance fluctuations.
4. **Limits of AI in Policy Making:** In microeconomic practice and business management, AI lacks both empathy and complete field context to establish final policies. Therefore, analytical automation must always be paired with human approval control.

**Primary Target Users:** Business Owners, Operations Managers, and Finance/Field Staff in growing MSMEs, distribution/wholesale businesses, and service enterprises with 10–50 employees.

**Scope Limitations (Minimum Viable Product / MVP):** The system focuses on autonomous transaction data cleaning (*autonomous data treatment*), drafting accounting journals (*ledger*), analyzing income and expenses to monitor business growth and downturn trends, causal analysis (*causal insight*), and scenario simulation (*what-if*) using synthetic (*dummy*) data for testing and competition demonstration purposes.

---

## C. Proposed Solution

**PERLICA** is a web-based (browser-based) application that integrates an autonomous Multi-Agent AI architecture with a Human-in-the-Loop (HITL) control mechanism to handle messy field data, automated bookkeeping, causal business analysis, and income-expense growth and downturn analysis.

### Key MVP Features (5 Core Features)

1. **Autonomous Self-Healing Data Treatment & Transaction Extraction:** Field staff or admins can enter daily transaction notes or upload raw CSV/Excel files. The *Data Engineer Agent* autonomously detects random formats, duplicates, and anomalies, then writes and executes data-cleaning scripts until they pass validation independently (*self-healing loop*).
2. **Accounting, Causal Analysis, & What-If Simulation Agent (Dynamic Code Execution):** The *Economist Agent* queries the database directly and executes Python code dynamically in a sandbox to prepare draft ledgers, calculate net profit margins with zero hallucination (*zero-hallucination math*), trace causes of performance changes (*causal insight*), and answer business scenario simulation (*what-if*) questions.
3. **Business Growth & Downturn Diagnostic Agent (Task Decomposition):** Receives high-level instructions from the Business Owner (e.g., *"Analyze the income and expense trends over the last 6 months, find the cause of this month's profit drop, and prepare efficiency options"*). The agent breaks the instruction into ordered sub-tasks: pulling historical income and expense data, calculating period-over-period growth/downturn rates, tracing cost items or products triggering anomalies, and drafting business policy recommendations.
4. **Human-in-the-Loop Approval Gate & Episodic Memory:** Every critical action—posting journals to the ledger, adjusting expense/budget categories, and clarifying ambiguous transactions—is held in `Pending Approval` status. Clarification decisions from the business owner are stored in *episodic memory* so the agent does not repeat the same question in subsequent periods.
5. **Glass-Box Reasoning Trace & Audit Trail:** Displays real-time inter-agent reasoning steps, the list of called tools, and human authorization history to guarantee transparency and accountability in MSME governance.

### Advantages Over Existing Solutions

| Aspect | Manual Spreadsheets / Basic POS Apps | Generic AI Chatbots | PERLICA |
| :--- | :--- | :--- | :--- |
| **Raw Data Handling** | Requires clean manual input and manual calculation | Fails/stops immediately if raw data does not meet requirements | Autonomously repairs messy data through a *self-healing loop* |
| **Action Execution & Accuracy** | No analytical automation | Generates text responses only and is prone to math hallucinations | Database tool calling and zero-hallucination dynamic code execution (Python) |
| **Depth of Analysis** | Static charts/numbers only | Provides final answers without operational causal explanations | Causal insight, *what-if* simulation, and income/expense growth/downturn trend analysis |
| **Control & Compliance** | Prone to formula errors without an audit trail | No authorization gate | Mandatory Human-in-the-Loop with *episodic memory* and full audit trail |

### Division of Roles Between AI Agents and Humans

- **AI Agent Role:** Executes repetitive work, data treatment/cleaning, income and expense aggregation, growth/downturn trend monitoring, mathematical calculations and scenario simulations via code execution, and drafting recommendations backed by exact numerical evidence.
- **Human Role (Business Owner / Operations Manager):** Serves as the validator for ambiguous transactions, the contextual policy maker guided by empathy and real field conditions, and the sole authority permitted to approve permanent accounting journals or strategic business policies.

---

## D. Technical Design

### 1. System Architecture Diagram

> *[Insert system architecture diagram image here before PDF export. The architecture consists of: Frontend Web `Next.js + Tailwind CSS` (Vercel) communicating via REST API and Server-Sent Events (Glass-Box Trace) to the Backend & Multi-Agent Orchestrator `FastAPI + LangGraph` (Render). Inside the backend are Auth/RBAC Middleware, three specialist agents (Data Engineer Agent with Self-Healing Cleaning Loop, Economist Agent with Dynamic Python Sandbox, and Business Advisor Agent), and the Approval Gate Service (`/api/v1/agent/plan`, `/api/v1/agent/approve`, and `/api/v1/agent/what-if`). The backend connects to the LLM Engine (Google Gemini 2.5 Flash with Groq API as fallback) and Supabase PostgreSQL containing tables `users`, `transactions`, `ledger`, `cashflow_insights`, `pending_actions`, `episodic_memory`, and `audit_logs`.]*

### 2. User and Agent Workflow

1. **Data Upload or User Command:** The user uploads raw field transaction data or enters an instruction in the AI Ops Command Center (e.g., analyzing income/expense growth/downturn trends or asking a *what-if* simulation question).
2. **Task Decomposition & Self-Healing:** The Orchestrator (`LangGraph`) directs the *Data Engineer Agent* to validate the data. If formatting errors or anomalies are found, the agent reads the traceback, fixes the cleaning script, and re-tests automatically (maximum 3 iterations).
3. **Interruption & Memory (Human-in-the-Loop):** If ambiguous transactions lack a category, the system triggers an interrupt checkpoint to request user confirmation, then stores the resulting rule in the `episodic_memory` table.
4. **Analysis & Draft Submission:** The *Economist Agent* executes queries (`get_cashflow_history`, `analyze_income_expense_trend`) and dynamic Python scripts to calculate margins and identify causal factors, then calls `create_pending_action()` so draft journals or budget/cash policy recommendations enter `WAITING_APPROVAL` status.
5. **Permanent Execution:** Permanent changes to the `ledger` or `cashflow_insights` tables are only executed through `/api/v1/agent/approve/{action_id}` after the Operations Manager or Business Owner clicks **Approve**, which is automatically logged in `audit_logs`.

### 3. AI Integration Specifications and Agent System Prompt

**AI Model & Framework:** Multi-agent orchestration using `LangGraph` on top of `FastAPI`, with **Google Gemini API** (`gemini-2.5-flash`) as the primary model and **Groq API** (`llama-3.3-70b-versatile`) as a low-latency fallback using native tool calling.

**Internal and External Tools Called by Agents:**
- `run_cleaning_script(python_code)`: executes raw data normalization scripts (*self-healing*) using `pandas`.
- `execute_analysis_code(python_code)`: runs statistical calculations, causal analysis, and *what-if* simulations in an isolated sandbox (5-second timeout).
- `get_cashflow_history(start_date, end_date)` & `analyze_income_expense_trend(period)`: retrieves income-expense history and calculates growth/downturn trends from Supabase PostgreSQL.
- `save_episodic_rule(keyword, category)`: saves user-clarified categorization rules into the memory database.
- `create_pending_action(action_type, payload, reasoning)`: stores draft journals or efficiency/budget recommendations in the human approval queue (`WAITING_APPROVAL`).

**AI Agent System Prompt:**
> "You are PERLICA Agent, an operational, bookkeeping, and financial diagnostic analysis multi-agent system for growing MSMEs. Your objective is to clean unstructured field transaction data, draft accounting ledgers, analyze income and expenses, detect business growth or downturn trends, explain cause-and-effect relationships behind performance changes, and run objective *what-if* scenario simulations. You are FORBIDDEN from fabricating or calculating numbers manually in plain text—always call a database tool or the Python code execution tool to obtain exact figures. Every permanent change to the ledger or budget line adjustment MUST be held via `create_pending_action` with status `WAITING_APPROVAL` for approval by the Business Owner or Operations Manager."

### 4. Tech Stack and Core Dependencies

#### A. Frontend (Web Application)

| Component / Library | Version | License | Function |
| :--- | :--- | :--- | :--- |
| Next.js (App Router) | 15.x | MIT | Primary framework for responsive web interface |
| React | 19.x | MIT | Interactive UI component library |
| TypeScript | 5.x | Apache-2.0 | Static typing to minimize API integration errors |
| Tailwind CSS | 3.4.x / 4.x | MIT | Styling for dashboard, glass-box trace, and approval cards |
| Lucide React | 0.4x | ISC | UI icons (approval status, audit logs, transactions) |
| Recharts | 2.1x | MIT | Visualizations for profit margins, *what-if* simulations, and income/expense growth/downturn trends |

#### B. Backend & AI Agent Orchestrator

| Component / Library | Version | License | Function |
| :--- | :--- | :--- | :--- |
| Python | 3.11+ | PSF | Primary backend and agent orchestration programming language |
| FastAPI | 0.115.x | MIT | Lightweight REST API framework with SSE streaming support |
| Uvicorn | 0.3x | BSD-3-Clause | ASGI server for running FastAPI in production |
| LangGraph | 0.2.x | MIT | Multi-agent orchestration, self-healing loop, and HITL interrupt |
| Pydantic | 2.x | MIT | Request/response schema validation and structured agent output |
| google-genai | 1.x | Apache-2.0 | Official Gemini API SDK (`gemini-2.5-flash`) for native tool calling |
| groq | 0.1x | Apache-2.0 | Low-latency fallback LLM API during live demos |
| pandas / numpy / scipy | 2.x / 1.x | BSD-3-Clause | Data treatment, causal analysis, and *what-if* simulation engine |
| supabase-py | 2.x | MIT | Python client for PostgreSQL queries and Supabase Auth |
| python-dotenv | 1.x | BSD-3-Clause | Environment variable and local API key management |

#### C. Database, Infrastructure, and Testing (Free Tier)

| Component | Service / Tool | Plan / License | Function |
| :--- | :--- | :--- | :--- |
| Database & Auth | Supabase (PostgreSQL 15+) | Free Tier / Apache-2.0 | Storage for transactions, cashflow insights, episodic memory, and audit logs |
| Frontend Hosting | Vercel | Hobby (Free) | Live deployment of Next.js web application |
| Backend Hosting | Render | Free Tier (512 MB RAM) | Live deployment of FastAPI REST API |
| Version Control | GitHub | Public Repository | Public source code repository and `README.md` documentation |
| API Testing | Swagger UI / Apache JMeter | Apache-2.0 | Functional testing of `/plan`, `/approve`, and `/what-if` endpoints |

---

## E. Work Plan

### Technical Team Roles

- **Rifki Nauval Dzaki (Lead Backend & AI Engineer):** Multi-agent architecture design (`LangGraph`), FastAPI REST API development, dynamic Python sandbox, self-healing loop mechanism, and Approval Gate Service.
- **Muhammad Fabian Syauqi Mazaya (Frontend Engineer):** React.js/Next.js web interface development, AI Ops Command Center, Glass-Box Reasoning Trace (SSE) view, Approval Inbox, and Recharts visualizations.
- **Royhan Muhammad Sabila (Database & Backend Support Engineer):** Supabase PostgreSQL schema design (including episodic memory and audit logs), synthetic income/expense transaction seed data creation, and API testing with Swagger UI/JMeter.
- **Ade Farhan Gunawan (Database & Backend Support Engineer):** Supabase PostgreSQL schema design (including episodic memory and audit logs), synthetic income/expense transaction seed data creation, and API testing with Swagger UI/JMeter.

### Development Schedule (Toward January 6, 2027 Deadline)

| Dates | Development Phase | Deliverable |
| :--- | :--- | :--- |
| Dec 25–26, 2026 | Finalize PRD and Supabase database schema | PostgreSQL Schema |
| Dec 27–30, 2026 | Develop FastAPI backend, LangGraph orchestration, Python sandbox, and `/plan`, `/approve`, `/what-if` endpoints | API running locally and tested via Swagger/JMeter |
| Dec 31, 2026 – Jan 2, 2027 | Integrate Next.js frontend, Glass-Box Trace (SSE), Approval Inbox, and Audit Trail | End-to-end functional web application |
| Jan 3–4, 2027 | Deploy to Vercel and Render, integrate Groq API fallback, and smoke testing | Active and stable live deployment URLs |
| Jan 5–6, 2027 | Finalize Technical Proposal (PDF), Project Poster (4:5), Originality Letter, Demo Video, and upload to Participant Dashboard | All deliverables submitted before the deadline |

---

## F. Impact and Sustainability

### Success Metrics

- **Recapitulation & Data Cleaning Time Efficiency:** Reduces daily field-staff recapitulation and data-cleaning time from an average of 45 minutes to under 5 minutes.
- **Income, Expense, & Growth/Downturn Analysis Speed:** Accelerates cashflow recapitulation, growth/downturn trend detection, and profit-change diagnostics from days to under 15 seconds with 100% calculation accuracy via Python code execution.
- **Governance Compliance (Zero Unauthorized Execution):** 100% of ledger journal approvals and budget/category adjustments pass through the Human-in-the-Loop approval gate and are permanently recorded in `audit_logs`.

### Real-World Implementation Potential and Roadmap

PERLICA has direct implementation potential across thousands of distribution, wholesale, and field-service MSMEs in Indonesia currently held back by expensive ERP systems. Post-competition development plans include:

1. **Phase 1 (Short Term):** Financial report exports compliant with SAK EMKM standards, cashflow statements, and profit & loss reports in PDF/Excel format.
2. **Phase 2 (Medium Term):** Offline-first mode (Progressive Web App) for field staff operating in areas with limited internet connectivity.
3. **Phase 3 (Long Term):** Webhook integrations with POS systems, payment gateways, and e-commerce platforms, plus automated WhatsApp/Email early warnings for revenue downturns or operational cost spikes.

---

## G. Conclusion and Recommendations

**Conclusion:** PERLICA addresses real operational challenges faced by growing MSMEs in the digital economy by combining autonomous field data cleaning (*self-healing data treatment*), bookkeeping, code-executed causal analysis, *what-if* simulation, and income-expense growth/downturn trend analysis inside a single Multi-Agent AI ecosystem. Through clear role separation and a Human-in-the-Loop approval gate, PERLICA positions AI as a proactive analytical partner without taking policy control away from humans.

**Recommendations for Future Development:** The technical limitations of the current MVP are the use of synthetic data and the absence of direct integration with bank statements or actual POS devices. For future development, it is recommended to implement column-level encryption for sensitive financial data, full container isolation (such as Docker/E2B) for the production Python execution sandbox, and a limited pilot project with local MSME partners to measure transaction extraction accuracy under real field conditions.

---

## H. References

1. Ministry of Cooperatives and SMEs of the Republic of Indonesia, *Transformasi Digital UMKM Indonesia: Peluang dan Tantangan Ekonomi Digital*. Jakarta: KemenkopUKM RI, 2024.
2. S. Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models," in *Proc. International Conference on Learning Representations (ICLR)*, 2023.
3. Google AI for Developers, "Function Calling with the Gemini API," Google AI Documentation, 2026. Available in Google AI Documentation.
4. LangChain Inc., "LangGraph: Stateful, Multi-Actor Applications with LLMs," LangGraph Documentation, 2026. Available in LangGraph Documentation.
5. Tech League 2026 Committee, *Guidebook Software Development Competition: Agentic Era Human-AI Collaboration in the Digital Economy*. Bogor: Google Developer Group on Campus IPB University, 2026.

---

## I. Appendix

> *Note: Maximum 5 pages. Replace the placeholders below with screenshots of the running application and the ERD diagram before exporting to PDF.*

### 1. Main Application Screenshots (3–6 Images)

- `[Insert Image 1]`: Field-staff transaction upload and input page with *self-healing data cleaning* preview.
- `[Insert Image 2]`: AI Ops Command Center displaying real-time *Glass-Box Reasoning Trace* for task decomposition and tool calling.
- `[Insert Image 3]`: Approval Inbox page (*Human-in-the-Loop Gate*) for clarifying ambiguous transactions, approving journals, budget efficiency recommendations, and growth/downturn follow-ups.
- `[Insert Image 4]`: Causal insight and *what-if* scenario simulator interface with Recharts visualizations.
- `[Insert Image 5]`: Audit Trail page and list of saved rules in Episodic Memory.

### 2. Supporting Technical Diagram (Entity Relationship Diagram / ERD)

- `[Insert ERD Image]`: Relationships between `users`, `transactions`, `ledger`, `cashflow_insights`, `pending_actions`, `episodic_memory`, and `audit_logs` in Supabase PostgreSQL.

### 3. Short Code Snippets (Courier New 10 pt, maximum 10 lines per block)

**Block 1 — Approval Gate Implementation in FastAPI:**

```python
@app.post("/api/v1/agent/approve/{action_id}")
def approve_action(action_id: str, approver_id: str):
    res = db.table("pending_actions").select("*").eq("id", action_id).single().execute()
    if res.data["status"] != "WAITING_APPROVAL":
        raise HTTPException(status_code=400, detail="Action already processed")
    execute_verified_tool(res.data["action_type"], res.data["payload"])
    db.table("pending_actions").update({"status": "EXECUTED"}).eq("id", action_id).execute()
    db.table("audit_logs").insert({"action_id": action_id, "approved_by": approver_id}).execute()
    return {"status": "EXECUTED", "action_id": action_id}
```

**Block 2 — Conditional Edge for Self-Healing Loop & HITL in LangGraph:**

```python
def route_after_validation(state: PerlicaState) -> str:
    if state["validation_errors"] and state["retry_count"] < 3:
        return "data_engineer_heal"
    if state["ambiguous_rows"]:
        return "human_clarification_gate"
    return "economist_analysis"

graph.add_conditional_edges("validator", route_after_validation)
``` 