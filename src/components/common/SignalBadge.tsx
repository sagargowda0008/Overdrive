import { AlertTriangle, CheckCircle2, Radio, ShieldAlert } from 'lucide-react';
import type { SignalState } from '../../types/demo';
import { SIGNAL_META } from '../../utils/formatters';

interface SignalBadgeProps {
  state: SignalState;
  compact?: boolean;
}

export function SignalBadge({ state, compact = false }: SignalBadgeProps) {
  const meta = SIGNAL_META[state];
  const toneClass =
    state === 'red'
      ? 'badge-danger'
      : state === 'amber'
        ? 'badge-warning'
        : state === 'green'
          ? 'badge-success'
          : 'badge-neutral';

  const Icon =
    state === 'red'
      ? ShieldAlert
      : state === 'amber'
        ? AlertTriangle
        : state === 'green'
          ? CheckCircle2
          : Radio;

  return (
    <span className={`badge ${toneClass}`} title="SIMULATED DEMO SIGNAL — Illustrative only">
      <Icon size={13} aria-hidden="true" />
      <span>{compact ? meta.shortLabel : `${meta.shortLabel} (SIMULATED)`}</span>
    </span>
  );
}
