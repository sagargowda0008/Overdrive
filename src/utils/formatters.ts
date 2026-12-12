import type { SignalState } from '../types/demo.ts';

export function formatGBP(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? '-' : '';
  const absVal = Math.abs(safe);
  const formatted = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(absVal);
  return `${sign}£${formatted}`;
}

export function formatInt(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-GB', {
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCurrentTimeLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} GMT (Demo)`;
}

export interface SignalMeta {
  state: SignalState;
  shortLabel: string;
  headline: string;
  detail: string;
  badgeTone: 'neutral' | 'success' | 'warning' | 'danger';
  recommendedAction: string;
}

export const SIGNAL_META: Record<SignalState, SignalMeta> = {
  none: {
    state: 'none',
    shortLabel: 'No Signal',
    headline: 'No simulated voice signal triggered yet',
    detail:
      'Waiting for simulated call screening state. Remember: absence of an alert is never proof that a caller is genuine.',
    badgeTone: 'neutral',
    recommendedAction: 'Follow standard independent verification before any account-recovery change.',
  },
  green: {
    state: 'green',
    shortLabel: 'Green — No AI Signal',
    headline: 'No AI-generated voice signal detected (SIMULATED DEMO SIGNAL)',
    detail:
      'Illustrative low-risk indicator only. A green state does not prove identity or rule out human impersonation or social engineering.',
    badgeTone: 'success',
    recommendedAction: 'Continue mandatory trusted-channel verification before approving sensitive changes.',
  },
  amber: {
    state: 'amber',
    shortLabel: 'Amber — Uncertain / Review',
    headline: 'Uncertain voice signal — secondary review recommended (SIMULATED DEMO SIGNAL)',
    detail:
      'Simulated acoustic ambiguity state. Do not treat an amber state as proof of fraud or authenticity.',
    badgeTone: 'warning',
    recommendedAction: 'Pause sensitive changes and require independent out-of-band verification.',
  },
  red: {
    state: 'red',
    shortLabel: 'Red — Possible AI Voice',
    headline: 'Possible AI-generated voice signal detected (SIMULATED DEMO SIGNAL)',
    detail:
      'Illustrative high-risk indicator only — not live detection and not standalone proof of fraud. Exchange holds final responsibility.',
    badgeTone: 'danger',
    recommendedAction: 'Pause sensitive changes immediately, verify independently, and escalate to Fraud & Trading Ops.',
  },
};
