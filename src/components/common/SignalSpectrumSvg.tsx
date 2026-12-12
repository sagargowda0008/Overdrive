import type { SignalState } from '../../types/demo';

interface SignalSpectrumSvgProps {
  signalState: SignalState;
  active?: boolean;
}

export function SignalSpectrumSvg({ signalState, active = true }: SignalSpectrumSvgProps) {
  const color =
    signalState === 'red'
      ? '#dc2626'
      : signalState === 'amber'
        ? '#d97706'
        : signalState === 'green'
          ? '#059669'
          : '#5b4cf5';

  const bgTint =
    signalState === 'red'
      ? 'rgba(220, 38, 38, 0.08)'
      : signalState === 'amber'
        ? 'rgba(217, 119, 6, 0.09)'
        : signalState === 'green'
          ? 'rgba(5, 150, 105, 0.08)'
          : 'rgba(91, 76, 245, 0.08)';

  const label =
    signalState === 'red'
      ? 'SIMULATED: RED'
      : signalState === 'amber'
        ? 'SIMULATED: AMBER'
        : signalState === 'green'
          ? 'SIMULATED: GREEN'
          : 'WAITING (DEMO)';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '10px 14px',
        borderRadius: 12,
        background: bgTint,
        border: `1px solid ${color}33`,
      }}
      aria-label="Decorative acoustic signal graphic"
    >
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
        <circle cx="24" cy="24" r="21" fill="none" stroke={color} strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="24" cy="24" r="14" fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1.5" />
        <circle cx="24" cy="24" r="6" fill={color} fillOpacity={active ? '0.92' : '0.45'} />
      </svg>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.73rem', fontWeight: 700, letterSpacing: '0.07em', color }}>
          {label}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
          Decorative state indicator — illustrative signal only, not live audio analysis.
        </div>
      </div>
    </div>
  );
}
