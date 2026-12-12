import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  FolderKanban,
  MessageSquarePlus,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { SignalBadge } from '../components/common/SignalBadge';
import { FraudStatusPill, PriorityPill } from '../components/common/StatusPill';
import { useDemoState } from '../context/DemoStateContext';
import { ANALYST_OPTIONS } from '../data/seedData';
import type { CasePriority, FraudStatus } from '../types/demo';

export function FraudCentreModule() {
  const {
    cases,
    activeCaseId,
    setActiveCaseId,
    setActiveModule,
    assignAnalyst,
    updateFraudStatus,
    addCaseNote,
  } = useDemoState();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | FraudStatus>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | CasePriority>('All');
  const [noteInput, setNoteInput] = useState('');

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.fraudStatus === statusFilter;
      const matchesSeverity = severityFilter === 'All' || c.priority === severityFilter;
      const matchesQuery =
        q === '' ||
        c.id.toLowerCase().includes(q) ||
        c.customerRef.toLowerCase().includes(q) ||
        c.callerClaim.toLowerCase().includes(q) ||
        c.assignedAnalyst.toLowerCase().includes(q) ||
        c.requestedChanges.some((r) => r.toLowerCase().includes(q));
      return matchesStatus && matchesSeverity && matchesQuery;
    });
  }, [cases, searchQuery, statusFilter, severityFilter]);

  const selectedCase =
    filteredCases.find((c) => c.id === activeCaseId) ??
    cases.find((c) => c.id === activeCaseId) ??
    filteredCases[0] ??
    cases[0];

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !noteInput.trim()) return;
    const author =
      selectedCase.assignedAnalyst !== 'Unassigned'
        ? selectedCase.assignedAnalyst
        : 'Fraud Operations Desk (Demo)';
    if (addCaseNote(selectedCase.id, author, noteInput)) {
      setNoteInput('');
    }
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 3 · Fraud Prevention Queue</p>
          <h1 className="page-title">Fraud Operations Investigation Centre</h1>
          <p className="page-subtitle">
            Triage suspicious account-recovery calls, assign fraud analysts, log investigation
            notes, and track chronological event history.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setActiveModule('cases')}
        >
          <FolderKanban size={15} aria-hidden="true" />
          Inspect Full Case Record
        </button>
      </div>

      {/* Filters Bar */}
      <section className="card" style={{ padding: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1.4fr) repeat(2, minmax(160px, 0.7fr)) auto',
            gap: 12,
            alignItems: 'end',
          }}
        >
          <div className="field">
            <label htmlFor="fraud-search" className="field-label">
              Search Fraud Queue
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
                id="fraud-search"
                type="search"
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Search CASE ID, DEMO ref, caller claim, analyst..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="fraud-severity-filter" className="field-label">
              Severity
            </label>
            <select
              id="fraud-severity-filter"
              className="select"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'All' | CasePriority)}
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="fraud-status-filter" className="field-label">
              Status
            </label>
            <select
              id="fraud-status-filter"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | FraudStatus)}
            >
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="Under Investigation">Under Investigation</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
              <option value="False Alarm">False Alarm</option>
            </select>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => {
              setSearchQuery('');
              setSeverityFilter('All');
              setStatusFilter('All');
            }}
          >
            Clear Filters
          </button>
        </div>
      </section>

      <div className="grid-master-detail">
        {/* Left Queue Table */}
        <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px 12px' }}>
            <h2 className="card-title">Simulated Call Queue ({filteredCases.length})</h2>
            <p className="card-subtitle">Select a case to assign an analyst or update status.</p>
          </div>

          {filteredCases.length === 0 ? (
            <div style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--ink-muted)' }}>
              <p style={{ margin: '0 0 12px' }}>
                No simulated cases match the active search or filters.
              </p>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  setSearchQuery('');
                  setSeverityFilter('All');
                  setStatusFilter('All');
                }}
              >
                Reset Queue Filters
              </button>
            </div>
          ) : (
            <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Case &amp; Customer</th>
                    <th>Signal (Simulated)</th>
                    <th>Severity &amp; Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCases.map((c) => {
                    const isSelected = selectedCase?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        className={`clickable ${isSelected ? 'selected' : ''}`}
                        onClick={() => setActiveCaseId(c.id)}
                      >
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--ink-primary)' }} className="tabular">
                            {c.id}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                            {c.customerRef} · “{c.callerClaim}”
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ink-subtle)', marginTop: 3 }}>
                            Analyst: {c.assignedAnalyst}
                          </div>
                        </td>
                        <td>
                          <SignalBadge state={c.signalState} compact />
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-start' }}>
                            <PriorityPill priority={c.priority} />
                            <FraudStatusPill status={c.fraudStatus} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Investigation Detail */}
        {selectedCase && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="card">
              <div className="card-header">
                <div>
                  <p className="eyebrow" style={{ marginBottom: 4 }}>
                    Selected Case Investigation
                  </p>
                  <h2 className="card-title tabular">
                    {selectedCase.id} · {selectedCase.customerRef}
                  </h2>
                  <p className="card-subtitle">
                    {selectedCase.callTime} · Requests: {selectedCase.requestedChanges.join(', ')}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <PriorityPill priority={selectedCase.priority} />
                  <FraudStatusPill status={selectedCase.fraudStatus} />
                </div>
              </div>

              <div className="grid-2" style={{ gap: 14, marginBottom: 16 }}>
                <div className="field">
                  <label htmlFor="assign-analyst-select" className="field-label">
                    Assign Fraud Analyst
                  </label>
                  <select
                    id="assign-analyst-select"
                    className="select"
                    value={selectedCase.assignedAnalyst}
                    onChange={(e) => assignAnalyst(selectedCase.id, e.target.value)}
                  >
                    {ANALYST_OPTIONS.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>
                    Simulated Signal State
                  </div>
                  <SignalBadge state={selectedCase.signalState} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-warning"
                  onClick={() => updateFraudStatus(selectedCase.id, 'Under Investigation')}
                >
                  <UserCheck size={14} aria-hidden="true" />
                  Mark Under Investigation
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => updateFraudStatus(selectedCase.id, 'Escalated')}
                >
                  <ShieldAlert size={14} aria-hidden="true" />
                  Escalate Case
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  onClick={() => updateFraudStatus(selectedCase.id, 'Resolved')}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Resolve Case
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => updateFraudStatus(selectedCase.id, 'False Alarm')}
                >
                  <AlertOctagon size={14} aria-hidden="true" />
                  Mark as False Alarm
                </button>
              </div>

              {/* Investigation Note Form */}
              <form onSubmit={handleNoteSubmit} style={{ marginTop: 18 }}>
                <label htmlFor="fraud-note-input" className="field-label" style={{ display: 'block', marginBottom: 6 }}>
                  Add Investigation Note (Local Demo Only)
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <textarea
                    id="fraud-note-input"
                    className="textarea"
                    style={{ flex: 1, minWidth: 220, minHeight: 68 }}
                    placeholder="Record independent channel callback outcome, risk observations, or handoff notes..."
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!noteInput.trim()}
                  >
                    <MessageSquarePlus size={15} aria-hidden="true" />
                    Save Note
                  </button>
                </div>
              </form>
            </section>

            {/* Visible Event History */}
            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Visible Event History ({selectedCase.timeline.length})</h3>
                  <p className="card-subtitle">
                    Chronological log of signals, verification updates, analyst assignments, and
                    queue actions.
                  </p>
                </div>
              </div>
              <div className="timeline">
                {selectedCase.timeline.map((ev) => (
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
