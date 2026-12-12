import { useState } from 'react';
import {
  AlertOctagon,
  BadgeCheck,
  CheckCircle2,
  Clock,
  FolderKanban,
  PhoneCall,
  ShieldAlert,
  ShieldOff,
  XCircle,
} from 'lucide-react';
import { CircularGauge } from '../components/common/CircularGauge';
import { SignalBadge } from '../components/common/SignalBadge';
import { VerificationStatusPill } from '../components/common/StatusPill';
import { useDemoState } from '../context/DemoStateContext';
import type { VerificationCheckId, VerificationStatus } from '../types/demo';

export function VerificationModule() {
  const { activeCase, updateVerificationItem, setActiveModule } = useDemoState();
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const passedCount = activeCase.verificationChecklist.filter((i) => i.status === 'passed').length;
  const failedCount = activeCase.verificationChecklist.filter((i) => i.status === 'failed').length;
  const pendingCount = activeCase.verificationChecklist.filter((i) => i.status === 'pending').length;

  const handleStatusChange = (checkId: VerificationCheckId, status: VerificationStatus) => {
    const noteText = notesDraft[checkId];
    updateVerificationItem(activeCase.id, checkId, status, noteText);
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 2 · Independent Customer Verification</p>
          <h1 className="page-title">Trusted-Channel Verification Checklist</h1>
          <p className="page-subtitle">
            Verification must use an independent trusted channel — especially when a caller claims
            their phone was stolen. Never rely on voice quality or knowledge-based details alone.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            onClick={() => setActiveModule('live-calls')}
          >
            <PhoneCall size={15} aria-hidden="true" />
            Return to Live Call
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setActiveModule('cases')}
          >
            <FolderKanban size={15} aria-hidden="true" />
            View Case Record
          </button>
        </div>
      </div>

      {/* Mandatory Security Guardrail Banner */}
      <div className="callout callout-danger" role="alert">
        <ShieldAlert size={20} className="callout-icon" aria-hidden="true" />
        <div>
          <div className="callout-title">
            Strict Credential Boundary — Do Not Request or Store Secrets
          </div>
          <p className="callout-body">
            Agents must <strong>never</strong> request, display, collect, or store passwords,
            one-time passcodes (OTPs), seed phrases, or wallet recovery phrases. Never ask
            customers to read out an OTP during a support call.
          </p>
        </div>
      </div>

      <div className="callout callout-info">
        <BadgeCheck size={20} className="callout-icon" aria-hidden="true" />
        <div>
          <div className="callout-title">
            Why Independent Channels Matter When a Phone Is Reported Stolen
          </div>
          <p className="callout-body">
            When a caller says <em>“{activeCase.callerClaim}”</em>, the caller may be attempting to
            bypass device-bound MFA or SIM-swap controls. Verification must go through an already
            trusted channel on file before the support contact — never a phone number supplied
            during the call.
          </p>
        </div>
      </div>

      <div className="grid-sidebar-split">
        {/* Main Independent Verification Checklist */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Strong Independent Checks for {activeCase.customerRef} ({activeCase.id})
              </h2>
              <p className="card-subtitle">
                Update each check to Pending, Passed, or Failed. Every change is timestamped in the
                case event timeline.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <CircularGauge
                value={passedCount}
                max={activeCase.verificationChecklist.length}
                size={76}
                strokeWidth={7}
                accentColor={
                  passedCount === activeCase.verificationChecklist.length
                    ? '#059669'
                    : failedCount > 0
                      ? '#dc2626'
                      : 'var(--violet-600)'
                }
                centerLabel={`${passedCount}/${activeCase.verificationChecklist.length}`}
                subLabel="Passed"
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-success tabular">{passedCount} Passed</span>
                <span className="badge badge-neutral tabular">{pendingCount} Pending</span>
                <span className="badge badge-danger tabular">{failedCount} Failed</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {activeCase.verificationChecklist.map((item) => (
              <div
                key={item.id}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 14,
                  padding: 16,
                  background:
                    item.status === 'passed'
                      ? 'var(--green-100)'
                      : item.status === 'failed'
                        ? 'var(--red-100)'
                        : 'var(--bg-lavender-soft)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.96rem', color: 'var(--ink-primary)' }}>
                        {item.label}
                      </strong>
                      <VerificationStatusPill status={item.status} />
                    </div>
                    <p style={{ margin: '6px 0 4px', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                      {item.description}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      Channel Rule: {item.channelNote}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${item.status === 'pending' ? 'btn-primary' : ''}`}
                      onClick={() => handleStatusChange(item.id, 'pending')}
                    >
                      <Clock size={13} aria-hidden="true" />
                      Pending
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${item.status === 'passed' ? 'btn-success' : ''}`}
                      onClick={() => handleStatusChange(item.id, 'passed')}
                    >
                      <CheckCircle2 size={13} aria-hidden="true" />
                      Pass
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${item.status === 'failed' ? 'btn-danger' : ''}`}
                      onClick={() => handleStatusChange(item.id, 'failed')}
                    >
                      <XCircle size={13} aria-hidden="true" />
                      Fail
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 12,
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <input
                    type="text"
                    className="input"
                    style={{ flex: 1, minWidth: 'min(200px, 100%)', padding: '6px 10px', fontSize: '0.83rem' }}
                    placeholder="Optional agent verification note (never enter OTPs or passwords)..."
                    aria-label={`Verification note for ${item.label}`}
                    value={notesDraft[item.id] ?? item.note}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                  />
                  {item.updatedAt && (
                    <span className="tabular" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      Updated: {item.updatedAt}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: Synthetic Customer Record + Weak KBA Guidance */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Synthetic Record Only
                </p>
                <h2 className="card-title">Dummy Account Metadata</h2>
              </div>
              <SignalBadge state={activeCase.signalState} compact />
            </div>

            <div className="meta-list" style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <div className="meta-item-label">Customer Reference</div>
                <div className="meta-item-value tabular">{activeCase.customerRef}</div>
              </div>
              <div>
                <div className="meta-item-label">Account Tier &amp; Tenure</div>
                <div className="meta-item-value">
                  {activeCase.customerTier} · {activeCase.accountTenure}
                </div>
              </div>
              <div>
                <div className="meta-item-label">Previously Registered Device</div>
                <div className="meta-item-value">{activeCase.registeredDeviceLabel}</div>
              </div>
              <div>
                <div className="meta-item-label">Previously Verified Backup Email</div>
                <div className="meta-item-value">{activeCase.backupContactChannel}</div>
              </div>
              <div>
                <div className="meta-item-label">Sensitive Credentials Stored</div>
                <div className="meta-item-value" style={{ color: 'var(--green-700)' }}>
                  None — Passwords, OTPs &amp; Seed Phrases Prohibited
                </div>
              </div>
            </div>
          </section>

          <section
            className="card"
            style={{
              background: 'var(--amber-100)',
              borderColor: 'var(--amber-200)',
            }}
          >
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldOff size={18} color="#b45309" aria-hidden="true" />
                <h2 className="card-title" style={{ color: '#78350f' }}>
                  Weak Knowledge-Based Questions (Not Strong Auth)
                </h2>
              </div>
              <span className="badge badge-warning">Insufficient Alone</span>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#78350f' }}>
              The synthetic fields below illustrate commonly leaked personal details. Agents must{' '}
              <strong>never</strong> approve a 2FA reset or phone-number change based on these
              answers:
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                background: '#ffffff',
                border: '1px solid var(--amber-200)',
                borderRadius: 10,
                padding: 12,
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>
                  <strong>Date of Birth (Synthetic):</strong> 14 May 1989
                </span>
                <span className="badge badge-warning">Weak KBA</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>
                  <strong>Family-Member Detail (Synthetic):</strong> Mother’s surname “Whitaker”
                </span>
                <span className="badge badge-warning">Weak KBA</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#92400e', fontSize: '0.78rem', marginTop: 4 }}>
                <AlertOctagon size={14} aria-hidden="true" />
                <span>
                  Often obtainable from public records, social media, or historic third-party leaks.
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
