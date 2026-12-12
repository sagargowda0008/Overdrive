# NeuroCall Fraud Defence System (Concept Sales Demo)

A full-stack browser-based interactive concept prototype demonstrating how advisory voice deepfake signals fit into UK cryptocurrency exchange and digital-asset customer-support account-recovery workflows.

> **Important Boundaries & Disclaimers**
> - **DEMO ENVIRONMENT**: All customer records (`DEMO-1042`, etc.), calls, alerts, and transactions are simulated.
> - **Concept Sales Demonstration Only**: Neural Defend / NeuroCall naming is used purely as a concept demonstration and does not imply an official Neural Defend product UI unless authorised.
> - **SIMULATED DEMO SIGNAL**: This prototype does **not** run an AI voice detection model or connect to any live NeuroCall API. Red, Amber, and Green states are presenter-triggered mock signals only.
> - **No Proof of Identity or Fraud**: A voice signal is never proof of identity, and no alert is never proof that a caller is genuine. The exchange retains full operational responsibility for decisions.
> - **No Secret Collection**: Passwords, OTPs, seed phrases, and wallet recovery phrases are never requested, collected, displayed, or stored (enforced on both client and backend).
> - **No Live Exchange Controls**: Trading Alerts are review notifications only; no real transaction freezes, wallet transfers, or order actions exist.

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript + Vite SPA with all 9 operational modules, live SSE synchronization, and automatic graceful fallback to browser `localStorage` when hosted statically (e.g. GitHub Pages).
- **Backend (`server/`)**: Node.js HTTP server + native `node:sqlite` database (`server/data/neurocall-demo.db`) + Server-Sent Events (`GET /api/events`) for real-time multi-tab synchronization, server-side secret-hygiene validation, simulated webhook logs, Markdown/JSON case audit export, and controlled pilot brief export.

## Setup & Run Instructions

### Prerequisites
- Node.js 24+ (verified on Node `v26.14.0` and npm `11.21.3`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Full-Stack Locally (Frontend + Backend API + SQLite + Live SSE)
```bash
npm run dev:all
```
- Frontend dev server: `http://localhost:5173/` (proxies `/api/*` to port `3001`)
- Backend API server: `http://localhost:3001/api/health`
- Opening two browser tabs on `http://localhost:5173/` demonstrates real-time SSE updates across Support, Fraud Centre, and Trading Alerts.

### 3. Production Build & Single-Server Start
```bash
npm run build
npm start
```
Serves both the compiled React app (`dist/`) and the REST + SSE + SQLite backend (`dist-server/`) from `http://localhost:3001/`.

### 4. Docker Deployment
```bash
docker build -t neurocall-demo .
docker run -p 3001:3001 -v neurocall_data:/app/data neurocall-demo
```

### 5. Run All Unit & Backend API Integration Tests
```bash
npm test
```

## REST API Endpoints

| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Backend health, SQLite status, and boundary flags |
| `GET /api/state` | Hydrated demo state (`cases`, `tradingAlerts`, `calculatorInputs`, `webhookLogs`, `pilotScoping`) |
| `GET /api/events` | Server-Sent Events stream broadcasting live updates |
| `POST /api/demo/reset` | Reset SQLite demo dataset to seeded initial state |
| `POST /api/cases` | Create a new simulated incoming recovery call scenario |
| `GET /api/cases/:id/export?format=md\|json` | Export simulated case audit report |
| `POST /api/cases/:id/signal` | Trigger `none` / `green` / `amber` / `red` simulated demo signal |
| `POST /api/cases/:id/pause` | Pause sensitive account-recovery changes in demo state |
| `POST /api/cases/:id/escalate` | Escalate to Fraud Centre and Trading Alerts |
| `POST /api/cases/:id/replay` | Replay incoming call scenario |
| `PATCH /api/cases/:id/call-status` | Update simulated call status |
| `PATCH /api/cases/:id/verification/:checkId` | Update independent verification checklist item |
| `PATCH /api/cases/:id/fraud` | Assign fraud analyst, status, priority, or final decision |
| `POST /api/cases/:id/notes` | Add investigation note (enforces secret-hygiene guardrail) |
| `PATCH /api/trading-alerts/:alertId` | Update simulated trading review alert status & ops note |
| `PUT /api/calculator` / `POST /api/calculator/reset` | Update or reset GBP loss calculator assumptions |
| `PUT /api/pilot-scoping` / `GET /api/pilot-scoping/export` | Save or export Controlled Pilot Scoping Brief |
| `GET /api/webhooks` | List simulated local webhook log entries |
