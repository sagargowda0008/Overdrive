import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CALCULATOR_INPUTS,
  INITIAL_CASES,
  INITIAL_TRADING_ALERTS,
  createDefaultChecklist,
} from '../data/seedData';
import type {
  CallStatus,
  CasePriority,
  DemoCase,
  FraudStatus,
  LossCalculatorInputs,
  ModuleId,
  SignalState,
  TimelineEvent,
  ToastMessage,
  TradingAlert,
  TradingAlertStatus,
  VerificationCheckId,
  VerificationStatus,
} from '../types/demo';
import { SIGNAL_META, formatCurrentTimeLabel } from '../utils/formatters';

const STORAGE_KEY = 'neurocall_fraud_defence_demo_v1';

interface PersistedState {
  cases: DemoCase[];
  tradingAlerts: TradingAlert[];
  calculatorInputs: LossCalculatorInputs;
  activeCaseId: string;
  extraScreenedCalls: number;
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
  addCaseNote: (caseId: string, author: string, text: string) => void;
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

function loadInitialState(): PersistedState {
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
        };
      }
    }
  } catch {
    // Fallback cleanly to seeded demo state if storage is unavailable or corrupted
  }
  return {
    cases: INITIAL_CASES,
    tradingAlerts: INITIAL_TRADING_ALERTS,
    calculatorInputs: INITIAL_CALCULATOR_INPUTS,
    activeCaseId: INITIAL_CASES[0].id,
    extraScreenedCalls: 0,
  };
}

export function DemoStateProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [cases, setCases] = useState<DemoCase[]>(initial.cases);
  const [tradingAlerts, setTradingAlerts] = useState<TradingAlert[]>(initial.tradingAlerts);
  const [calculatorInputs, setCalculatorInputs] = useState<LossCalculatorInputs>(
    initial.calculatorInputs,
  );
  const [activeCaseId, setActiveCaseId] = useState<string>(initial.activeCaseId);
  const [extraScreenedCalls, setExtraScreenedCalls] = useState<number>(initial.extraScreenedCalls);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        cases,
        tradingAlerts,
        calculatorInputs,
        activeCaseId,
        extraScreenedCalls,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [cases, tradingAlerts, calculatorInputs, activeCaseId, extraScreenedCalls]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4800);
  };

  const activeCase = useMemo(
    () => cases.find((item) => item.id === activeCaseId) ?? cases[0],
    [cases, activeCaseId],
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

    if (autoNotifyOps && signalState === 'red' && targetCase) {
      ensureTradingAlertForCase(
        targetCase,
        'New',
        'Auto-notified on simulated Red signal trigger — review notification only.',
      );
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
    pushToast({
      title: `Call state: ${labels[status]}`,
      detail: `Updated ${caseId} (Demo Simulation).`,
      tone: 'info',
    });
  };

  const pauseSensitiveChanges = (caseId: string, sourceModule = 'Live Calls') => {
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
    pushToast({
      title: `Simulated incoming call started for ${caseId}`,
      detail: 'Answer call and trigger a Simulated Demo Signal to run the walkthrough.',
      tone: 'info',
    });
  };

  const launchNewScenarioCall = () => {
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
    } else if (targetCase && status === 'False Alarm') {
      ensureTradingAlertForCase(
        targetCase,
        'Cleared',
        'Cleared following False Alarm resolution in Fraud Centre.',
      );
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

  const addCaseNote = (caseId: string, author: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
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
    pushToast({
      title: 'Note saved to case',
      detail: `Added to ${caseId} event timeline.`,
      tone: 'success',
    });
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

    pushToast({
      title: `Alert ${alertId}: ${status}`,
      detail: 'Simulated review status synced with case timeline.',
      tone:
        status === 'Escalated' ? 'danger' : status === 'Cleared' ? 'success' : 'info',
    });
  };

  const updateCalculatorInputs = (patch: Partial<LossCalculatorInputs>) => {
    setCalculatorInputs((prev) => ({ ...prev, ...patch }));
  };

  const resetCalculatorInputs = () => {
    setCalculatorInputs(INITIAL_CALCULATOR_INPUTS);
    pushToast({
      title: 'Calculator assumptions reset',
      detail: 'Restored default illustrative GBP assumptions.',
      tone: 'info',
    });
  };

  const resetDemoData = () => {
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
