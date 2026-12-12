import {
  AlertTriangle,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  Lock,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { buildApiUrl } from '../api/client';
import { useDemoState } from '../context/DemoStateContext';
import { buildPilotBriefMarkdown, triggerTextDownload } from '../utils/exports';

const PODONOS_URL =
  'https://www.podonos.com/blog/audio-deepfake-detection-benchmark-neural-defend-leads';

const PILOT_WORKFLOW_OPTIONS = [
  '2FA Reset & Stolen-Phone Recovery Queue',
  'Registered Phone Number Changes',
  'Independent Trusted-Channel Verification Alignment',
  'Fraud & Trading Ops Review Notification Routing',
  'Post-Call Case Timeline & Audit Export',
];

export function TrustCentreModule() {
  const { pilotScoping, updatePilotScoping, calculatorInputs, backendMode, pushToast } =
    useDemoState();

  const toggleWorkflow = (item: string) => {
    const exists = pilotScoping.includedWorkflows.includes(item);
    const next = exists
      ? pilotScoping.includedWorkflows.filter((w) => w !== item)
      : [...pilotScoping.includedWorkflows, item];
    updatePilotScoping({ includedWorkflows: next });
  };

  const handleDownloadPilotBrief = () => {
    if (backendMode === 'connected') {
      window.open(buildApiUrl('/api/pilot-scoping/export'), '_blank', 'noopener,noreferrer');
      pushToast({
        title: 'Exported Controlled Pilot Brief (.md)',
        detail: 'Generated directly from saved SQLite pilot parameters.',
        tone: 'success',
      });
      return;
    }
    triggerTextDownload(
      'neurocall-controlled-pilot-brief.md',
      buildPilotBriefMarkdown(pilotScoping, calculatorInputs),
      'text/markdown;charset=utf-8',
    );
    pushToast({
      title: 'Downloaded Controlled Pilot Brief (.md)',
      detail: 'Generated locally from pilot scoping & calculator assumptions.',
      tone: 'success',
    });
  };
  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 9 · Benchmark Context, Caveats &amp; Boundaries</p>
          <h1 className="page-title">Benchmark &amp; Trust Centre</h1>
          <p className="page-subtitle">
            Transparent attribution of external benchmark claims alongside clear operational
            caveats, telephony limitations, and product boundaries for UK digital-asset teams.
          </p>
        </div>
        <a
          href={PODONOS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
        >
          Read Podonos Benchmark Source
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      </div>

      {/* Prominent Mandatory Warning */}
      <div className="callout callout-danger" role="alert">
        <AlertTriangle size={22} className="callout-icon" aria-hidden="true" />
        <div>
          <div className="callout-title">
            Benchmark results are not a guarantee of live-call performance.
          </div>
          <p className="callout-body">
            Offline benchmark evaluations measure specific held-out audio datasets at a point in
            time. They do not guarantee detection accuracy on live UK telephone/VoIP support
            calls, crypto-exchange customer cohorts, every language or accent, or unseen synthetic
            voice generators.
          </p>
        </div>
      </div>

      {/* Podonos Benchmark Source Summary */}
      <section className="card-lavender">
        <div className="card-header">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              External Benchmark Claims (Attributed to Podonos Article)
            </p>
            <h2 className="card-title">
              Podonos Audio Deepfake Detection Benchmark — Reported Claims
            </h2>
            <p className="card-subtitle">
              Source:{' '}
              <a href={PODONOS_URL} target="_blank" rel="noopener noreferrer">
                {PODONOS_URL}
              </a>
            </p>
          </div>
          <span className="badge badge-violet">Reported Source Claims</span>
        </div>

        <div className="grid-3">
          <div className="kpi-card">
            <span className="kpi-label">Reported Accuracy (Source Claim)</span>
            <span className="kpi-value tabular" style={{ color: 'var(--violet-700)' }}>
              99.93%
            </span>
            <span className="kpi-foot">
              Reported in the Podonos article for <strong>Arcas 290M</strong> and{' '}
              <strong>Arcas 90M</strong>
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Systems Evaluated (Source Claim)</span>
            <span className="kpi-value tabular">28 Systems</span>
            <span className="kpi-foot">
              Commercial APIs and open models reported on the benchmark leaderboard
            </span>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">Test Set Size (Source Claim)</span>
            <span className="kpi-value tabular">4,524 Files</span>
            <span className="kpi-foot">
              Held-out audio clip evaluation reported in the Podonos benchmark post
            </span>
          </div>
        </div>

        <p style={{ margin: '14px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          <strong>Attribution note:</strong> Figures above summarise claims published in the linked
          Podonos blog post. No additional benchmark metrics have been invented or extrapolated, and
          this prototype does not run any live detection model.
        </p>
      </section>

      {/* Context & Operational Caveats */}
      <section className="card">
        <div className="card-header">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              Evaluation Context &amp; Caveats
            </p>
            <h2 className="card-title">Why Controlled Pilot Testing Matters for Crypto Exchanges</h2>
          </div>
        </div>

        <div className="grid-2">
          <div
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              padding: 16,
              background: 'var(--bg-subtle)',
            }}
          >
            <h3 className="card-title" style={{ fontSize: '0.96rem', marginBottom: 6 }}>
              1. Live Telephony &amp; Codec Degradation
            </h3>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              Standard audio-file benchmarks evaluate recorded formats rather than live cellular or
              VoIP support calls, which introduce narrowband codecs, packet loss, Bluetooth
              artefacts, and ambient station or street noise.
            </p>
          </div>

          <div
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              padding: 16,
              background: 'var(--bg-subtle)',
            }}
          >
            <h3 className="card-title" style={{ fontSize: '0.96rem', marginBottom: 6 }}>
              2. Language &amp; Accent Scope
            </h3>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              The Podonos evaluation uses an English-only benchmark dataset. Performance on
              English-only clips does not guarantee equivalent performance across diverse regional
              UK accents, non-native speakers, or multilingual exchange desks.
            </p>
          </div>

          <div
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              padding: 16,
              background: 'var(--bg-subtle)',
            }}
          >
            <h3 className="card-title" style={{ fontSize: '0.96rem', marginBottom: 6 }}>
              3. Evolving Attack Types &amp; Human Impersonation
            </h3>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              Voice-synthesis and voice-conversion tools evolve continuously. Furthermore, an
              authentic human social engineer (non-AI voice) will trigger no deepfake alert — so
              independent verification remains mandatory on every recovery call.
            </p>
          </div>

          <div
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              padding: 16,
              background: 'var(--bg-subtle)',
            }}
          >
            <h3 className="card-title" style={{ fontSize: '0.96rem', marginBottom: 6 }}>
              4. Decision &amp; Compliance Responsibility
            </h3>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              A voice signal is advisory only — never proof of identity or standalone proof of fraud.
              The exchange retains full responsibility for customer authentication, account-recovery
              decisions, and operational risk controls.
            </p>
          </div>
        </div>
      </section>

      {/* Concept Prototype Architecture Boundaries */}
      <section className="grid-3">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <FileText size={18} color="var(--violet-600)" aria-hidden="true" />
            <h3 className="card-title" style={{ fontSize: '0.96rem' }}>
              Concept Demo Boundaries
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
            Neural Defend / NeuroCall naming is used strictly as a concept sales demonstration. This
            is not an official Neural Defend product interface unless explicitly authorised.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Lock size={18} color="var(--blue-600)" aria-hidden="true" />
            <h3 className="card-title" style={{ fontSize: '0.96rem' }}>
              Zero Real PII or Credentials
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
            All customer references (e.g., DEMO-1042) are synthetic. Passwords, OTPs, seed phrases,
            and wallet recovery phrases are never requested, collected, or stored.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ShieldOff size={18} color="var(--amber-700)" aria-hidden="true" />
            <h3 className="card-title" style={{ fontSize: '0.96rem' }}>
              No Automated Exchange Controls
            </h3>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
            Trading alerts are simulated review notifications only — no live account locks, wallet
            transfers, or trading freezes are executed.
          </p>
        </div>
      </section>

      <div className="callout callout-info">
        <ShieldCheck size={20} className="callout-icon" aria-hidden="true" />
        <div>
          <div className="callout-title">Recommended Next Step: Controlled Pilot Evaluation</div>
          <p className="callout-body">
            For UK exchanges evaluating deepfake voice screening, a shadow-mode or controlled pilot
            on recorded/anonymised support audio helps measure false-positive impact, telephony
            codec behaviour, and agent escalation workflows before any production rollout.
          </p>
        </div>
      </div>

      {/* Interactive Controlled Pilot Scoping Worksheet */}
      <section className="card-lavender" aria-labelledby="pilot-scoping-heading">
        <div className="card-header">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              Controlled Pilot Builder · Persisted in Backend
            </p>
            <h2 id="pilot-scoping-heading" className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ClipboardCheck size={19} color="var(--violet-600)" aria-hidden="true" />
              Controlled Pilot Scoping Worksheet
            </h2>
            <p className="card-subtitle">
              Capture non-PII pilot evaluation parameters with a Head of Fraud Prevention and export
              a structured scoping brief combining workflow scope with buyer assumptions.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadPilotBrief}
          >
            <Download size={15} aria-hidden="true" />
            Download Pilot Brief (.md)
          </button>
        </div>

        <div className="grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="pilot-exchange-profile" className="field-label">
                Exchange / Desk Profile (No Real Customer PII)
              </label>
              <input
                id="pilot-exchange-profile"
                type="text"
                className="input"
                value={pilotScoping.exchangeProfile}
                onChange={(e) => updatePilotScoping({ exchangeProfile: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="pilot-eval-mode" className="field-label">
                Pilot Evaluation Mode
              </label>
              <select
                id="pilot-eval-mode"
                className="select"
                value={pilotScoping.evaluationMode}
                onChange={(e) =>
                  updatePilotScoping({
                    evaluationMode: e.target.value as typeof pilotScoping.evaluationMode,
                  })
                }
              >
                <option value="Shadow Mode (Recorded Audio)">Shadow Mode (Recorded Audio)</option>
                <option value="Controlled Live Queue (Advisory Banner)">
                  Controlled Live Queue (Advisory Banner)
                </option>
              </select>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label htmlFor="pilot-daily-volume" className="field-label">
                  Daily Recovery Call Volume
                </label>
                <input
                  id="pilot-daily-volume"
                  type="number"
                  min={0}
                  step={10}
                  className="input tabular"
                  value={pilotScoping.dailyRecoveryCallVolume}
                  onChange={(e) =>
                    updatePilotScoping({
                      dailyRecoveryCallVolume: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="pilot-duration-weeks" className="field-label">
                  Target Duration (Weeks)
                </label>
                <input
                  id="pilot-duration-weeks"
                  type="number"
                  min={1}
                  max={52}
                  className="input tabular"
                  value={pilotScoping.targetDurationWeeks}
                  onChange={(e) =>
                    updatePilotScoping({
                      targetDurationWeeks: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <span className="field-label">Workflows Included in Pilot Scope</span>
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {PILOT_WORKFLOW_OPTIONS.map((item) => (
                  <label
                    key={item}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}
                  >
                    <input
                      type="checkbox"
                      checked={pilotScoping.includedWorkflows.includes(item)}
                      onChange={() => toggleWorkflow(item)}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="pilot-success-notes" className="field-label">
                Evaluation Success Criteria &amp; Caveats
              </label>
              <textarea
                id="pilot-success-notes"
                className="textarea"
                value={pilotScoping.successCriteriaNote}
                onChange={(e) => updatePilotScoping({ successCriteriaNote: e.target.value })}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
