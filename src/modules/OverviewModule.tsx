import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BellRing,
  Calculator,
  Info,
  KeyRound,
  PauseCircle,
  PhoneCall,
  PhoneOff,
  Radio,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { SignalBadge } from '../components/common/SignalBadge';
import { useDemoState } from '../context/DemoStateContext';
import type { LossCalculatorInputs } from '../types/demo';
import { formatGBP, formatInt } from '../utils/formatters';
import { calculateLossModel } from '../utils/lossCalculator';

interface PresetOption {
  label: string;
  values: Omit<LossCalculatorInputs, 'includeOptionalOpsCost' | 'optionalOpsCostPerYear'>;
}

const PRESETS: PresetOption[] = [
  {
    label: 'Mid-Tier UK Exchange',
    values: {
      lossPerIncident: 35000,
      incidentsPerYear: 12,
      callsScreenedPerYear: 50000,
      pricePerCheck: 0.25,
      assumedAvoidedSharePct: 40,
    },
  },
  {
    label: 'High-Volume Retail Exchange',
    values: {
      lossPerIncident: 22000,
      incidentsPerYear: 28,
      callsScreenedPerYear: 140000,
      pricePerCheck: 0.2,
      assumedAvoidedSharePct: 35,
    },
  },
  {
    label: 'Institutional / VIP Desk',
    values: {
      lossPerIncident: 110000,
      incidentsPerYear: 5,
      callsScreenedPerYear: 18000,
      pricePerCheck: 0.35,
      assumedAvoidedSharePct: 45,
    },
  },
];

export function OverviewModule() {
  const {
    cases,
    activeCase,
    tradingAlerts,
    extraScreenedCalls,
    calculatorInputs,
    updateCalculatorInputs,
    resetCalculatorInputs,
    setActiveModule,
    replayIncomingCall,
    pauseSensitiveChanges,
    escalateFromSupport,
  } = useDemoState();

  const callsScreenedCount = cases.length + extraScreenedCalls;
  const simulatedAlertsCount = cases.filter(
    (c) => c.signalState === 'red' || c.signalState === 'amber',
  ).length;
  const escalatedCasesCount = cases.filter((c) => c.fraudStatus === 'Escalated').length;
  const recoveryReviewedCount = cases.filter(
    (c) =>
      c.sensitiveChangesPaused ||
      c.fraudStatus !== 'New' ||
      c.verificationChecklist.some((v) => v.status !== 'pending'),
  ).length;

  const activeTradingNotices = tradingAlerts.filter((a) => a.status !== 'Cleared').length;

  const calcResults = calculateLossModel(calculatorInputs);

  const maxChartValue = Math.max(
    1,
    calcResults.annualExposure,
    calcResults.illustrativeAvoidedLoss,
    calcResults.screeningCost,
    Math.abs(calcResults.illustrativeNetValue),
  );

  const handleNumberInput = (field: keyof LossCalculatorInputs, raw: string) => {
    const parsed = raw === '' ? 0 : Number(raw);
    if (Number.isNaN(parsed)) return;
    updateCalculatorInputs({ [field]: parsed });
  };

  return (
    <>
      {/* Band 1: Neural Defend Concept Hero + Interactive Mobile Call Preview */}
      <section className="nd-hero-band">
        <div>
          <span className="badge badge-violet" style={{ marginBottom: 14 }}>
            NeuroCall Concept Demo · UK Digital-Asset Ops
          </span>
          <h1 className="nd-hero-title">
            Detect synthetic voice signals during live account-recovery calls.
          </h1>
          <p className="page-subtitle" style={{ marginTop: 14 }}>
            Interactive concept sales demonstration for UK crypto exchanges: surface simulated voice
            risk indicators, pause sensitive 2FA or phone changes, verify independently, and notify
            Fraud &amp; Trading Operations.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => {
                replayIncomingCall('CASE-2026-1042');
                setActiveModule('live-calls');
              }}
            >
              <PhoneCall size={15} aria-hidden="true" />
              Run Stolen-Phone Call Demo
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setActiveModule('signal-demo')}
            >
              <Activity size={15} aria-hidden="true" />
              Trigger Signal Demo
            </button>
          </div>

          <div className="nd-chip-row">
            <span className="nd-soft-chip">2FA reset protection</span>
            <span className="nd-soft-chip">Agent-visible simulated signals</span>
            <span className="nd-soft-chip">Trusted-channel verification</span>
          </div>
        </div>

        {/* Interactive Phone Call Card matching visual reference */}
        <div className="nd-phone-card" aria-label="Simulated Incoming Caller Preview">
          <div className="nd-phone-notch" aria-hidden="true" />
          <div style={{ fontSize: '0.73rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
            Incoming simulated call...
          </div>
          <div className="nd-phone-avatar" aria-hidden="true">
            D
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-primary)' }}>
              Caller · <span className="tabular">{activeCase.customerRef}</span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
              “{activeCase.callerClaim}”
            </div>
          </div>

          <div className="waveform-bars" style={{ width: '100%', height: 34, margin: '4px 0' }} aria-hidden="true">
            {[12, 22, 30, 18, 32, 24, 14, 28, 20, 32, 16, 26, 18, 28, 12].map((h, i) => (
              <div
                key={i}
                className="waveform-bar animating"
                style={{
                  height: `${h}px`,
                  animationDelay: `${(i % 5) * 0.16}s`,
                  backgroundColor:
                    activeCase.signalState === 'red' ? '#dc2626' : 'var(--violet-600)',
                }}
              />
            ))}
          </div>

          <SignalBadge state={activeCase.signalState} compact />

          <div className="nd-phone-actions">
            <button
              type="button"
              className="nd-call-circle decline"
              title="Pause sensitive changes in demo state"
              aria-label="Pause sensitive changes"
              onClick={() => pauseSensitiveChanges(activeCase.id, 'Overview')}
            >
              <PhoneOff size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="nd-call-circle answer"
              title="Open Live Calls workspace"
              aria-label="Open Live Calls workspace"
              onClick={() => setActiveModule('live-calls')}
            >
              <PhoneCall size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Band 2: White Section — Exchange Support Protection Use Cases */}
      <section className="card" style={{ padding: '26px' }}>
        <div style={{ marginBottom: 18 }}>
          <p className="eyebrow">Exchange Support Workflows</p>
          <h2 className="page-title" style={{ fontSize: '1.55rem' }}>
            Protect the calls where a voice can move money or access.
          </h2>
          <div className="nd-chip-row" style={{ marginTop: 12 }}>
            <span className="badge badge-violet">Support desks</span>
            <span className="badge badge-violet">2FA &amp; phone recovery</span>
            <span className="badge badge-violet">Fraud &amp; trading ops</span>
            <span className="badge badge-violet">Account-recovery checks</span>
          </div>
        </div>

        <div className="grid-4">
          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('live-calls')}
          >
            <span className="nd-icon-tile" aria-hidden="true">
              <KeyRound size={16} />
            </span>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>
              Account Recovery
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Flag stolen-phone claims before 2FA resets or phone-number swaps proceed.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('verification')}
          >
            <span className="nd-icon-tile" aria-hidden="true">
              <BadgeCheck size={16} />
            </span>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>
              Trusted Verification
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Enforce enrolled device, passkey, and KYC checks — never passwords or OTPs.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('trading-alerts')}
          >
            <span className="nd-icon-tile" aria-hidden="true">
              <BellRing size={16} />
            </span>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>
              Trading Ops Notices
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Surface {activeTradingNotices} review-only alerts for linked withdrawals or bank
              updates.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('fraud-centre')}
          >
            <span className="nd-icon-tile" aria-hidden="true">
              <ShieldAlert size={16} />
            </span>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>
              Fraud Analyst Queue
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Assign analysts, capture investigation notes, and preserve full case timelines.
            </div>
          </button>
        </div>
      </section>

      {/* Band 3: Pale Lavender Section — Framed 3-Column Agent Signal Preview + 4-Step Flow */}
      <section className="card-lavender">
        <div style={{ marginBottom: 18 }}>
          <p className="eyebrow">In the Agent’s Flow</p>
          <h2 className="page-title" style={{ fontSize: '1.55rem' }}>
            The signal reaches the agent. Your policy decides the response.
          </h2>
        </div>

        <div className="nd-desktop-frame">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              paddingBottom: 14,
              marginBottom: 16,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge badge-violet">Agent Desk Notification (Simulated)</span>
              <strong className="tabular" style={{ fontSize: '0.92rem' }}>
                {activeCase.id} · {activeCase.customerRef}
              </strong>
            </div>
            <span className="badge badge-warning">SIMULATED DEMO SIGNAL</span>
          </div>

          <div className="grid-3">
            {/* Left: Caller */}
            <div
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: 14,
                background: 'var(--bg-subtle)',
              }}
            >
              <div className="meta-item-label" style={{ marginBottom: 8 }}>
                Current Call Context
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                {activeCase.customerRef} connected
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                Claim: “{activeCase.callerClaim}”
              </div>
              <div className="meta-item-label" style={{ marginTop: 12 }}>
                Requested Actions
              </div>
              <div style={{ fontSize: '0.83rem', fontWeight: 600, marginTop: 2 }}>
                {activeCase.requestedChanges.join(', ')}
              </div>
            </div>

            {/* Middle: NeuroCall Signal Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="meta-item-label">Simulated Signal Indicators</div>
              <div className="nd-signal-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Radio size={16} color="var(--violet-600)" aria-hidden="true" />
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                      Voice Signal Status
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      Illustrative indicator — not proof of identity
                    </div>
                  </div>
                </div>
                <SignalBadge state={activeCase.signalState} compact />
              </div>

              <div className="nd-signal-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UserCheck size={16} color="var(--violet-600)" aria-hidden="true" />
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                      Ops Review Routing
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {activeCase.linkedAlertType} ({activeCase.linkedAlertAmount})
                    </div>
                  </div>
                </div>
                <span className="badge badge-warning">Review</span>
              </div>
            </div>

            {/* Right: Response Control */}
            <div
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: 14,
                background: 'var(--bg-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div className="meta-item-label">Response Control</div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginTop: 4 }}>
                  Agent and policy decide the response.
                </div>
                <p style={{ margin: '4px 0 10px', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  No automated account changes occur. Choose a controlled action:
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-warning"
                  onClick={() => pauseSensitiveChanges(activeCase.id, 'Overview')}
                >
                  <PauseCircle size={14} aria-hidden="true" />
                  {activeCase.sensitiveChangesPaused
                    ? 'Sensitive Changes Paused'
                    : 'Pause Sensitive Changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setActiveModule('verification')}
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  Step-Up Independent Verification
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-dark"
                  onClick={() => escalateFromSupport(activeCase.id)}
                >
                  Escalate to Fraud &amp; Trading Ops
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Flow Strip */}
        <div className="grid-4" style={{ marginTop: 20 }}>
          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('live-calls')}
          >
            <span className="nd-step-pill">Step 1</span>
            <div style={{ fontWeight: 700, marginTop: 10, marginBottom: 4 }}>
              Stolen-Phone Call
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Caller requests 2FA reset or phone update on `Live Calls`.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('signal-demo')}
          >
            <span className="nd-step-pill">Step 2</span>
            <div style={{ fontWeight: 700, marginTop: 10, marginBottom: 4 }}>
              Surface Demo Signal
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Trigger Green / Amber / Red advisory indicators in `Signal Demo`.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('verification')}
          >
            <span className="nd-step-pill">Step 3</span>
            <div style={{ fontWeight: 700, marginTop: 10, marginBottom: 4 }}>
              Verify Independently
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Complete trusted-device, in-app, and backup channel checks.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('cases')}
          >
            <span className="nd-step-pill">Step 4</span>
            <div style={{ fontWeight: 700, marginTop: 10, marginBottom: 4 }}>
              Review Case Timeline
            </div>
            <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)' }}>
              Inspect full audit record and export reports in `Cases`.
            </div>
          </button>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <section aria-label="Operational Summary Metrics">
        <div className="grid-4">
          <div className="kpi-card">
            <span className="kpi-label">Calls Screened (Demo)</span>
            <span className="kpi-value tabular">{formatInt(callsScreenedCount)}</span>
            <span className="kpi-foot">Active seeded &amp; session recovery calls</span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Simulated Voice Alerts</span>
            <span className="kpi-value tabular" style={{ color: 'var(--red-700)' }}>
              {formatInt(simulatedAlertsCount)}
            </span>
            <span className="kpi-foot">Red + Amber simulated signals across demo cases</span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Cases Escalated</span>
            <span className="kpi-value tabular" style={{ color: 'var(--violet-600)' }}>
              {formatInt(escalatedCasesCount)}
            </span>
            <span className="kpi-foot">Elevated to Fraud Ops &amp; Trading Alerts</span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Recovery Requests Reviewed</span>
            <span className="kpi-value tabular" style={{ color: 'var(--blue-600)' }}>
              {formatInt(recoveryReviewedCount)}
            </span>
            <span className="kpi-foot">Cases with pause, verification, or ops action</span>
          </div>
        </div>
      </section>

      {/* Module 6: Loss Calculator */}
      <section className="card" aria-labelledby="loss-calculator-heading">
        <div className="card-header">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              Module 6 · Buyer Assumptions Model (GBP £)
            </p>
            <h2 id="loss-calculator-heading" className="card-title">
              Account-Takeover Exposure &amp; Illustrative Loss Calculator
            </h2>
            <p className="card-subtitle">
              Adjust buyer assumptions below to model annual account-takeover exposure against
              illustrative screening costs.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="btn btn-sm"
                onClick={() => updateCalculatorInputs(preset.values)}
              >
                {preset.label}
              </button>
            ))}
            <button type="button" className="btn btn-sm" onClick={resetCalculatorInputs}>
              <RotateCcw size={13} aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        {/* Mandatory Assumption Disclaimer */}
        <div className="callout callout-warning" style={{ marginBottom: 20 }}>
          <AlertTriangle size={20} className="callout-icon" aria-hidden="true" />
          <div>
            <div className="callout-title">
              Buyer-Entered Assumptions Only — Not Forecasts or Guaranteed Results
            </div>
            <p className="callout-body">
              All numbers below are purely <strong>buyer-entered illustrative assumptions</strong>,
              not observed exchange results, forecasts, or a guaranteed NeuroCall prevention rate.
              Implementation, integration, and operational review costs are{' '}
              <strong>excluded</strong> unless explicitly enabled as optional assumptions below.
            </p>
          </div>
        </div>

        <div className="grid-2">
          {/* Left: Calculator Inputs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field">
              <label htmlFor="calc-loss-per-incident" className="field-label">
                a) Estimated loss per successful account takeover (£)
              </label>
              <input
                id="calc-loss-per-incident"
                type="number"
                min={0}
                step={1000}
                className="input tabular"
                value={calculatorInputs.lossPerIncident}
                onChange={(e) => handleNumberInput('lossPerIncident', e.target.value)}
              />
              <span className="field-hint">
                Buyer assumption covering direct asset loss, customer remediation, or fraud write-off.
              </span>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label htmlFor="calc-incidents-year" className="field-label">
                  b) Estimated successful incidents / year
                </label>
                <input
                  id="calc-incidents-year"
                  type="number"
                  min={0}
                  step={1}
                  className="input tabular"
                  value={calculatorInputs.incidentsPerYear}
                  onChange={(e) => handleNumberInput('incidentsPerYear', e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="calc-calls-year" className="field-label">
                  c) Support calls screened / year
                </label>
                <input
                  id="calc-calls-year"
                  type="number"
                  min={0}
                  step={1000}
                  className="input tabular"
                  value={calculatorInputs.callsScreenedPerYear}
                  onChange={(e) => handleNumberInput('callsScreenedPerYear', e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label htmlFor="calc-price-check" className="field-label">
                  d) Proposed price per check (£)
                </label>
                <input
                  id="calc-price-check"
                  type="number"
                  min={0}
                  step={0.05}
                  className="input tabular"
                  value={calculatorInputs.pricePerCheck}
                  onChange={(e) => handleNumberInput('pricePerCheck', e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="calc-avoided-share" className="field-label">
                  e) Assumed share of loss potentially avoided (%)
                </label>
                <input
                  id="calc-avoided-share"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  className="input tabular"
                  value={calculatorInputs.assumedAvoidedSharePct}
                  onChange={(e) => handleNumberInput('assumedAvoidedSharePct', e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <input
                type="range"
                aria-label="Assumed share of loss potentially avoided slider"
                min={0}
                max={100}
                step={5}
                value={Math.min(100, Math.max(0, calculatorInputs.assumedAvoidedSharePct))}
                onChange={(e) => handleNumberInput('assumedAvoidedSharePct', e.target.value)}
              />
              <span className="field-hint">
                Adjust assumed avoided loss share (0%–100%). Illustrative planning assumption only.
              </span>
            </div>

            {/* Optional Implementation / Operational Cost Toggle */}
            <div
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: 14,
                background: 'var(--bg-lavender-soft)',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.86rem',
                  fontWeight: 600,
                }}
              >
                <input
                  type="checkbox"
                  checked={calculatorInputs.includeOptionalOpsCost}
                  onChange={(e) =>
                    updateCalculatorInputs({ includeOptionalOpsCost: e.target.checked })
                  }
                />
                Include optional implementation &amp; operational review cost assumption (£/year)
              </label>

              {calculatorInputs.includeOptionalOpsCost && (
                <div className="field" style={{ marginTop: 10 }}>
                  <label htmlFor="calc-optional-ops" className="field-label">
                    Editable annual implementation / operational cost (£)
                  </label>
                  <input
                    id="calc-optional-ops"
                    type="number"
                    min={0}
                    step={1000}
                    className="input tabular"
                    value={calculatorInputs.optionalOpsCostPerYear}
                    onChange={(e) => handleNumberInput('optionalOpsCostPerYear', e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Computed Outputs */}
          <div
            style={{
              background: 'var(--bg-lavender)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 16,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <span className="eyebrow" style={{ margin: 0 }}>
                  Live Illustrative Outputs
                </span>
                <span className="badge badge-violet">
                  <Calculator size={12} aria-hidden="true" />
                  Buyer Assumption Model
                </span>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="card" style={{ padding: 14 }}>
                  <div className="meta-item-label">Annual Exposure</div>
                  <div className="kpi-value tabular" style={{ fontSize: '1.45rem', marginTop: 4 }}>
                    {formatGBP(calcResults.annualExposure)}
                  </div>
                  <div className="field-hint">Loss/incident × incidents/year</div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div className="meta-item-label">Screening Cost</div>
                  <div className="kpi-value tabular" style={{ fontSize: '1.45rem', marginTop: 4 }}>
                    {formatGBP(calcResults.screeningCost)}
                  </div>
                  <div className="field-hint">Calls screened × price/check</div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div className="meta-item-label">Illustrative Avoided Loss</div>
                  <div
                    className="kpi-value tabular"
                    style={{ fontSize: '1.45rem', marginTop: 4, color: 'var(--violet-600)' }}
                  >
                    {formatGBP(calcResults.illustrativeAvoidedLoss)}
                  </div>
                  <div className="field-hint">
                    Exposure × {calculatorInputs.assumedAvoidedSharePct}% assumed share
                  </div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div className="meta-item-label">Illustrative Net Value</div>
                  <div
                    className="kpi-value tabular"
                    style={{
                      fontSize: '1.45rem',
                      marginTop: 4,
                      color:
                        calcResults.illustrativeNetValue >= 0
                          ? 'var(--green-700)'
                          : 'var(--red-700)',
                    }}
                  >
                    {formatGBP(calcResults.illustrativeNetValue)}
                  </div>
                  <div className="field-hint">
                    Avoided loss − screening cost
                    {calculatorInputs.includeOptionalOpsCost ? ' − ops cost' : ''}
                  </div>
                </div>
              </div>

              {/* Simple Visual Comparison Bars */}
              <div className="calc-bars">
                <div className="calc-bar-row">
                  <div className="calc-bar-head">
                    <span>Annual Exposure (Assumption)</span>
                    <span className="tabular">{formatGBP(calcResults.annualExposure)}</span>
                  </div>
                  <div className="calc-bar-track">
                    <div
                      className="calc-bar-fill"
                      style={{
                        width: `${Math.min(100, (calcResults.annualExposure / maxChartValue) * 100)}%`,
                        background: '#272c40',
                      }}
                    />
                  </div>
                </div>

                <div className="calc-bar-row">
                  <div className="calc-bar-head">
                    <span>Illustrative Avoided Loss</span>
                    <span className="tabular">
                      {formatGBP(calcResults.illustrativeAvoidedLoss)}
                    </span>
                  </div>
                  <div className="calc-bar-track">
                    <div
                      className="calc-bar-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          (calcResults.illustrativeAvoidedLoss / maxChartValue) * 100,
                        )}%`,
                        background: 'var(--violet-600)',
                      }}
                    />
                  </div>
                </div>

                <div className="calc-bar-row">
                  <div className="calc-bar-head">
                    <span>Annual Screening Cost</span>
                    <span className="tabular">{formatGBP(calcResults.screeningCost)}</span>
                  </div>
                  <div className="calc-bar-track">
                    <div
                      className="calc-bar-fill"
                      style={{
                        width: `${Math.min(100, (calcResults.screeningCost / maxChartValue) * 100)}%`,
                        background: '#64748b',
                      }}
                    />
                  </div>
                </div>

                <div className="calc-bar-row">
                  <div className="calc-bar-head">
                    <span>Illustrative Net Value</span>
                    <span className="tabular">
                      {formatGBP(calcResults.illustrativeNetValue)}
                    </span>
                  </div>
                  <div className="calc-bar-track">
                    <div
                      className="calc-bar-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          (Math.max(0, calcResults.illustrativeNetValue) / maxChartValue) * 100,
                        )}%`,
                        background: '#059669',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 12,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                <Info size={13} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                {calculatorInputs.includeOptionalOpsCost
                  ? `Includes ${formatGBP(calcResults.optionalOpsCost)}/yr buyer-entered ops assumption.`
                  : 'Implementation & operational costs excluded unless enabled.'}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-dark"
                onClick={() => setActiveModule('trust-centre')}
              >
                Review Benchmark &amp; Pilot Brief
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Quick Links Row */}
      <section className="grid-3">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <BadgeCheck size={18} color="var(--violet-600)" aria-hidden="true" />
            <h3 className="card-title">Agent Training Simulator</h3>
          </div>
          <p className="card-subtitle" style={{ marginBottom: 14 }}>
            Practise handling a stolen-phone 2FA reset scenario without relying on voice alone or
            weak KBA questions.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setActiveModule('training')}
          >
            Launch Training Simulator
          </button>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <BellRing size={18} color="var(--violet-600)" aria-hidden="true" />
            <h3 className="card-title">Trading &amp; Settlement Notices</h3>
          </div>
          <p className="card-subtitle" style={{ marginBottom: 14 }}>
            Inspect {tradingAlerts.length} simulated review notifications linking support calls to
            withdrawal or whitelist requests.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setActiveModule('trading-alerts')}
          >
            Open Trading Alerts
          </button>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ShieldAlert size={18} color="var(--red-700)" aria-hidden="true" />
            <h3 className="card-title">Trust &amp; Benchmark Context</h3>
          </div>
          <p className="card-subtitle" style={{ marginBottom: 14 }}>
            Review the referenced Podonos benchmark claims alongside clear live-call caveats and
            pilot scoping.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setActiveModule('trust-centre')}
          >
            Open Trust Centre
          </button>
        </div>
      </section>
    </>
  );
}
