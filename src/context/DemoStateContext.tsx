import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  backendApi,
  buildApiUrl,
  getConfiguredApiBaseUrl,
  setConfiguredApiBaseUrl,
} from '../api/client';
import {
  INITIAL_CALCULATOR_INPUTS,
  INITIAL_CASES,
  INITIAL_PILOT_SCOPING,
  INITIAL_TRADING_ALERTS,
  INITIAL_WEBHOOK_LOGS,
  createDefaultChecklist,
} from '../data/seedData';
import type {
  BackendConnectionMode,
  CallStatus,
  CasePriority,
  DemoCase,
  DemoSnapshot,
  FraudStatus,
  LossCalculatorInputs,
  ModuleId,
  PilotScopingPlan,
  SignalState,
  TimelineEvent,
  ToastMessage,
  TradingAlert,
  TradingAlertStatus,
  VerificationCheckId,
  VerificationStatus,
  WebhookLogEntry,
} from '../types/demo';
import { SIGNAL_META, formatCurrentTimeLabel } from '../utils/formatters';
import { validateNoSecrets } from '../utils/guardrails';

const STORAGE_KEY = 'neurocall_fraud_defence_demo_v2';

interface PersistedState {
  cases: DemoCase[];
  tradingAlerts: TradingAlert[];
  calculatorInputs: LossCalculatorInputs;
  activeCaseId: string;
  extraScreenedCalls: number;
  webhookLogs: WebhookLogEntry[];
  pilotScoping: PilotScopingPlan;
}

interface DemoStateContextValue {
  activeModule: ModuleId;
  setActiveModule: (moduleId: ModuleId) => void;
  cases: DemoCase[];
  activeCaseId: string;
  setActiveCaseId: (caseId: string) => void;
  activeCase: DemoCase;
  tradingAlerts: TradingAlert[];
  calculatorInputs: LossCalculatorInputs;
  updateCalculatorInputs: (patch: Partial<LossCalculatorInputs>) => void;
  resetCalculatorInputs: () => void;
  extraScreenedCalls: number;
  webhookLogs: WebhookLogEntry[];
  pilotScoping: PilotScopingPlan;
  updatePilotScoping: (patch: Partial<PilotScopingPlan>) => void;
  backendMode: BackendConnectionMode;
  backendUrl: string;
  reconnectBackend: (customUrl?: string) => Promise<boolean>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  triggerSignal: (
    caseId: string,
    signalState: SignalState,
    sourceModule: string,
    autoNotifyOps?: boolean,
  ) => void;
  setCallStatus: (caseId: string, status: CallStatus) => void;
  pauseSensitiveChanges: (caseId: string, sourceModule?: string) => void;
  escalateFromSupport: (caseId: string) => void;
  replayIncomingCall: (caseId?: string) => void;
  launchNewScenarioCall: () => void;
  updateVerificationItem: (
    caseId: string,
    checkId: VerificationCheckId,
    status: VerificationStatus,
    note?: string,
  ) => void;
  assignAnalyst: (caseId: string, analyst: string) => void;
  updateFraudStatus: (caseId: string, status: FraudStatus) => void;
  addCaseNote: (caseId: string, author: string, text: string) => boolean;
  updateCasePriority: (caseId: string, priority: CasePriority) => void;
  updateCaseDecision: (caseId: string, decision: string) => void;
  updateTradingAlertStatus: (
    alertId: string,
    status: TradingAlertStatus,
    opsNote?: string,
  ) => void;
  resetDemoData: () => void;
}

const DemoStateContext = createContext<DemoStateContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadLocalFallbackState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.cases) &&
        parsed.cases.length > 0 &&
        Array.isArray(parsed.tradingAlerts) &&
        parsed.calculatorInputs
      ) {
        return {
          cases: parsed.cases,
          tradingAlerts: parsed.tradingAlerts,
          calculatorInputs: {
            ...INITIAL_CALCULATOR_INPUTS,
            ...parsed.calculatorInputs,
          },
          activeCaseId: parsed.activeCaseId || parsed.cases[0].id,
          extraScreenedCalls:
            typeof parsed.extraScreenedCalls === 'number' ? parsed.extraScreenedCalls : 0,
          webhookLogs: Array.isArray(parsed.webhookLogs)
            ? parsed.webhookLogs
            : INITIAL_WEBHOOK_LOGS,
          pilotScoping: parsed.pilotScoping
            ? { ...INITIAL_PILOT_SCOPING, ...parsed.pilotScoping }
            : INITIAL_PILOT_SCOPING,
        };
      }
    }
  } catch {
    // Fallback cleanly to seeded demo state
  }
  return {
    cases: INITIAL_CASES,
    tradingAlerts: INITIAL_TRADING_ALERTS,
    calculatorInputs: INITIAL_CALCULATOR_INPUTS,
    activeCaseId: INITIAL_CASES[0].id,
    extraScreenedCalls: 0,
    webhookLogs: INITIAL_WEBHOOK_LOGS,
    pilotScoping: INITIAL_PILOT_SCOPING,
  };
}

export function DemoStateProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadLocalFallbackState(), []);
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [cases, setCases] = useState<DemoCase[]>(initial.cases);
  const [tradingAlerts, setTradingAlerts] = useState<TradingAlert[]>(initial.tradingAlerts);
  const [calculatorInputs, setCalculatorInputs] = useState<LossCalculatorInputs>(
    initial.calculatorInputs,
  );
  const [activeCaseId, setActiveCaseId] = useState<string>(initial.activeCaseId);
  const [extraScreenedCalls, setExtraScreenedCalls] = useState<number>(initial.extraScreenedCalls);
  const [webhookLogs, setWebhookLogs] = useState<WebhookLogEntry[]>(initial.webhookLogs);
  const [pilotScoping, setPilotScoping] = useState<PilotScopingPlan>(initial.pilotScoping);
  const [backendMode, setBackendMode] = useState<BackendConnectionMode>('checking');
  const [backendUrl, setBackendUrl] = useState<string>(() => getConfiguredApiBaseUrl());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const calcSyncTimer = useRef<number | null>(null);
  const pendingCalcPatchRef = useRef<Partial<LossCalculatorInputs>>({});
  const pilotSyncTimer = useRef<number | null>(null);
  const pendingPilotPatchRef = useRef<Partial<PilotScopingPlan>>({});
  const sseRef = useRef<EventSource | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4800);
  }, []);

  const applySnapshot = useCallback((snap: DemoSnapshot, preserveSelectedCase = true) => {
    setCases(snap.cases);
    setTradingAlerts(snap.tradingAlerts);
    if (Object.keys(pendingCalcPatchRef.current).length === 0) {
      setCalculatorInputs(snap.calculatorInputs);
    }
    setExtraScreenedCalls(snap.extraScreenedCalls);
    setWebhookLogs(snap.webhookLogs);
    if (Object.keys(pendingPilotPatchRef.current).length === 0) {
      setPilotScoping(snap.pilotScoping);
    }
    setActiveCaseId((current) => {
      if (preserveSelectedCase && snap.cases.some((c) => c.id === current)) {
        return current;
      }
      return snap.activeCaseId || snap.cases[0]?.id || 'CASE-2026-1042';
    });
  }, []);

  const connectSse = useCallback(() => {
    if (typeof EventSource === 'undefined') return;
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    try {
      const es = new EventSource(buildApiUrl('/api/events'));
      es.addEventListener('state_updated', () => {
        backendApi
          .getState()
          .then((snap) => applySnapshot(snap, true))
          .catch(() => {
            // Ignore transient SSE refresh errors
          });
      });
      sseRef.current = es;
    } catch {
      // Ignore EventSource failures in unsupported environments
    }
  }, [applySnapshot]);

  const reconnectBackend = useCallback(
    async (customUrl?: string): Promise<boolean> => {
      if (customUrl !== undefined) {
        setConfiguredApiBaseUrl(customUrl);
        setBackendUrl(getConfiguredApiBaseUrl());
      }
      setBackendMode('checking');
      try {
        const snap = await backendApi.getState();
        applySnapshot(snap, false);
        setBackendMode('connected');
        connectSse();
        return true;
      } catch {
        if (sseRef.current) {
          sseRef.current.close();
          sseRef.current = null;
        }
        setBackendMode('static-fallback');
        return false;
      }
    },
    [applySnapshot, connectSse],
  );

  useEffect(() => {
    const isStaticHost =
      typeof window !== 'undefined' &&
      (window.location.hostname.endsWith('.github.io') ||
        window.location.hostname.endsWith('.vercel.app') ||
        window.location.hostname.endsWith('.netlify.app') ||
        window.location.hostname.endsWith('.pages.dev'));

    if (typeof fetch === 'undefined' || (isStaticHost && !getConfiguredApiBaseUrl())) {
      setBackendMode('static-fallback');
      return;
    }
    void reconnectBackend();
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      if (calcSyncTimer.current !== null) {
        window.clearTimeout(calcSyncTimer.current);
      }
      if (pilotSyncTimer.current !== null) {
        window.clearTimeout(pilotSyncTimer.current);
      }
    };
  }, [reconnectBackend]);

  // Persist local mirror cleanly so static fallback always remains up to date
  useEffect(() => {
    try {
      const payload: PersistedState = {
        cases,
        tradingAlerts,
        calculatorInputs,
        activeCaseId,
        extraScreenedCalls,
        webhookLogs,
        pilotScoping,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    cases,
    tradingAlerts,
    calculatorInputs,
    activeCaseId,
    extraScreenedCalls,
    webhookLogs,
    pilotScoping,
  ]);

  const activeCase = useMemo(
    () => cases.find((item) => item.id === activeCaseId) ?? cases[0],
    [cases, activeCaseId],
  );

  const checkGuardrail = useCallback(
    (text: string): boolean => {
      const check = validateNoSecrets(text);
      if (!check.safe) {
        pushToast({
          title: 'Security Policy Blocked Input',
          detail: check.reason,
          tone: 'danger',
        });
        return false;
      }
      return true;
    },
    [pushToast],
  );

  const appendTimelineToCase = (
    target: DemoCase,
    event: Omit<TimelineEvent, 'id' | 'timestamp'>,
  ): DemoCase => {
    const newEvent: TimelineEvent = {
      ...event,
      id: makeId('ev'),
      timestamp: formatCurrentTimeLabel(),
    };
    return {
      ...target,
      timeline: [newEvent, ...target.timeline],
    };
  };

  const appendLocalWebhook = (
    eventType: string,
    targetCase: DemoCase,
    targetChannel: string,
    extra: Record<string, unknown>,
  ) => {
    const timestamp = formatCurrentTimeLabel();
    const entry: WebhookLogEntry = {
      id: `WH-${1001 + webhookLogs.length}`,
      timestamp,
      eventType,
      caseId: targetCase.id,
      customerRef: targetCase.customerRef,
      targetChannel,
      payloadJson: JSON.stringify(
        {
          notice: 'SIMULATED_LOCAL_WEBHOOK_NO_EXTERNAL_CALL',
          signalLabel: 'SIMULATED DEMO SIGNAL',
          eventType,
          caseId: targetCase.id,
          customerRef: targetCase.customerRef,
          timestamp,
          advisoryOnly: true,
          ...extra,
        },
        null,
        2,
      ),
      simulatedOnly: true,
    };
    setWebhookLogs((prev) => [entry, ...prev].slice(0, 25));
  };

  const ensureTradingAlertForCase = (
    targetCase: DemoCase,
    desiredStatus: TradingAlertStatus,
    noteText: string,
  ) => {
    const nowLabel = formatCurrentTimeLabel();
    setTradingAlerts((prev) => {
      const existing = prev.find((a) => a.caseId === targetCase.id);
      if (existing) {
        return prev.map((a) =>
          a.caseId === targetCase.id
            ? {
                ...a,
                status: desiredStatus,
                updatedAt: nowLabel,
                opsNote: noteText,
              }
            : a,
        );
      }
      const nextNum = 900 + prev.length + 1;
      const created: TradingAlert = {
        id: `ALT-${nextNum}`,
        caseId: targetCase.id,
        customerRef: targetCase.customerRef,
        alertType: targetCase.linkedAlertType,
        amountDisplay: targetCase.linkedAlertAmount,
        summary: `Simulated review notification linked to ${targetCase.id} (${targetCase.callerClaim}).`,
        status: desiredStatus,
        createdAt: nowLabel,
        updatedAt: nowLabel,
        opsNote: noteText,
      };
      return [created, ...prev];
    });
  };

  const syncWithBackend = (promise: Promise<{ snapshot: DemoSnapshot }>) => {
    promise
      .then((res) => {
        applySnapshot(res.snapshot, true);
      })
      .catch((err) => {
        pushToast({
          title: 'Backend Sync Notice',
          detail: err instanceof Error ? err.message : 'Action applied locally.',
          tone: 'warning',
        });
      });
  };

  const triggerSignal = (
    caseId: string,
    signalState: SignalState,
    sourceModule: string,
    autoNotifyOps = false,
  ) => {
    const nowLabel = formatCurrentTimeLabel();
    const meta = SIGNAL_META[signalState];
    const targetCase = cases.find((c) => c.id === caseId);

    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const tone =
          signalState === 'red'
            ? 'danger'
            : signalState === 'amber'
              ? 'warning'
              : signalState === 'green'
                ? 'success'
                : 'neutral';
        const updated: DemoCase = {
          ...c,
          signalState,
          signalTimestamp: signalState === 'none' ? null : nowLabel,
          priority: signalState === 'red' ? 'Critical' : c.priority,
          fraudStatus:
            signalState === 'red' && c.fraudStatus === 'New'
              ? 'Under Investigation'
              : c.fraudStatus,
        };
        return appendTimelineToCase(updated, {
          actor: 'NeuroCall Demo Signal',
          module: sourceModule,
          action:
            signalState === 'none'
              ? 'Simulated Signal Cleared'
              : `SIMULATED DEMO SIGNAL: ${meta.shortLabel}`,
          detail: meta.detail,
          tone,
        });
      }),
    );

    if (targetCase) {
      appendLocalWebhook(
        `neurocall.simulated_signal.${signalState}`,
        targetCase,
        autoNotifyOps && signalState === 'red'
          ? 'Fraud Ops Queue + Trading Review Webhook (Simulated)'
          : 'Support Desktop Event Stream (Simulated)',
        { signalState, sourceModule, autoNotifyOps },
      );
      if (autoNotifyOps && signalState === 'red') {
        ensureTradingAlertForCase(
          targetCase,
          'New',
          'Auto-notified on simulated Red signal trigger — review notification only.',
        );
      }
    }

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.triggerSignal(caseId, signalState, sourceModule, autoNotifyOps));
    }

    pushToast({
      title: `${meta.shortLabel} applied to ${caseId}`,
      detail: 'SIMULATED DEMO SIGNAL logged to case timeline.',
      tone:
        signalState === 'red'
          ? 'danger'
          : signalState === 'amber'
            ? 'warning'
            : signalState === 'green'
              ? 'success'
              : 'info',
    });
  };

  const setCallStatus = (caseId: string, status: CallStatus) => {
    const labels: Record<CallStatus, string> = {
      incoming: 'Incoming / Ringing',
      active: 'Connected / Active',
      on_hold: 'Placed On Hold',
      paused_verification: 'Paused Pending Independent Verification',
      ended: 'Call Ended',
    };
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return appendTimelineToCase(
          { ...c, callStatus: status },
          {
            actor: c.assignedAgent,
            module: 'Live Calls',
            action: `Call State Changed: ${labels[status]}`,
            detail: `Simulated call controls updated to "${labels[status]}".`,
            tone: 'info',
          },
        );
      }),
    );

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateCallStatus(caseId, status));
    }

    pushToast({
      title: `Call state: ${labels[status]}`,
      detail: `Updated ${caseId} (Demo Simulation).`,
      tone: 'info',
    });
  };

  const pauseSensitiveChanges = (caseId: string, sourceModule = 'Live Calls') => {
    const targetCase = cases.find((c) => c.id === caseId);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const nextDecision =
          c.finalDecision === 'Pending Review'
            ? 'Sensitive Changes Paused — Independent Verification Required'
            : c.finalDecision;
        const nextCallStatus: CallStatus =
          c.callStatus === 'ended' ? 'ended' : 'paused_verification';
        const updated: DemoCase = {
          ...c,
          sensitiveChangesPaused: true,
          callStatus: nextCallStatus,
          fraudStatus: c.fraudStatus === 'New' ? 'Under Investigation' : c.fraudStatus,
          finalDecision: nextDecision,
        };
        return appendTimelineToCase(updated, {
          actor: c.assignedAgent,
          module: sourceModule,
          action: 'Sensitive Account Changes Paused',
          detail:
            '2FA reset, phone number change, and account recovery held in simulation mode pending independent trusted-channel checks.',
          tone: 'warning',
        });
      }),
    );

    if (targetCase) {
      appendLocalWebhook(
        'exchange.recovery.sensitive_changes_paused',
        targetCase,
        'Account-Recovery Audit Stream (Simulated)',
        { sensitiveChangesPaused: true },
      );
    }

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.pauseSensitiveChanges(caseId, sourceModule));
    }

    pushToast({
      title: 'Sensitive changes paused (Demo State)',
      detail: `No account changes were made for ${caseId}. Independent verification required.`,
      tone: 'warning',
    });
  };

  const escalateFromSupport = (caseId: string) => {
    const targetCase = cases.find((c) => c.id === caseId);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const updated: DemoCase = {
          ...c,
          sensitiveChangesPaused: true,
          callStatus: c.callStatus === 'ended' ? 'ended' : 'paused_verification',
          priority: 'Critical',
          fraudStatus: 'Escalated',
          finalDecision:
            c.finalDecision === 'Pending Review'
              ? 'Sensitive Changes Paused — Independent Verification Required'
              : c.finalDecision,
        };
        return appendTimelineToCase(updated, {
          actor: c.assignedAgent,
          module: 'Live Calls',
          action: 'Escalated to Fraud Centre & Trading Ops',
          detail:
            'Case elevated to Fraud Prevention Queue (Critical) and simulated review alert dispatched to Trading Operations.',
          tone: 'danger',
        });
      }),
    );

    if (targetCase) {
      ensureTradingAlertForCase(
        targetCase,
        'Escalated',
        'Escalated from Support Desk — review notification only (no automated trading lock).',
      );
      appendLocalWebhook(
        'fraud_ops.case.escalated',
        targetCase,
        'Fraud Ops + Trading Review Webhook (Simulated)',
        { priority: 'Critical', fraudStatus: 'Escalated', reviewNotificationOnly: true },
      );
    }

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.escalateCase(caseId));
    }

    pushToast({
      title: `Escalated ${caseId} to Fraud & Trading Ops`,
      detail: 'Fraud Centre queue and Trading Alerts updated (Simulated Notifications).',
      tone: 'danger',
    });
  };

  const replayIncomingCall = (caseId = 'CASE-2026-1042') => {
    setExtraScreenedCalls((n) => n + 1);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const updated: DemoCase = {
          ...c,
          callStatus: 'incoming',
          signalState: 'none',
          signalTimestamp: null,
          sensitiveChangesPaused: false,
          fraudStatus: 'New',
          finalDecision: 'Pending Review',
          callTime: formatCurrentTimeLabel(),
          verificationChecklist: createDefaultChecklist(),
        };
        return appendTimelineToCase(updated, {
          actor: 'Support Telephony Mock',
          module: 'Live Calls',
          action: 'Incoming Suspicious Recovery Call Replayed',
          detail: `Re-started simulated incoming call for ${c.customerRef} claiming "${c.callerClaim}".`,
          tone: 'info',
        });
      }),
    );
    setActiveCaseId(caseId);

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.replayCall(caseId));
    }

    pushToast({
      title: `Simulated incoming call started for ${caseId}`,
      detail: 'Answer call and trigger a Simulated Demo Signal to run the walkthrough.',
      tone: 'info',
    });
  };

  const launchNewScenarioCall = () => {
    if (backendMode === 'connected') {
      backendApi
        .createNewScenarioCall()
        .then((res) => {
          applySnapshot(res.snapshot, false);
          setActiveCaseId(res.case.id);
          pushToast({
            title: `Created simulated call ${res.case.id}`,
            detail: `Persisted to SQLite and switched workspace to ${res.case.customerRef}.`,
            tone: 'info',
          });
        })
        .catch((err) => {
          pushToast({
            title: 'Could not create call in backend',
            detail: err instanceof Error ? err.message : 'Request failed.',
            tone: 'danger',
          });
        });
      return;
    }

    const nextNum = 1043 + extraScreenedCalls;
    const caseId = `CASE-2026-${nextNum}`;
    const customerRef = `DEMO-${nextNum}`;
    const nowLabel = formatCurrentTimeLabel();
    const newCase: DemoCase = {
      id: caseId,
      customerRef,
      customerTier: 'UK VIP Desk (Simulated)',
      accountTenure: '3 yrs 9 mos (Simulated)',
      callTime: nowLabel,
      callerClaim: 'My phone was stolen and I lost my hardware token',
      requestedChanges: ['Reset 2FA', 'Change Registered Phone', 'Recover Account'],
      callStatus: 'active',
      signalState: 'none',
      signalTimestamp: null,
      sensitiveChangesPaused: false,
      assignedAgent: 'Sophie Clarke (UK Support Desk)',
      assignedAnalyst: 'Unassigned',
      priority: 'High',
      fraudStatus: 'New',
      finalDecision: 'Pending Review',
      registeredDeviceLabel: 'Registered Mobile Device #M2 (Reported Stolen)',
      backupContactChannel: `demo-${nextNum}@example.invalid`,
      linkedTransactionSummary: '£64,000 GBP equiv. ETH withdrawal pending review',
      linkedAlertType: 'High-Value Transaction Review',
      linkedAlertAmount: '£64,000 (ETH equiv.)',
      verificationChecklist: createDefaultChecklist(),
      notes: [
        {
          id: makeId('note'),
          timestamp: nowLabel,
          author: 'Support Intake (Demo)',
          text: 'New simulated incoming stolen-phone recovery request created during demo.',
        },
      ],
      timeline: [
        {
          id: makeId('ev'),
          timestamp: nowLabel,
          actor: 'Support Telephony Mock',
          module: 'Live Calls',
          action: 'New Simulated Recovery Call Connected',
          detail: `Synthetic call for ${customerRef} requesting 2FA reset and phone change.`,
          tone: 'info',
        },
      ],
      transcript: [
        {
          speaker: 'System',
          time: nowLabel,
          text: `Simulated call connected — Customer Reference ${customerRef}.`,
        },
        {
          speaker: 'Caller',
          time: nowLabel,
          text: 'Hello, someone stole my bag with my phone in Manchester. I need to move my 2FA and phone number onto my spare handset immediately.',
        },
      ],
    };

    setExtraScreenedCalls((n) => n + 1);
    setCases((prev) => [newCase, ...prev]);
    setActiveCaseId(caseId);
    pushToast({
      title: `Created simulated call ${caseId}`,
      detail: `Switched active workspace to ${customerRef}.`,
      tone: 'info',
    });
  };

  const updateVerificationItem = (
    caseId: string,
    checkId: VerificationCheckId,
    status: VerificationStatus,
    note?: string,
  ) => {
    if (note && !checkGuardrail(note)) return;

    const nowLabel = formatCurrentTimeLabel();
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        let checkLabel = '';
        const nextChecklist = c.verificationChecklist.map((item) => {
          if (item.id !== checkId) return item;
          checkLabel = item.label;
          return {
            ...item,
            status,
            updatedAt: nowLabel,
            updatedBy: c.assignedAgent,
            note: note !== undefined ? note : item.note,
          };
        });
        const tone =
          status === 'passed' ? 'success' : status === 'failed' ? 'danger' : 'neutral';
        return appendTimelineToCase(
          { ...c, verificationChecklist: nextChecklist },
          {
            actor: c.assignedAgent,
            module: 'Verification',
            action: `Verification Check "${checkLabel}": ${status.toUpperCase()}`,
            detail: note
              ? `Updated via independent verification panel. Note: ${note}`
              : `Check marked ${status} on independent verification checklist.`,
            tone,
          },
        );
      }),
    );

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateVerificationItem(caseId, checkId, status, note));
    }

    pushToast({
      title: `Verification check marked ${status}`,
      detail: `Logged to ${caseId} timeline.`,
      tone: status === 'passed' ? 'success' : status === 'failed' ? 'danger' : 'info',
    });
  };

  const assignAnalyst = (caseId: string, analyst: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return appendTimelineToCase(
          { ...c, assignedAnalyst: analyst },
          {
            actor: 'Fraud Ops Lead (Demo)',
            module: 'Fraud Centre',
            action: `Analyst Assigned: ${analyst}`,
            detail: `Case ownership updated in Fraud Prevention queue.`,
            tone: 'info',
          },
        );
      }),
    );

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateFraudMetadata(caseId, { assignedAnalyst: analyst }));
    }

    pushToast({
      title: `Assigned ${analyst}`,
      detail: `Case ${caseId} updated.`,
      tone: 'info',
    });
  };

  const updateFraudStatus = (caseId: string, status: FraudStatus) => {
    const targetCase = cases.find((c) => c.id === caseId);
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        let nextDecision = c.finalDecision;
        if (status === 'False Alarm') {
          nextDecision = 'Cleared After Independent Verification';
        } else if (status === 'Resolved' && c.finalDecision === 'Pending Review') {
          nextDecision = 'Recovery Denied — Suspected Social Engineering';
        }
        const updated: DemoCase = {
          ...c,
          fraudStatus: status,
          priority: status === 'Escalated' ? 'Critical' : c.priority,
          finalDecision: nextDecision,
        };
        const tone =
          status === 'Escalated'
            ? 'danger'
            : status === 'Resolved' || status === 'False Alarm'
              ? 'success'
              : 'warning';
        return appendTimelineToCase(updated, {
          actor: c.assignedAnalyst !== 'Unassigned' ? c.assignedAnalyst : 'Fraud Desk (Demo)',
          module: 'Fraud Centre',
          action: `Fraud Queue Status: ${status}`,
          detail: `Case status updated to "${status}".`,
          tone,
        });
      }),
    );

    if (targetCase && status === 'Escalated') {
      ensureTradingAlertForCase(
        targetCase,
        'Escalated',
        'Escalated via Fraud Centre — simulated review notification.',
      );
      appendLocalWebhook(
        'fraud_ops.case.escalated',
        targetCase,
        'Fraud Ops + Trading Review Webhook (Simulated)',
        { fraudStatus: 'Escalated' },
      );
    } else if (targetCase && status === 'False Alarm') {
      ensureTradingAlertForCase(
        targetCase,
        'Cleared',
        'Cleared following False Alarm resolution in Fraud Centre.',
      );
    }

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateFraudMetadata(caseId, { fraudStatus: status }));
    }

    pushToast({
      title: `Case ${caseId}: ${status}`,
      detail: 'Fraud queue and timeline updated.',
      tone:
        status === 'Escalated'
          ? 'danger'
          : status === 'False Alarm' || status === 'Resolved'
            ? 'success'
            : 'info',
    });
  };

  const addCaseNote = (caseId: string, author: string, text: string): boolean => {
    const trimmed = text.trim();
    if (!trimmed) return false;
    if (!checkGuardrail(trimmed)) return false;

    const nowLabel = formatCurrentTimeLabel();
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const note = {
          id: makeId('note'),
          timestamp: nowLabel,
          author,
          text: trimmed,
        };
        return appendTimelineToCase(
          { ...c, notes: [note, ...c.notes] },
          {
            actor: author,
            module: 'Investigation Notes',
            action: 'Investigation Note Added',
            detail: trimmed,
            tone: 'neutral',
          },
        );
      }),
    );

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.addCaseNote(caseId, author, trimmed));
    }

    pushToast({
      title: 'Note saved to case',
      detail: `Added to ${caseId} event timeline.`,
      tone: 'success',
    });
    return true;
  };

  const updateCasePriority = (caseId: string, priority: CasePriority) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return appendTimelineToCase(
          { ...c, priority },
          {
            actor: 'Fraud Ops (Demo)',
            module: 'Cases',
            action: `Priority Updated: ${priority}`,
            detail: `Case priority changed to ${priority}.`,
            tone: priority === 'Critical' ? 'danger' : 'info',
          },
        );
      }),
    );

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateFraudMetadata(caseId, { priority }));
    }
  };

  const updateCaseDecision = (caseId: string, decision: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return appendTimelineToCase(
          { ...c, finalDecision: decision },
          {
            actor: c.assignedAnalyst !== 'Unassigned' ? c.assignedAnalyst : c.assignedAgent,
            module: 'Cases',
            action: 'Final Decision Updated',
            detail: decision,
            tone: 'info',
          },
        );
      }),
    );

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateFraudMetadata(caseId, { finalDecision: decision }));
    }

    pushToast({
      title: 'Case decision updated',
      detail: decision,
      tone: 'success',
    });
  };

  const updateTradingAlertStatus = (
    alertId: string,
    status: TradingAlertStatus,
    opsNote?: string,
  ) => {
    if (opsNote && !checkGuardrail(opsNote)) return;

    const nowLabel = formatCurrentTimeLabel();
    const targetAlert = tradingAlerts.find((a) => a.id === alertId);
    const linkedCaseId = targetAlert?.caseId ?? '';
    const alertSummary = targetAlert ? `${targetAlert.alertType} (${targetAlert.id})` : alertId;

    setTradingAlerts((prev) =>
      prev.map((a) => {
        if (a.id !== alertId) return a;
        return {
          ...a,
          status,
          updatedAt: nowLabel,
          opsNote: opsNote !== undefined ? opsNote : a.opsNote,
        };
      }),
    );

    if (linkedCaseId) {
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== linkedCaseId) return c;
          const tone =
            status === 'Escalated' ? 'danger' : status === 'Cleared' ? 'success' : 'warning';
          return appendTimelineToCase(c, {
            actor: 'Trading Ops Desk (Simulated)',
            module: 'Trading Alerts',
            action: `${alertSummary} marked ${status}`,
            detail: opsNote
              ? `${opsNote} (Review notification only — no live trading control.)`
              : `Simulated review notification status set to ${status}.`,
            tone,
          });
        }),
      );
    }

    if (backendMode === 'connected') {
      syncWithBackend(backendApi.updateTradingAlert(alertId, status, opsNote));
    }

    pushToast({
      title: `Alert ${alertId}: ${status}`,
      detail: 'Simulated review status synced with case timeline.',
      tone:
        status === 'Escalated' ? 'danger' : status === 'Cleared' ? 'success' : 'info',
    });
  };

  const updateCalculatorInputs = (patch: Partial<LossCalculatorInputs>) => {
    setCalculatorInputs((prev) => ({ ...prev, ...patch }));
    if (backendMode === 'connected') {
      pendingCalcPatchRef.current = { ...pendingCalcPatchRef.current, ...patch };
      if (calcSyncTimer.current !== null) {
        window.clearTimeout(calcSyncTimer.current);
      }
      calcSyncTimer.current = window.setTimeout(() => {
        const merged = { ...pendingCalcPatchRef.current };
        pendingCalcPatchRef.current = {};
        calcSyncTimer.current = null;
        backendApi.updateCalculator(merged).catch(() => {
          // Non-fatal in background sync
        });
      }, 150);
    }
  };

  const resetCalculatorInputs = () => {
    if (calcSyncTimer.current !== null) {
      window.clearTimeout(calcSyncTimer.current);
      calcSyncTimer.current = null;
    }
    pendingCalcPatchRef.current = {};
    setCalculatorInputs(INITIAL_CALCULATOR_INPUTS);
    if (backendMode === 'connected') {
      backendApi.resetCalculator().catch(() => {
        // Non-fatal
      });
    }
    pushToast({
      title: 'Calculator assumptions reset',
      detail: 'Restored default illustrative GBP assumptions.',
      tone: 'info',
    });
  };

  const updatePilotScoping = (patch: Partial<PilotScopingPlan>) => {
    if (patch.exchangeProfile && !checkGuardrail(patch.exchangeProfile)) return;
    if (patch.successCriteriaNote && !checkGuardrail(patch.successCriteriaNote)) return;

    setPilotScoping((prev) => ({
      ...prev,
      ...patch,
      updatedAt: formatCurrentTimeLabel(),
    }));
    if (backendMode === 'connected') {
      pendingPilotPatchRef.current = { ...pendingPilotPatchRef.current, ...patch };
      if (pilotSyncTimer.current !== null) {
        window.clearTimeout(pilotSyncTimer.current);
      }
      pilotSyncTimer.current = window.setTimeout(() => {
        const merged = { ...pendingPilotPatchRef.current };
        pendingPilotPatchRef.current = {};
        pilotSyncTimer.current = null;
        backendApi.updatePilotScoping(merged).catch(() => {
          // Non-fatal
        });
      }, 150);
    }
  };

  const resetDemoData = () => {
    if (calcSyncTimer.current !== null) {
      window.clearTimeout(calcSyncTimer.current);
      calcSyncTimer.current = null;
    }
    if (pilotSyncTimer.current !== null) {
      window.clearTimeout(pilotSyncTimer.current);
      pilotSyncTimer.current = null;
    }
    pendingCalcPatchRef.current = {};
    pendingPilotPatchRef.current = {};
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setCases(INITIAL_CASES);
    setTradingAlerts(INITIAL_TRADING_ALERTS);
    setCalculatorInputs(INITIAL_CALCULATOR_INPUTS);
    setActiveCaseId(INITIAL_CASES[0].id);
    setExtraScreenedCalls(0);
    setWebhookLogs(INITIAL_WEBHOOK_LOGS);
    setPilotScoping(INITIAL_PILOT_SCOPING);

    if (backendMode === 'connected') {
      backendApi
        .resetDemo()
        .then((snap) => applySnapshot(snap, false))
        .catch(() => {
          // Local reset already completed
        });
    }

    pushToast({
      title: 'Demo environment reset',
      detail: 'All simulated calls, verification checklists, alerts, and cases restored.',
      tone: 'success',
    });
  };

  return (
    <DemoStateContext.Provider
      value={{
        activeModule,
        setActiveModule,
        cases,
        activeCaseId,
        setActiveCaseId,
        activeCase,
        tradingAlerts,
        calculatorInputs,
        updateCalculatorInputs,
        resetCalculatorInputs,
        extraScreenedCalls,
        webhookLogs,
        pilotScoping,
        updatePilotScoping,
        backendMode,
        backendUrl,
        reconnectBackend,
        toasts,
        dismissToast,
        pushToast,
        triggerSignal,
        setCallStatus,
        pauseSensitiveChanges,
        escalateFromSupport,
        replayIncomingCall,
        launchNewScenarioCall,
        updateVerificationItem,
        assignAnalyst,
        updateFraudStatus,
        addCaseNote,
        updateCasePriority,
        updateCaseDecision,
        updateTradingAlertStatus,
        resetDemoData,
      }}
    >
      {children}
    </DemoStateContext.Provider>
  );
}

export function useDemoState(): DemoStateContextValue {
  const ctx = useContext(DemoStateContext);
  if (!ctx) {
    throw new Error('useDemoState must be used inside DemoStateProvider');
  }
  return ctx;
}
