import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BellRing,
  Calculator,
  Info,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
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
    tradingAlerts,
    extraScreenedCalls,
    calculatorInputs,
    updateCalculatorInputs,
    resetCalculatorInputs,
    setActiveModule,
    replayIncomingCall,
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
      {/* Hero / Executive Intro */}
      <section className="card-lavender" style={{ padding: '28px 28px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ maxWidth: 740 }}>
            <p className="eyebrow">UK Crypto Exchange Account-Recovery Defence · Concept Demo</p>
            <h1 className="page-title">
              Catch Voice Deepfake Signals Before Account Recovery Becomes Asset Loss
            </h1>
            <p className="page-subtitle">
              Interactive sales walkthrough showing how an advisory voice signal fits into support
              account-recovery workflows — pausing 2FA resets and phone changes, enforcing
              independent channel verification, and notifying Fraud &amp; Trading Operations.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                replayIncomingCall('CASE-2026-1042');
                setActiveModule('live-calls');
              }}
            >
              <PhoneCall size={16} aria-hidden="true" />
              Run Stolen-Phone Call Demo
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setActiveModule('signal-demo')}
            >
              <Activity size={16} aria-hidden="true" />
              Trigger Simulated Signal
            </button>
          </div>
        </div>

        {/* 4-Step Presenter Journey Strip */}
        <div className="grid-4" style={{ marginTop: 22 }}>
          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('live-calls')}
          >
            <div className="eyebrow">Step 1 · Live Calls</div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Stolen-Phone Claim</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Caller requests 2FA reset &amp; phone change. Simulated signal appears for review.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('verification')}
          >
            <div className="eyebrow">Step 2 · Verification</div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Independent Channels</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Pause changes and require trusted device, in-app passkey, or KYC step-up.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('fraud-centre')}
          >
            <div className="eyebrow">Step 3 · Ops Alerts</div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Fraud &amp; Trading Notices</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Fraud analysts investigate while Trading Ops gets {activeTradingNotices} review
              notices.
            </div>
          </button>

          <button
            type="button"
            className="card"
            style={{ textAlign: 'left', padding: 16 }}
            onClick={() => setActiveModule('cases')}
          >
            <div className="eyebrow">Step 4 · Audit Record</div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Case Timeline &amp; Decision</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Every simulated signal, check, note, and decision recorded locally in Case History.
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
            <span className="kpi-value tabular" style={{ color: 'var(--violet-700)' }}>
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
                    style={{ fontSize: '1.45rem', marginTop: 4, color: 'var(--blue-600)' }}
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
                        background: '#475569',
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
                        background: 'var(--blue-600)',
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
                        background: 'var(--violet-600)',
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
                className="btn btn-sm btn-primary"
                onClick={() => setActiveModule('trust-centre')}
              >
                Review Benchmark Caveats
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
            <BellRing size={18} color="var(--blue-600)" aria-hidden="true" />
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
            Review the referenced Podonos benchmark claims alongside clear live-call and
            accountability boundaries.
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
