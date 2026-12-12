import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Copy,
  Download,
  MessageSquarePlus,
  Search,
} from 'lucide-react';
import { buildApiUrl } from '../api/client';
import { SignalBadge } from '../components/common/SignalBadge';
import {
  FraudStatusPill,
  PriorityPill,
  VerificationStatusPill,
} from '../components/common/StatusPill';
import { useDemoState } from '../context/DemoStateContext';
import { ANALYST_OPTIONS, DECISION_OPTIONS } from '../data/seedData';
import type { CasePriority } from '../types/demo';
import { buildCaseAuditMarkdown, triggerTextDownload } from '../utils/exports';

export function CasesModule() {
  const {
    cases,
    activeCaseId,
    setActiveCaseId,
    setActiveModule,
    assignAnalyst,
    updateCasePriority,
    updateCaseDecision,
    addCaseNote,
    pushToast,
    backendMode,
  } = useDemoState();

  const [query, setQuery] = useState('');
  const [noteText, setNoteText] = useState('');

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.customerRef.toLowerCase().includes(q) ||
        c.finalDecision.toLowerCase().includes(q) ||
        c.callerClaim.toLowerCase().includes(q),
    );
  }, [cases, query]);

  const selected =
    filteredCases.find((c) => c.id === activeCaseId) ??
    cases.find((c) => c.id === activeCaseId) ??
    filteredCases[0] ??
    cases[0];

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    if (addCaseNote(selected.id, 'Case Reviewer (Demo)', noteText)) {
      setNoteText('');
    }
  };

  const handleDownloadAuditReport = (format: 'md' | 'json') => {
    if (!selected) return;
    if (backendMode === 'connected') {
      const url = buildApiUrl(
        `/api/cases/${encodeURIComponent(selected.id)}/export?format=${format}`,
      );
      window.open(url, '_blank', 'noopener,noreferrer');
      pushToast({
        title: `Exported ${selected.id} (${format.toUpperCase()})`,
        detail: 'Generated directly from backend SQLite audit record.',
        tone: 'success',
      });
      return;
    }

    if (format === 'json') {
      triggerTextDownload(
        `${selected.id.toLowerCase()}-audit.json`,
        JSON.stringify(
          {
            demoNotice: 'SIMULATED DEMO CASE SUMMARY — NO REAL PERSONAL DATA',
            exportedAt: new Date().toISOString(),
            case: selected,
          },
          null,
          2,
        ),
        'application/json;charset=utf-8',
      );
    } else {
      triggerTextDownload(
        `${selected.id.toLowerCase()}-audit-report.md`,
        buildCaseAuditMarkdown(selected),
        'text/markdown;charset=utf-8',
      );
    }
    pushToast({
      title: `Downloaded ${selected.id} audit report (.${format})`,
      detail: 'Generated locally from demo state.',
      tone: 'success',
    });
  };

  const handleCopySummary = async () => {
    if (!selected) return;
    const summary = {
      demoNotice: 'SIMULATED DEMO CASE SUMMARY — NO REAL PERSONAL DATA',
      caseId: selected.id,
      customerRef: selected.customerRef,
      callTime: selected.callTime,
      requestType: selected.requestedChanges,
      simulatedVoiceSignal: selected.signalState,
      signalTimestamp: selected.signalTimestamp,
      verificationChecklist: selected.verificationChecklist.map((v) => ({
        check: v.label,
        status: v.status,
      })),
      assignedAgent: selected.assignedAgent,
      assignedAnalyst: selected.assignedAnalyst,
      priority: selected.priority,
      fraudStatus: selected.fraudStatus,
      finalDecision: selected.finalDecision,
      timelineEvents: selected.timeline.length,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(summary, null, 2));
      pushToast({
        title: `Copied local summary for ${selected.id}`,
        detail: 'Simulated JSON summary copied to clipboard.',
        tone: 'success',
      });
    } catch {
      pushToast({
        title: 'Clipboard access unavailable',
        detail: 'View full case details directly on screen.',
        tone: 'info',
      });
    }
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 5 · Audit &amp; Case Records</p>
          <h1 className="page-title">Case Management &amp; Event Timeline</h1>
          <p className="page-subtitle">
            Complete local audit trail connecting call metadata, simulated voice signals,
            independent verification statuses, analyst assignments, notes, and final decision.
          </p>
        </div>
        {selected && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={handleCopySummary}>
              <Copy size={15} aria-hidden="true" />
              Copy Case Summary
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => handleDownloadAuditReport('json')}
            >
              <Download size={15} aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleDownloadAuditReport('md')}
            >
              <Download size={15} aria-hidden="true" />
              Audit Report (.md)
            </button>
          </div>
        )}
      </div>

      <div className="grid-master-detail">
        {/* Left Case Selector List */}
        <section className="card">
          <div className="field" style={{ marginBottom: 14 }}>
            <label htmlFor="case-search-input" className="field-label">
              Filter Demo Cases
            </label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--ink-subtle)',
                }}
                aria-hidden="true"
              />
              <input
                id="case-search-input"
                type="search"
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Search case ID or DEMO reference..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredCases.length === 0 ? (
            <div style={{ padding: '18px 8px', textAlign: 'center', color: 'var(--ink-muted)' }}>
              <p style={{ margin: '0 0 10px' }}>No matching demo cases.</p>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setQuery('')}
              >
                Show All Cases
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredCases.map((c) => {
                const isSelected = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCaseId(c.id)}
                    style={{
                      textAlign: 'left',
                      padding: 14,
                      borderRadius: 12,
                      border: isSelected
                        ? '1px solid var(--violet-600)'
                        : '1px solid var(--border-subtle)',
                      background: isSelected ? 'var(--violet-100)' : '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        width: '100%',
                      }}
                    >
                      <strong className="tabular" style={{ color: 'var(--ink-primary)' }}>
                        {c.id}
                      </strong>
                      <PriorityPill priority={c.priority} />
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                      Customer: <span className="tabular">{c.customerRef}</span> · {c.callTime}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <SignalBadge state={c.signalState} compact />
                      <FraudStatusPill status={c.fraudStatus} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Case Record Details */}
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="card">
              <div className="card-header">
                <div>
                  <p className="eyebrow" style={{ marginBottom: 4 }}>
                    Synthetic Case File · Local Prototype Data Only
                  </p>
                  <h2 className="card-title tabular">
                    {selected.id} — {selected.customerRef}
                  </h2>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <SignalBadge state={selected.signalState} />
                  <FraudStatusPill status={selected.fraudStatus} />
                </div>
              </div>

              <div className="meta-list">
                <div>
                  <div className="meta-item-label">Call Time</div>
                  <div className="meta-item-value tabular">{selected.callTime}</div>
                </div>
                <div>
                  <div className="meta-item-label">Request Type</div>
                  <div className="meta-item-value">{selected.requestedChanges.join(', ')}</div>
                </div>
                <div>
                  <div className="meta-item-label">Assigned Support Agent</div>
                  <div className="meta-item-value">{selected.assignedAgent}</div>
                </div>
                <div>
                  <div className="meta-item-label">Simulated Signal Timestamp</div>
                  <div className="meta-item-value tabular">
                    {selected.signalTimestamp ?? 'No signal triggered yet'}
                  </div>
                </div>
              </div>

              <div
                className="grid-3"
                style={{
                  marginTop: 18,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border-subtle)',
                  gap: 12,
                }}
              >
                <div className="field">
                  <label htmlFor="case-analyst-select" className="field-label">
                    Fraud Analyst
                  </label>
                  <select
                    id="case-analyst-select"
                    className="select"
                    value={selected.assignedAnalyst}
                    onChange={(e) => assignAnalyst(selected.id, e.target.value)}
                  >
                    {ANALYST_OPTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="case-priority-select" className="field-label">
                    Priority
                  </label>
                  <select
                    id="case-priority-select"
                    className="select"
                    value={selected.priority}
                    onChange={(e) => updateCasePriority(selected.id, e.target.value as CasePriority)}
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="case-decision-select" className="field-label">
                    Final Decision
                  </label>
                  <select
                    id="case-decision-select"
                    className="select"
                    value={selected.finalDecision}
                    onChange={(e) => updateCaseDecision(selected.id, e.target.value)}
                  >
                    {DECISION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Verification Checklist Summary */}
            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Verification Checklist Status</h3>
                  <p className="card-subtitle">
                    Synchronised live with the Customer Verification module.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setActiveModule('verification')}
                >
                  <BadgeCheck size={14} aria-hidden="true" />
                  Update Checks
                </button>
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                {selected.verificationChecklist.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      padding: '10px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{item.label}</span>
                    <VerificationStatusPill status={item.status} />
                  </div>
                ))}
              </div>
            </section>

            {/* Notes + Event Timeline */}
            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Case Notes &amp; Event Timeline</h3>
                  <p className="card-subtitle">
                    Every signal trigger, verification check, analyst note, and ops escalation.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveNote} style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="input"
                    style={{ flex: 1, minWidth: 'min(220px, 100%)' }}
                    aria-label="Add case note"
                    placeholder="Add case review note (local prototype storage only)..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" disabled={!noteText.trim()}>
                    <MessageSquarePlus size={15} aria-hidden="true" />
                    Add Note
                  </button>
                </div>
              </form>

              {selected.notes.length > 0 && (
                <div style={{ marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="meta-item-label">Recorded Notes ({selected.notes.length})</div>
                  {selected.notes.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        background: 'var(--bg-lavender-soft)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                        padding: '10px 12px',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.76rem',
                          color: 'var(--ink-muted)',
                          marginBottom: 4,
                        }}
                      >
                        <strong>{n.author}</strong>
                        <span className="tabular">{n.timestamp}</span>
                      </div>
                      <div>{n.text}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="meta-item-label" style={{ marginBottom: 10 }}>
                Chronological Event Timeline ({selected.timeline.length})
              </div>
              <div className="timeline">
                {selected.timeline.map((ev) => (
                  <div key={ev.id} className={`timeline-item tone-${ev.tone}`}>
                    <div className="timeline-top">
                      <span className="timeline-action">{ev.action}</span>
                      <span className="timeline-meta tabular">
                        {ev.module} · {ev.timestamp}
                      </span>
                    </div>
                    <p className="timeline-detail">{ev.detail}</p>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)', marginTop: 4 }}>
                      Actor: {ev.actor}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
