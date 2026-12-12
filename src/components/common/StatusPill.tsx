import type {
  CallStatus,
  CasePriority,
  FraudStatus,
  TradingAlertStatus,
  VerificationStatus,
} from '../../types/demo';

export function FraudStatusPill({ status }: { status: FraudStatus }) {
  const cls =
    status === 'Escalated'
      ? 'badge-danger'
      : status === 'Under Investigation'
        ? 'badge-warning'
        : status === 'Resolved' || status === 'False Alarm'
          ? 'badge-success'
          : 'badge-blue';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function PriorityPill({ priority }: { priority: CasePriority }) {
  const cls =
    priority === 'Critical'
      ? 'badge-danger'
      : priority === 'High'
        ? 'badge-warning'
        : priority === 'Medium'
          ? 'badge-violet'
          : 'badge-neutral';
  return <span className={`badge ${cls}`}>{priority}</span>;
}

export function VerificationStatusPill({ status }: { status: VerificationStatus }) {
  const cls =
    status === 'passed'
      ? 'badge-success'
      : status === 'failed'
        ? 'badge-danger'
        : 'badge-neutral';
  const label = status === 'passed' ? 'Passed' : status === 'failed' ? 'Failed' : 'Pending';
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function TradingAlertStatusPill({ status }: { status: TradingAlertStatus }) {
  const cls =
    status === 'Escalated'
      ? 'badge-danger'
      : status === 'Under Review'
        ? 'badge-warning'
        : status === 'Cleared'
          ? 'badge-success'
          : 'badge-blue';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function CallStatusPill({ status }: { status: CallStatus }) {
  const labels: Record<CallStatus, string> = {
    incoming: 'Incoming Call',
    active: 'Live Call Active',
    on_hold: 'Call On Hold',
    paused_verification: 'Paused — Verification Required',
    ended: 'Call Ended',
  };
  const cls =
    status === 'active'
      ? 'badge-blue'
      : status === 'incoming'
        ? 'badge-violet'
        : status === 'paused_verification' || status === 'on_hold'
          ? 'badge-warning'
          : 'badge-neutral';
  return <span className={`badge ${cls}`}>{labels[status]}</span>;
}
