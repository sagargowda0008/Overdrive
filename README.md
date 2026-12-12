# NeuroCall Fraud Defence System (Concept Sales Demo)

A browser-based interactive concept prototype demonstrating how advisory voice deepfake signals fit into UK cryptocurrency exchange and digital-asset customer-support account-recovery workflows.

> **Important Boundaries & Disclaimers**
> - **DEMO ENVIRONMENT**: All customer records (`DEMO-1042`, etc.), calls, alerts, and transactions are simulated locally in the browser (`localStorage`).
> - **Concept Sales Demonstration Only**: Neural Defend / NeuroCall naming is used purely as a concept demonstration and does not imply an official Neural Defend product UI unless authorised.
> - **SIMULATED DEMO SIGNAL**: This prototype does **not** run an AI voice detection model or connect to any live NeuroCall API. Red, Amber, and Green states are presenter-triggered mock signals only.
> - **No Proof of Identity or Fraud**: A voice signal is never proof of identity, and no alert is never proof that a caller is genuine. The exchange retains full operational responsibility for decisions.
> - **No Secret Collection**: Passwords, OTPs, seed phrases, and wallet recovery phrases are never requested, collected, displayed, or stored.
> - **No Live Exchange Controls**: Trading Alerts are review notifications only; no real transaction freezes, wallet transfers, or order actions exist.

## Included Modules

1. **Overview (`Management Dashboard + Loss Calculator`)**: Dynamic demo KPI cards, guided 4-step workflow strip, and an interactive GBP (`£`) buyer-assumption exposure & avoided-loss calculator.
2. **Live Calls (`Support Agent Dashboard`)**: Simulated incoming stolen-phone recovery call (`DEMO-1042`), decorative audio waveform, transcript, simulated signal banner, and working agent actions (`Pause Sensitive Changes`, `Verify Independently`, `Escalate`).
3. **Verification (`Customer Verification`)**: Interactive independent trusted-channel checklist (`Trusted-Device Approval`, `Authenticated In-App Approval`, `Previously Registered Contact Channel`, `Approved Identity-Check Process`), weak KBA guidance (`DOB` / family details), and strict credential guardrails.
4. **Fraud Centre (`Fraud Prevention Dashboard`)**: Searchable/filterable suspicious call queue, analyst assignment, investigation notes, escalate/resolve/false-alarm actions, and visible event history.
5. **Trading Alerts (`Trader & Transaction Alerts`)**: Review-only notifications (`Withdrawal Review`, `Registered Bank-Account Change`, `Wallet-Address Change`, `High-Value Transaction Review`) with status updates synced to cases.
6. **Cases (`Case Management`)**: Full local case record with simulated signal state, checklist statuses, analyst/priority/decision controls, notes, and chronological event timeline.
7. **Training Simulator (`Fake-Call Training Simulator`)**: Text-only branching stolen-phone scenario that rewards safe verification & escalation decisions, penalises weak KBA/OTP requests, and reports a final score.
8. **Signal Demo (`NeuroCall Integration / Signal Demo`)**: Presenter control panel to trigger `Green`, `Amber`, `Red`, or `No Signal` states, inspect mock schema output, and log events directly onto the active case.
9. **Trust Centre (`Benchmark & Trust Centre`)**: Attributed summary of the referenced [Podonos benchmark article](https://www.podonos.com/blog/audio-deepfake-detection-benchmark-neural-defend-leads) (`99.93%` reported accuracy for Arcas 290M and Arcas 90M across 28 systems and 4,524 audio files) with explicit live-call caveats.

## Setup & Run Instructions

### Prerequisites
- Node.js 20+ (verified on Node `v26.14.0` and npm `11.21.3`)

### Install Dependencies
```bash
npm install
```

### Run Local Development Server
```bash
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Run Unit Tests
```bash
npm test
```

### Build for Production
```bash
npm run build
npm run preview
```
