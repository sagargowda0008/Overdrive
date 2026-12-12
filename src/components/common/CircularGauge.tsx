interface CircularGaugeProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  accentColor?: string;
  trackColor?: string;
  centerLabel: string;
  subLabel?: string;
  dark?: boolean;
}

export function CircularGauge({
  value,
  max = 100,
  size = 112,
  strokeWidth = 9,
  accentColor = 'var(--violet-600)',
  trackColor = 'rgba(91, 76, 245, 0.14)',
  centerLabel,
  subLabel,
  dark = false,
}: CircularGaugeProps) {
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.min(1, Math.max(0, value / safeMax));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.25s ease' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 8,
        }}
      >
        <span
          className="tabular"
          style={{
            fontSize: size >= 110 ? '1.3rem' : '1.02rem',
            fontWeight: 750,
            lineHeight: 1.1,
            color: dark ? '#ffffff' : 'var(--ink-primary)',
          }}
        >
          {centerLabel}
        </span>
        {subLabel && (
          <span
            style={{
              fontSize: '0.66rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginTop: 2,
              color: dark ? 'rgba(226, 232, 240, 0.78)' : 'var(--ink-muted)',
            }}
          >
            {subLabel}
          </span>
        )}
      </div>
    </div>
  );
}
