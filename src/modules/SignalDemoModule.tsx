import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Info,
  PhoneCall,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { SignalBadge } from '../components/common/SignalBadge';
import { SignalSpectrumSvg } from '../components/common/SignalSpectrumSvg';
import { useDemoState } from '../context/DemoStateContext';
import type { SignalState } from '../types/demo';
import { SIGNAL_META } from '../utils/formatters';

export function SignalDemoModule() {
  const { activeCase, triggerSignal, setActiveModule, escalateFromSupport, webhookLogs } =
    useDemoState();
  const [autoNotifyOnRed, setAutoNotifyOnRed] = useState(true);

  const currentMeta = SIGNAL_META[activeCase.signalState];

  const handleTrigger = (state: SignalState) => {
    triggerSignal(activeCase.id, state, 'Signal Demo', autoNotifyOnRed && state === 'red');
  };

  const mockPayload = {
    notice: 'MOCK_INTEGRATION_SCHEMA_NOT_LIVE_API',
    signalLabel: 'SIMULATED DEMO SIGNAL',
    caseId: activeCase.id,
    customerRef: activeCase.customerRef,
    signalState: activeCase.signalState,
    timestamp: activeCase.signalTimestamp ?? 'Not triggered yet',
    advisoryOnly: true,
    proofOfIdentity: false,
    exchangeOwnsDecision: true,
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 8 · Integration &amp; Signal Presenter Control</p>
          <h1 className="page-title">NeuroCall Signal Workflow Demo</h1>
          <p className="page-subtitle">
            Demonstrate how a simulated voice risk signal surfaces inside an exchange support
            desktop and logs directly onto the active case timeline.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setActiveModule('live-calls')}
          >
            <PhoneCall size={15} aria-hidden="true" />
            See Result in Live Calls
          </button>
        </div>
      </div>

      {/* Prominent Mandatory Label */}
      <div className="callout callout-warning" role="note">
        <Info size={20} className="callout-icon" aria-hidden="true" />
        <div>
          <div className="callout-title">
            Illustrative signal only — not live detection.
          </div>
          <p className="callout-body">
            This prototype does not run an AI voice detection model or connect to a live NeuroCall
            API. Triggering Red, Amber, or Green changes only the simulated demo state for{' '}
            <strong>{activeCase.id}</strong>.
          </p>
        </div>
      </div>

      <div className="grid-2">
        {/* Presenter Signal Triggers */}
        <section className="card">
          <div className="card-header">
            <div>
              <p className="eyebrow" style={{ marginBottom: 4 }}>
                Presenter Controls
              </p>
              <h2 className="card-title">Trigger Simulated Signal State</h2>
              <p className="card-subtitle">
                Updates {activeCase.id} ({activeCase.customerRef}) and appends an event to the case
                audit timeline.
              </p>
            </div>
            <span className="badge badge-violet">SIMULATED DEMO SIGNAL</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              type="button"
              className={`btn ${activeCase.signalState === 'green' ? 'btn-success' : ''}`}
              style={{ justifyContent: 'space-between', padding: '14px 16px', textAlign: 'left' }}
              onClick={() => handleTrigger('green')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={18} color="#047857" aria-hidden="true" />
                <span>
                  <strong style={{ display: 'block' }}>
                    Green — No AI-generated voice signal detected
                  </strong>
                  <span style={{ fontSize: '0.79rem', fontWeight: 400, color: 'var(--ink-muted)' }}>
                    Does NOT mean caller is genuine — standard verification still mandatory.
                  </span>
                </span>
              </span>
              {activeCase.signalState === 'green' && (
                <span className="badge badge-success">Active</span>
              )}
            </button>

            <button
              type="button"
              className={`btn ${activeCase.signalState === 'amber' ? 'btn-warning' : ''}`}
              style={{ justifyContent: 'space-between', padding: '14px 16px', textAlign: 'left' }}
              onClick={() => handleTrigger('amber')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={18} color="#b45309" aria-hidden="true" />
                <span>
                  <strong style={{ display: 'block' }}>Amber — Uncertain / review</strong>
                  <span style={{ fontSize: '0.79rem', fontWeight: 400, color: 'var(--ink-muted)' }}>
                    Hold sensitive changes and verify via independent trusted channel.
                  </span>
                </span>
              </span>
              {activeCase.signalState === 'amber' && (
                <span className="badge badge-warning">Active</span>
              )}
            </button>

            <button
              type="button"
              className={`btn ${activeCase.signalState === 'red' ? 'btn-danger' : ''}`}
              style={{ justifyContent: 'space-between', padding: '14px 16px', textAlign: 'left' }}
              onClick={() => handleTrigger('red')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldAlert size={18} color="#b91c1c" aria-hidden="true" />
                <span>
                  <strong style={{ display: 'block' }}>
                    Red — Possible AI-generated voice signal detected
                  </strong>
                  <span style={{ fontSize: '0.79rem', fontWeight: 400, color: 'var(--ink-muted)' }}>
                    Does NOT prove fraud alone. Triggers pause &amp; escalation workflow.
                  </span>
                </span>
              </span>
              {activeCase.signalState === 'red' && <span className="badge badge-danger">Active</span>}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => handleTrigger('none')}
            >
              <Radio size={14} aria-hidden="true" />
              Clear to “No Signal” State
            </button>
          </div>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={autoNotifyOnRed}
                onChange={(e) => setAutoNotifyOnRed(e.target.checked)}
              />
              Auto-notify Trading Alerts review queue when triggering Red signal
            </label>

            <button
              type="button"
              className="btn btn-sm btn-primary"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => escalateFromSupport(activeCase.id)}
            >
              <Activity size={14} aria-hidden="true" />
              Escalate Active Case to Fraud &amp; Trading Alerts Now
            </button>
          </div>
        </section>

        {/* Agent Workflow Preview + Mock Schema */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card-lavender">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Agent Workflow Preview
                </p>
                <h2 className="card-title">How the Signal Appears to Support Agents</h2>
              </div>
              <SignalBadge state={activeCase.signalState} />
            </div>

            <div style={{ marginBottom: 12 }}>
              <SignalSpectrumSvg signalState={activeCase.signalState} />
            </div>

            <div
              style={{
                background: '#ffffff',
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: 16,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 8,
                }}
              >
                <strong>{currentMeta.headline}</strong>
                <span className="badge badge-neutral">Illustrative signal only — not live detection</span>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.87rem', color: 'var(--ink-secondary)' }}>
                {currentMeta.detail}
              </p>
              <div style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--violet-700)' }}>
                Suggested Next Action: {currentMeta.recommendedAction}
              </div>
            </div>

            <div
              style={{
                marginTop: 14,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 10,
                fontSize: '0.82rem',
              }}
            >
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 12,
                }}
              >
                <strong style={{ color: 'var(--green-700)' }}>Green ≠ Proof of Identity</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)' }}>
                  No alert never proves the caller is authentic. Human impersonators and social
                  engineers still fail independent channel verification.
                </p>
              </div>
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 12,
                }}
              >
                <strong style={{ color: 'var(--red-700)' }}>Red ≠ Automated Proof of Fraud</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)' }}>
                  Acoustic noise or codec distortion can affect signals. Always confirm via
                  independent channels and human fraud review.
                </p>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Mock Event Payload Preview</h2>
                <p className="card-subtitle">
                  Conceptual JSON event logged locally to the case record — no real API call is
                  made.
                </p>
              </div>
              <span className="badge badge-neutral">Local Mock Only</span>
            </div>
            <pre
              style={{
                margin: 0,
                padding: 14,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid var(--border-subtle)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
                overflowX: 'auto',
                color: 'var(--ink-secondary)',
              }}
            >
              {JSON.stringify(mockPayload, null, 2)}
            </pre>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Simulated Webhook / SIEM Event Log ({webhookLogs.length})</h2>
                <p className="card-subtitle">
                  Audit log of simulated outbound webhook dispatches persisted in SQLite — no
                  external network call is ever fired.
                </p>
              </div>
              <span className="badge badge-neutral">Simulated Local Log Only</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 260, overflowY: 'auto' }}>
              {webhookLogs.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    background: 'var(--bg-subtle)',
                    fontSize: '0.82rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <strong className="tabular">
                      {entry.id} · {entry.eventType}
                    </strong>
                    <span className="tabular" style={{ color: 'var(--ink-muted)' }}>
                      {entry.timestamp}
                    </span>
                  </div>
                  <div style={{ color: 'var(--ink-muted)', marginTop: 2 }}>
                    Target: {entry.targetChannel} · Case: {entry.caseId} ({entry.customerRef})
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
