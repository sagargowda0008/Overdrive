import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  Lock,
  PauseCircle,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  PhoneOff,
  Play,
  PlusCircle,
  Radio,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { CallStatusPill, FraudStatusPill, PriorityPill } from '../components/common/StatusPill';
import { SignalBadge } from '../components/common/SignalBadge';
import { SignalSpectrumSvg } from '../components/common/SignalSpectrumSvg';
import { useDemoState } from '../context/DemoStateContext';
import type { SignalState } from '../types/demo';
import { SIGNAL_META } from '../utils/formatters';

const WAVEFORM_HEIGHTS = [
  16, 28, 42, 22, 48, 34, 18, 44, 52, 26, 38, 20, 46, 30, 14, 40, 50, 24, 36, 18, 44, 32, 20, 46,
  26, 38, 16, 34, 48, 22,
];

export function LiveCallsModule() {
  const {
    activeCase,
    setActiveModule,
    triggerSignal,
    setCallStatus,
    pauseSensitiveChanges,
    escalateFromSupport,
    replayIncomingCall,
    launchNewScenarioCall,
    pushToast,
  } = useDemoState();

  const [demoRunning, setDemoRunning] = useState(false);
  const [visibleLinesCount, setVisibleLinesCount] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearProgressionTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearProgressionTimers();
    };
  }, []);

  useEffect(() => {
    clearProgressionTimers();
    setDemoRunning(false);
    setVisibleLinesCount(null);
  }, [activeCase.id]);

  const stopLiveProgression = () => {
    clearProgressionTimers();
    setDemoRunning(false);
    setVisibleLinesCount(null);
  };

  const runLiveProgression = () => {
    clearProgressionTimers();
    setDemoRunning(true);
    setVisibleLinesCount(1);
    replayIncomingCall(activeCase.id);

    const t1 = window.setTimeout(() => {
      setCallStatus(activeCase.id, 'active');
      setVisibleLinesCount(2);
    }, 900);

    const t2 = window.setTimeout(() => {
      setVisibleLinesCount(3);
      triggerSignal(activeCase.id, 'amber', 'Live Calls');
    }, 2200);

    const t3 = window.setTimeout(() => {
      setVisibleLinesCount(null);
      triggerSignal(activeCase.id, 'red', 'Live Calls', true);
      setDemoRunning(false);
      pushToast({
        title: 'Live call scenario ready for agent action',
        detail: 'Next: Pause Sensitive Changes, Verify Independently, or Escalate.',
        tone: 'danger',
      });
    }, 3600);

    timersRef.current = [t1, t2, t3];
  };

  const displayedTranscript =
    visibleLinesCount !== null
      ? activeCase.transcript.slice(0, visibleLinesCount)
      : activeCase.transcript;

  const signalMeta = SIGNAL_META[activeCase.signalState];
  const isWaveActive = activeCase.callStatus === 'active' || activeCase.callStatus === 'incoming';

  const waveColor =
    activeCase.signalState === 'red'
      ? '#dc2626'
      : activeCase.signalState === 'amber'
        ? '#d97706'
        : activeCase.signalState === 'green'
          ? '#059669'
          : 'var(--violet-600)';

  const signalBannerClass =
    activeCase.signalState === 'red'
      ? 'callout callout-danger'
      : activeCase.signalState === 'amber'
        ? 'callout callout-warning'
        : activeCase.signalState === 'green'
          ? 'callout callout-success'
          : 'callout';

  const passedChecks = activeCase.verificationChecklist.filter((i) => i.status === 'passed').length;

  const handleSignalTrigger = (state: SignalState) => {
    triggerSignal(activeCase.id, state, 'Live Calls');
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 1 · Support Agent Desktop</p>
          <h1 className="page-title">Live Account-Recovery Call Workspace</h1>
          <p className="page-subtitle">
            Simulated customer-support workspace demonstrating how an advisory voice signal pauses
            risky account-recovery changes and triggers independent verification.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {demoRunning ? (
            <button type="button" className="btn btn-danger" onClick={stopLiveProgression}>
              <Square size={14} aria-hidden="true" />
              Stop Live Walkthrough
            </button>
          ) : (
            <button type="button" className="btn btn-blue" onClick={runLiveProgression}>
              <Play size={15} aria-hidden="true" />
              Run Live Call Progression
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => {
              stopLiveProgression();
              replayIncomingCall(activeCase.id);
            }}
          >
            <Play size={15} aria-hidden="true" />
            Replay Call Scenario
          </button>
          <button type="button" className="btn btn-primary" onClick={launchNewScenarioCall}>
            <PlusCircle size={15} aria-hidden="true" />
            New Simulated Call
          </button>
        </div>
      </div>

      {/* Signal Alert Banner */}
      <div className={signalBannerClass} role="region" aria-label="Simulated NeuroCall Signal Banner">
        <div className="callout-icon">
          {activeCase.signalState === 'red' ? (
            <ShieldAlert size={20} />
          ) : activeCase.signalState === 'amber' ? (
            <AlertTriangle size={20} />
          ) : (
            <Radio size={20} />
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 4,
            }}
          >
            <div className="callout-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{signalMeta.headline}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-violet">SIMULATED DEMO SIGNAL</span>
              {activeCase.signalTimestamp && (
                <span className="badge badge-neutral tabular">
                  <Clock size={12} aria-hidden="true" />
                  {activeCase.signalTimestamp}
                </span>
              )}
            </div>
          </div>
          <p className="callout-body">{signalMeta.detail}</p>
          <p className="callout-body" style={{ marginTop: 6, fontWeight: 600 }}>
            Recommended guidance: {signalMeta.recommendedAction}
          </p>
        </div>
      </div>

      <div className="grid-sidebar-split">
        {/* Left Column: Call Simulation + Transcript + Quick Presenter Signal Trigger */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Incoming Call Simulation
                </p>
                <h2 className="card-title">
                  {activeCase.customerRef} — Account Recovery Queue
                </h2>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <CallStatusPill status={activeCase.callStatus} />
                <SignalBadge state={activeCase.signalState} compact />
              </div>
            </div>

            <div className="waveform-box">
              <div style={{ marginBottom: 12 }}>
                <SignalSpectrumSvg signalState={activeCase.signalState} active={isWaveActive} />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  Decorative Call Audio Visualisation — No Live Audio Processing
                </span>
                <span className="tabular" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  Call Time: {activeCase.callTime}
                </span>
              </div>

              <div className="waveform-bars" aria-hidden="true">
                {WAVEFORM_HEIGHTS.map((h, idx) => (
                  <div
                    key={idx}
                    className={`waveform-bar ${isWaveActive ? 'animating' : 'idle'}`}
                    style={{
                      height: `${h}px`,
                      backgroundColor: waveColor,
                      animationDelay: `${(idx % 7) * 0.14}s`,
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {activeCase.callStatus === 'incoming' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => setCallStatus(activeCase.id, 'active')}
                  >
                    <PhoneIncoming size={14} aria-hidden="true" />
                    Answer Simulated Call
                  </button>
                )}
                {activeCase.callStatus !== 'active' && activeCase.callStatus !== 'incoming' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-blue"
                    onClick={() => setCallStatus(activeCase.id, 'active')}
                  >
                    <PhoneCall size={14} aria-hidden="true" />
                    Resume Call
                  </button>
                )}
                {activeCase.callStatus !== 'on_hold' && activeCase.callStatus !== 'ended' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setCallStatus(activeCase.id, 'on_hold')}
                  >
                    <PauseCircle size={14} aria-hidden="true" />
                    Place On Hold
                  </button>
                )}
                {activeCase.callStatus !== 'ended' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => setCallStatus(activeCase.id, 'ended')}
                  >
                    <PhoneOff size={14} aria-hidden="true" />
                    End Call
                  </button>
                )}
              </div>
            </div>

            {/* Simulated Signal Switcher for Presenter */}
            <div
              style={{
                marginTop: 16,
                padding: 14,
                borderRadius: 12,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-lavender-soft)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 10,
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                  Presenter Signal Simulator (Syncs with Signal Demo)
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Illustrative signal only — not live detection
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${activeCase.signalState === 'none' ? 'btn-primary' : ''}`}
                  onClick={() => handleSignalTrigger('none')}
                >
                  No Signal
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activeCase.signalState === 'green' ? 'btn-success' : ''}`}
                  onClick={() => handleSignalTrigger('green')}
                >
                  Green (No AI Signal)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activeCase.signalState === 'amber' ? 'btn-warning' : ''}`}
                  onClick={() => handleSignalTrigger('amber')}
                >
                  Amber (Uncertain)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activeCase.signalState === 'red' ? 'btn-danger' : ''}`}
                  onClick={() => handleSignalTrigger('red')}
                >
                  Red (Possible AI Voice)
                </button>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Simulated Call Transcript</h2>
                <p className="card-subtitle">
                  Text-only simulated dialogue. No real audio capture or voice biometrics stored.
                </p>
              </div>
            </div>
            <div className="transcript-list">
              {displayedTranscript.map((line, index) => (
                <div
                  key={`${line.time}-${index}`}
                  className={`transcript-bubble ${
                    line.speaker === 'Caller'
                      ? 'caller'
                      : line.speaker === 'Agent'
                        ? 'agent'
                        : ''
                  }`}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: 'var(--ink-muted)',
                      marginBottom: 4,
                    }}
                  >
                    <span>{line.speaker}</span>
                    <span className="tabular">{line.time}</span>
                  </div>
                  <div>{line.text}</div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Customer Record + Requested Changes + Agent Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Synthetic Customer Reference
                </p>
                <h2 className="card-title">
                  {activeCase.customerRef} · {activeCase.id}
                </h2>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <PriorityPill priority={activeCase.priority} />
                <FraudStatusPill status={activeCase.fraudStatus} />
              </div>
            </div>

            <div className="meta-list">
              <div>
                <div className="meta-item-label">Caller Claim</div>
                <div className="meta-item-value" style={{ color: 'var(--red-700)' }}>
                  “{activeCase.callerClaim}”
                </div>
              </div>
              <div>
                <div className="meta-item-label">Customer Tier (Fake)</div>
                <div className="meta-item-value">{activeCase.customerTier}</div>
              </div>
              <div>
                <div className="meta-item-label">Enrolled Device (Fake)</div>
                <div className="meta-item-value">{activeCase.registeredDeviceLabel}</div>
              </div>
              <div>
                <div className="meta-item-label">Registered Backup Channel</div>
                <div className="meta-item-value">{activeCase.backupContactChannel}</div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="meta-item-label">Linked Exchange Activity (Review Notice Only)</div>
                <div className="meta-item-value">{activeCase.linkedTransactionSummary}</div>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <div className="meta-item-label" style={{ marginBottom: 8 }}>
                Requested Sensitive Changes
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {activeCase.requestedChanges.map((change) => (
                  <span key={change} className="badge badge-violet">
                    <Lock size={12} aria-hidden="true" />
                    {change}
                  </span>
                ))}
              </div>
              <p
                style={{
                  margin: '10px 0 0',
                  fontSize: '0.8rem',
                  color: activeCase.sensitiveChangesPaused ? 'var(--amber-700)' : 'var(--ink-muted)',
                  fontWeight: activeCase.sensitiveChangesPaused ? 700 : 400,
                }}
              >
                {activeCase.sensitiveChangesPaused
                  ? 'Account-recovery changes are PAUSED in demo state. Never modifies real customer accounts.'
                  : 'Demo safeguard: buttons never execute real account, 2FA, or phone modifications.'}
              </p>
            </div>
          </section>

          <section className="card-lavender">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Recommended Agent Actions
                </p>
                <h2 className="card-title">Human-in-the-Loop Decision Controls</h2>
                <p className="card-subtitle">
                  A voice signal never makes automated account decisions. The exchange remains
                  responsible for every action.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn btn-warning"
                style={{ justifyContent: 'space-between' }}
                onClick={() => pauseSensitiveChanges(activeCase.id, 'Live Calls')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <PauseCircle size={17} aria-hidden="true" />
                  {activeCase.sensitiveChangesPaused
                    ? 'Sensitive Changes Paused (Demo State Active)'
                    : '1. Pause Sensitive Changes'}
                </span>
                <span className="badge badge-warning">
                  {activeCase.sensitiveChangesPaused ? 'Paused' : 'Hold 2FA / Phone'}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-primary"
                style={{ justifyContent: 'space-between' }}
                onClick={() => setActiveModule('verification')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <BadgeCheck size={17} aria-hidden="true" />
                  2. Verify Independently ({passedChecks}/4 Passed)
                </span>
                <span className="badge badge-violet">Trusted Channel</span>
              </button>

              <button
                type="button"
                className="btn btn-danger"
                style={{ justifyContent: 'space-between' }}
                onClick={() => escalateFromSupport(activeCase.id)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <PhoneForwarded size={17} aria-hidden="true" />
                  3. Escalate to Fraud &amp; Trading Ops
                </span>
                <span className="badge badge-danger">Notify Ops Queues</span>
              </button>
            </div>

            <div
              className="callout callout-info"
              style={{ marginTop: 16, padding: '10px 12px', fontSize: '0.8rem' }}
            >
              <Lock size={16} className="callout-icon" aria-hidden="true" />
              <p className="callout-body">
                <strong>Policy Reminder:</strong> Never ask callers to read out SMS/authenticator
                OTPs, passwords, seed phrases, or wallet recovery phrases.
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
