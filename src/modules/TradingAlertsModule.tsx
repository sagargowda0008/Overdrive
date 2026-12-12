import { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Eye,
  FolderKanban,
  ShieldAlert,
  ShieldOff,
} from 'lucide-react';
import { TradingAlertStatusPill } from '../components/common/StatusPill';
import { useDemoState } from '../context/DemoStateContext';
import type { TradingAlertStatus, TradingAlertType } from '../types/demo';

export function TradingAlertsModule() {
  const {
    tradingAlerts,
    updateTradingAlertStatus,
    setActiveCaseId,
    setActiveModule,
  } = useDemoState();

  const [statusFilter, setStatusFilter] = useState<'All' | TradingAlertStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | TradingAlertType>('All');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filteredAlerts = useMemo(() => {
    return tradingAlerts.filter((a) => {
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      const matchType = typeFilter === 'All' || a.alertType === typeFilter;
      return matchStatus && matchType;
    });
  }, [tradingAlerts, statusFilter, typeFilter]);

  const handleOpenCase = (caseId: string) => {
    setActiveCaseId(caseId);
    setActiveModule('cases');
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 4 · Trading &amp; Settlement Review Notifications</p>
          <h1 className="page-title">Trader &amp; Transaction Alerts</h1>
          <p className="page-subtitle">
            Simulated review notifications dispatched to trading operations when a suspicious
            account-recovery call coincides with pending withdrawals or account-change requests.
          </p>
        </div>
      </div>

      {/* Explicit Boundary Banner */}
      <div className="callout callout-warning" role="note">
        <ShieldOff size={20} className="callout-icon" aria-hidden="true" />
        <div>
          <div className="callout-title">
            Review Notifications Only — No Live Exchange or Trading Controls
          </div>
          <p className="callout-body">
            These simulated alerts notify trading operations for human review only. This prototype
            does <strong>not</strong> implement or imply automated transaction freezes, wallet
            transfers, order execution, or live custody controls.
          </p>
        </div>
      </div>

      {/* Status Filter Pills + Type Select */}
      <section className="card" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="group" aria-label="Alert Status Filter">
            {(['All', 'New', 'Under Review', 'Escalated', 'Cleared'] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`btn btn-sm ${statusFilter === status ? 'btn-primary' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="alert-type-filter" className="field-label">
              Alert Type:
            </label>
            <select
              id="alert-type-filter"
              className="select"
              style={{ width: 'auto', minWidth: 0, maxWidth: '100%', padding: '6px 10px' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'All' | TradingAlertType)}
            >
              <option value="All">All Alert Types</option>
              <option value="Withdrawal Review">Withdrawal Review</option>
              <option value="Registered Bank-Account Change">Registered Bank-Account Change</option>
              <option value="Wallet-Address Change">Wallet-Address Change</option>
              <option value="High-Value Transaction Review">High-Value Transaction Review</option>
            </select>
          </div>
        </div>
      </section>

      {filteredAlerts.length === 0 ? (
        <section className="card" style={{ textAlign: 'center', padding: 36 }}>
          <p style={{ margin: '0 0 12px', color: 'var(--ink-muted)' }}>
            No simulated trading review notifications match the selected filters.
          </p>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => {
              setStatusFilter('All');
              setTypeFilter('All');
            }}
          >
            Show All Notifications
          </button>
        </section>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filteredAlerts.map((alert) => (
            <article key={alert.id} className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="badge badge-violet tabular">
                      <BellRing size={12} aria-hidden="true" />
                      {alert.id}
                    </span>
                    <span className="badge badge-neutral">Simulated Review Notification</span>
                    <TradingAlertStatusPill status={alert.status} />
                  </div>
                  <h2 className="card-title" style={{ marginBottom: 4 }}>
                    {alert.alertType} · <span className="tabular">{alert.amountDisplay}</span>
                  </h2>
                  <p style={{ margin: '0 0 8px', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                    {alert.summary}
                  </p>
                  <div style={{ fontSize: '0.79rem', color: 'var(--ink-muted)' }} className="tabular">
                    Linked Case: <strong>{alert.caseId}</strong> ({alert.customerRef}) · Created:{' '}
                    {alert.createdAt} · Updated: {alert.updatedAt}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleOpenCase(alert.caseId)}
                  >
                    <FolderKanban size={14} aria-hidden="true" />
                    Open Linked Case
                  </button>
                </div>
              </div>

              <div
                style={{
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <input
                  type="text"
                  className="input"
                  style={{ flex: 1, minWidth: 'min(220px, 100%)', padding: '7px 11px', fontSize: '0.84rem' }}
                  aria-label={`Operations note for ${alert.id}`}
                  placeholder="Optional trading-ops review note..."
                  value={noteDrafts[alert.id] ?? alert.opsNote}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [alert.id]: e.target.value }))
                  }
                />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${alert.status === 'Under Review' ? 'btn-warning' : ''}`}
                    onClick={() =>
                      updateTradingAlertStatus(
                        alert.id,
                        'Under Review',
                        noteDrafts[alert.id] ?? alert.opsNote,
                      )
                    }
                  >
                    <Eye size={14} aria-hidden="true" />
                    Under Review
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${alert.status === 'Cleared' ? 'btn-success' : ''}`}
                    onClick={() =>
                      updateTradingAlertStatus(
                        alert.id,
                        'Cleared',
                        noteDrafts[alert.id] ?? alert.opsNote,
                      )
                    }
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Clear
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${alert.status === 'Escalated' ? 'btn-danger' : ''}`}
                    onClick={() =>
                      updateTradingAlertStatus(
                        alert.id,
                        'Escalated',
                        noteDrafts[alert.id] ?? alert.opsNote,
                      )
                    }
                  >
                    <ShieldAlert size={14} aria-hidden="true" />
                    Escalate
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
