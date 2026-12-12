import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  BadgeCheck,
  BellRing,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Menu,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import neuralDefendLogo from '../../assets/neural-defend-logo.png';
import { useDemoState } from '../../context/DemoStateContext';
import type { ModuleId } from '../../types/demo';
import { SignalBadge } from '../common/SignalBadge';

interface NavItemConfig {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'live-calls', label: 'Live Calls', icon: PhoneCall },
  { id: 'verification', label: 'Verification', icon: BadgeCheck },
  { id: 'fraud-centre', label: 'Fraud Centre', icon: AlertOctagon },
  { id: 'trading-alerts', label: 'Trading Alerts', icon: BellRing },
  { id: 'cases', label: 'Cases', icon: FolderKanban },
  { id: 'training', label: 'Training Simulator', icon: GraduationCap },
  { id: 'signal-demo', label: 'Signal Demo', icon: Activity },
  { id: 'trust-centre', label: 'Trust Centre', icon: ShieldCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeModule,
    setActiveModule,
    cases,
    activeCase,
    setActiveCaseId,
    tradingAlerts,
    resetDemoData,
  } = useDemoState();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openFraudCount = cases.filter(
    (c) => c.fraudStatus === 'New' || c.fraudStatus === 'Under Investigation' || c.fraudStatus === 'Escalated',
  ).length;

  const activeTradingAlertsCount = tradingAlerts.filter(
    (a) => a.status === 'New' || a.status === 'Under Review' || a.status === 'Escalated',
  ).length;

  const handleNavClick = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <div className="demo-global-banner" role="banner">
        <div className="demo-banner-left">
          <span className="demo-banner-pill">Simulated Concept Demo</span>
          <span>
            <strong>DEMO ENVIRONMENT</strong> — all customer data, calls, alerts and transactions are
            simulated.
          </span>
        </div>
        <div className="demo-banner-actions">
          <span style={{ color: '#c7d2fe', fontSize: '0.78rem' }}>
            Concept demo only — not an official Neural Defend product UI
          </span>
          <button
            type="button"
            className="btn btn-sm btn-ghost-light"
            onClick={resetDemoData}
            title="Restore seeded demo cases, alerts, and assumptions"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Reset Demo Data
          </button>
        </div>
      </div>

      <div className="app-shell">
        <div
          className={`sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />

        <aside
          className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}
          aria-label="Primary Module Navigation"
        >
          <div>
            <div className="brand-block">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p className="brand-eyebrow">UK Crypto Exchange Ops</p>
                <button
                  type="button"
                  className="mobile-menu-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="brand-logo-wrap">
                <img
                  src={neuralDefendLogo}
                  alt="Neural Defend concept logo"
                  className="brand-logo-img"
                />
              </div>
              <div style={{ marginTop: 8 }}>
                <div className="brand-name">NeuroCall</div>
                <div className="brand-sub">Fraud Defence System · Concept Demo</div>
              </div>
            </div>

            <nav className="nav-list">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                let countBadge: string | number | null = null;
                let alertBadge = false;

                if (item.id === 'fraud-centre') {
                  countBadge = openFraudCount;
                  alertBadge = cases.some((c) => c.fraudStatus === 'Escalated');
                } else if (item.id === 'trading-alerts') {
                  countBadge = activeTradingAlertsCount;
                  alertBadge = tradingAlerts.some((a) => a.status === 'Escalated');
                } else if (item.id === 'cases') {
                  countBadge = cases.length;
                } else if (item.id === 'live-calls' && activeCase.signalState === 'red') {
                  countBadge = 'ALERT';
                  alertBadge = true;
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNavClick(item.id)}
                  >
                    <span className="nav-item-left">
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </span>
                    {countBadge !== null && (
                      <span className={`nav-count tabular ${alertBadge ? 'alert' : ''}`}>
                        {countBadge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="active-case-card">
              <div className="active-case-label">Active Demo Context</div>
              <div className="active-case-id tabular">
                {activeCase.id} · {activeCase.customerRef}
              </div>
              <SignalBadge state={activeCase.signalState} compact />
            </div>

            <div className="concept-disclaimer-box">
              <strong>Product Boundary:</strong> Simulated demo signals only. Not live AI voice
              detection or live exchange controls.
            </div>
          </div>
        </aside>

        <div className="main-column">
          <header className="topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu size={18} />
              </button>
              <div className="topbar-context">
                <label
                  htmlFor="global-active-case-select"
                  style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}
                >
                  Active Case:
                </label>
                <select
                  id="global-active-case-select"
                  className="select"
                  style={{ width: 'auto', minWidth: 230, padding: '6px 10px', fontSize: '0.85rem' }}
                  value={activeCase.id}
                  onChange={(e) => setActiveCaseId(e.target.value)}
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} ({c.customerRef}) — {c.fraudStatus}
                    </option>
                  ))}
                </select>
                <SignalBadge state={activeCase.signalState} />
              </div>
            </div>

            <div className="topbar-right">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setActiveModule('live-calls')}
              >
                <PhoneCall size={14} aria-hidden="true" />
                Live Call View
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setActiveModule('cases')}
              >
                <FolderKanban size={14} aria-hidden="true" />
                Open Case Timeline
              </button>
            </div>
          </header>

          <main className="page-container">{children}</main>
        </div>
      </div>
    </>
  );
}
