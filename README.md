# PrecisionWorks – AI Incident & Complaint Root-Cause Summariser
**AI & Prompt Engineering | Case Study 131 | ITM Skills University**

PrecisionWorks is a fictional manufacturing company in Pune operating three plants (**Chakan**, **Bhosari**, and **Talegaon**). This platform processes synthetic machining complaints to extract structured facts, group recurring root causes, rank the top three causes, generate structured incident reports for human supervisor review, and export pivot-ready Excel verification workbooks.

---

## Architecture

```text
React + Vite Dashboard (dashboard/)
        │  /api/*
        ▼
Python FastAPI Backend (backend/)
        │  BATCH_SIZE=1 (JSON POST)
        ▼
Zapier 4-Step Workflow
  1. Webhooks by Zapier — Catch Raw Hook
  2. Code by Zapier — Run Code
  3. Google AI Studio — Gemini — Send Prompt
  4. Webhooks by Zapier — Custom Request (POST /api/webhooks/zapier-results)
        │  X-Webhook-Secret + gemini_output
        ▼
FastAPI Deterministic Aggregation, Validation Gates & Persistent Job Store
```

---

## Project Structure

- `dashboard/` — React + Vite frontend (`Cherry & Cream` editorial theme, `Playfair Display` + `Manrope`).
- `backend/` — FastAPI application, CSV/Excel parser, Zapier outbound client, Gemini extraction processor, 4-stage validation gates, deterministic aggregator, pivot-ready Excel exporter, and automated tests.
- `backend/data/precisionworks_raw_complaints.{json,csv}` — 100 synthetic raw complaints (`PW-C-0001` to `PW-C-0100`).
- Root `.docx` / `.xlsx` / `.pdf` files — Case Study 131 academic deliverables and baseline verification workbooks.

---

## Local Setup

### 1. Backend (FastAPI)
```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and set ZAPIER_WEBHOOK_URL, ZAPIER_CALLBACK_SECRET, PUBLIC_CALLBACK_URL, BATCH_SIZE=1
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd dashboard
npm install
npm run dev
```
Open `http://localhost:5173/`.

### 3. Running Backend Tests & Frontend Build
```bash
backend/.venv/bin/python backend/tests/test_gemini_extraction_callback.py
backend/.venv/bin/python backend/tests/test_zapier_integration.py
backend/.venv/bin/python backend/tests/test_case_study_features.py
cd dashboard && npm run build
```

---

## Security & Responsible AI
- Never commit `backend/.env` or expose `ZAPIER_WEBHOOK_URL`, `ZAPIER_CALLBACK_SECRET`, or Gemini API keys.
- All complaint data is synthetic. AI outputs are draft suggestions only; human supervisors and safety reviewers retain final decision authority.
