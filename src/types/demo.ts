export type ModuleId =
  | 'overview'
  | 'live-calls'
  | 'verification'
  | 'fraud-centre'
  | 'trading-alerts'
  | 'cases'
  | 'training'
  | 'signal-demo'
  | 'trust-centre';

export type SignalState = 'none' | 'green' | 'amber' | 'red';

export type CallStatus =
  | 'incoming'
  | 'active'
  | 'on_hold'
  | 'paused_verification'
  | 'ended';

export type VerificationStatus = 'pending' | 'passed' | 'failed';

export type VerificationCheckId =
  | 'trusted_device'
  | 'in_app_approval'
  | 'registered_channel'
  | 'kyc_identity';

export interface VerificationItem {
  id: VerificationCheckId;
  label: string;
  description: string;
  channelNote: string;
  status: VerificationStatus;
  updatedAt: string | null;
  updatedBy: string | null;
  note: string;
}

export type FraudStatus =
  | 'New'
  | 'Under Investigation'
  | 'Escalated'
  | 'Resolved'
  | 'False Alarm';

export type CasePriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TradingAlertType =
  | 'Withdrawal Review'
  | 'Registered Bank-Account Change'
  | 'Wallet-Address Change'
  | 'High-Value Transaction Review';

export type TradingAlertStatus =
  | 'New'
  | 'Under Review'
  | 'Cleared'
  | 'Escalated';

export type TimelineTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success';

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  module: string;
  action: string;
  detail: string;
  tone: TimelineTone;
}

export interface CaseNote {
  id: string;
  timestamp: string;
  author: string;
  text: string;
}

export interface TranscriptLine {
  speaker: 'Caller' | 'Agent' | 'System';
  time: string;
  text: string;
}

export interface DemoCase {
  id: string;
  customerRef: string;
  customerTier: string;
  accountTenure: string;
  callTime: string;
  callerClaim: string;
  requestedChanges: string[];
  callStatus: CallStatus;
  signalState: SignalState;
  signalTimestamp: string | null;
  sensitiveChangesPaused: boolean;
  assignedAgent: string;
  assignedAnalyst: string;
  priority: CasePriority;
  fraudStatus: FraudStatus;
  finalDecision: string;
  registeredDeviceLabel: string;
  backupContactChannel: string;
  linkedTransactionSummary: string;
  linkedAlertType: TradingAlertType;
  linkedAlertAmount: string;
  verificationChecklist: VerificationItem[];
  notes: CaseNote[];
  timeline: TimelineEvent[];
  transcript: TranscriptLine[];
}

export interface TradingAlert {
  id: string;
  caseId: string;
  customerRef: string;
  alertType: TradingAlertType;
  amountDisplay: string;
  summary: string;
  status: TradingAlertStatus;
  createdAt: string;
  updatedAt: string;
  opsNote: string;
}

export interface LossCalculatorInputs {
  lossPerIncident: number;
  incidentsPerYear: number;
  callsScreenedPerYear: number;
  pricePerCheck: number;
  assumedAvoidedSharePct: number;
  includeOptionalOpsCost: boolean;
  optionalOpsCostPerYear: number;
}

export interface WebhookLogEntry {
  id: string;
  timestamp: string;
  eventType: string;
  caseId: string;
  customerRef: string;
  targetChannel: string;
  payloadJson: string;
  simulatedOnly: true;
}

export interface PilotScopingPlan {
  exchangeProfile: string;
  evaluationMode: 'Shadow Mode (Recorded Audio)' | 'Controlled Live Queue (Advisory Banner)';
  dailyRecoveryCallVolume: number;
  targetDurationWeeks: number;
  includedWorkflows: string[];
  successCriteriaNote: string;
  updatedAt: string;
}

export type BackendConnectionMode = 'checking' | 'connected' | 'static-fallback';

export interface DemoSnapshot {
  cases: DemoCase[];
  tradingAlerts: TradingAlert[];
  calculatorInputs: LossCalculatorInputs;
  activeCaseId: string;
  extraScreenedCalls: number;
  webhookLogs: WebhookLogEntry[];
  pilotScoping: PilotScopingPlan;
  serverTime?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}
