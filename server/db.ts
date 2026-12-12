import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  INITIAL_CALCULATOR_INPUTS,
  INITIAL_CASES,
  INITIAL_PILOT_SCOPING,
  INITIAL_TRADING_ALERTS,
  INITIAL_WEBHOOK_LOGS,
  createDefaultChecklist,
} from '../src/data/seedData.ts';
import type {
  CallStatus,
  CasePriority,
  DemoCase,
  DemoSnapshot,
  FraudStatus,
  LossCalculatorInputs,
  PilotScopingPlan,
  SignalState,
  TimelineEvent,
  TradingAlert,
  TradingAlertStatus,
  VerificationCheckId,
  VerificationStatus,
  WebhookLogEntry,
} from '../src/types/demo.ts';
import { SIGNAL_META, formatCurrentTimeLabel, formatGBP } from '../src/utils/formatters.ts';
import { calculateLossModel } from '../src/utils/lossCalculator.ts';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export class NeuroCallRepository {
  private readonly db: DatabaseSync;
  public readonly dbPath: string;

  constructor(dbPath?: string) {
    this.dbPath =
      dbPath ??
      process.env.NEUROCALL_DB_PATH ??
      path.join(process.cwd(), 'server', 'data', 'neurocall-demo.db');

    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (this.dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.migrate();
    this.seedIfEmpty();
  }

  public close(): void {
    this.db.close();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        sort_order INTEGER NOT NULL,
        customer_ref TEXT NOT NULL,
        customer_tier TEXT NOT NULL,
        account_tenure TEXT NOT NULL,
        call_time TEXT NOT NULL,
        caller_claim TEXT NOT NULL,
        requested_changes_json TEXT NOT NULL,
        call_status TEXT NOT NULL,
        signal_state TEXT NOT NULL,
        signal_timestamp TEXT,
        sensitive_changes_paused INTEGER NOT NULL DEFAULT 0,
        assigned_agent TEXT NOT NULL,
        assigned_analyst TEXT NOT NULL,
        priority TEXT NOT NULL,
        fraud_status TEXT NOT NULL,
        final_decision TEXT NOT NULL,
        registered_device_label TEXT NOT NULL,
        backup_contact_channel TEXT NOT NULL,
        linked_transaction_summary TEXT NOT NULL,
        linked_alert_type TEXT NOT NULL,
        linked_alert_amount TEXT NOT NULL,
        transcript_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS verification_checks (
        case_id TEXT NOT NULL,
        check_id TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        label TEXT NOT NULL,
        description TEXT NOT NULL,
        channel_note TEXT NOT NULL,
        status TEXT NOT NULL,
        updated_at TEXT,
        updated_by TEXT,
        note TEXT NOT NULL DEFAULT '',
        PRIMARY KEY (case_id, check_id),
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS case_notes (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        seq INTEGER NOT NULL,
        timestamp TEXT NOT NULL,
        author TEXT NOT NULL,
        text TEXT NOT NULL,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS timeline_events (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        seq INTEGER NOT NULL,
        timestamp TEXT NOT NULL,
        actor TEXT NOT NULL,
        module TEXT NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        tone TEXT NOT NULL,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS trading_alerts (
        id TEXT PRIMARY KEY,
        seq INTEGER NOT NULL,
        case_id TEXT NOT NULL,
        customer_ref TEXT NOT NULL,
        alert_type TEXT NOT NULL,
        amount_display TEXT NOT NULL,
        summary TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        ops_note TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS webhook_logs (
        id TEXT PRIMARY KEY,
        seq INTEGER NOT NULL,
        timestamp TEXT NOT NULL,
        event_type TEXT NOT NULL,
        case_id TEXT NOT NULL,
        customer_ref TEXT NOT NULL,
        target_channel TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        simulated_only INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS kv_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL
      );
    `);
  }

  private withTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      this.db.exec('COMMIT;');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  public seedIfEmpty(): void {
    const row = this.db.prepare('SELECT COUNT(*) AS count FROM cases').get() as { count: number };
    if (row.count === 0) {
      this.resetDemoData();
    }
  }

  public resetDemoData(): DemoSnapshot {
    return this.withTransaction(() => {
      this.db.exec(`
        DELETE FROM verification_checks;
        DELETE FROM case_notes;
        DELETE FROM timeline_events;
        DELETE FROM cases;
        DELETE FROM trading_alerts;
        DELETE FROM webhook_logs;
        DELETE FROM kv_settings;
      `);

      INITIAL_CASES.forEach((c, idx) => {
        this.insertCaseRecord(c, idx);
      });

      INITIAL_TRADING_ALERTS.forEach((a, idx) => {
        this.db
          .prepare(
            `INSERT INTO trading_alerts (id, seq, case_id, customer_ref, alert_type, amount_display, summary, status, created_at, updated_at, ops_note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            a.id,
            INITIAL_TRADING_ALERTS.length - idx,
            a.caseId,
            a.customerRef,
            a.alertType,
            a.amountDisplay,
            a.summary,
            a.status,
            a.createdAt,
            a.updatedAt,
            a.opsNote,
          );
      });

      INITIAL_WEBHOOK_LOGS.forEach((w, idx) => {
        this.db
          .prepare(
            `INSERT INTO webhook_logs (id, seq, timestamp, event_type, case_id, customer_ref, target_channel, payload_json, simulated_only)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          )
          .run(
            w.id,
            INITIAL_WEBHOOK_LOGS.length - idx,
            w.timestamp,
            w.eventType,
            w.caseId,
            w.customerRef,
            w.targetChannel,
            w.payloadJson,
          );
      });

      this.setSetting('calculator_inputs', INITIAL_CALCULATOR_INPUTS);
      this.setSetting('active_case_id', INITIAL_CASES[0].id);
      this.setSetting('extra_screened_calls', 0);
      this.setSetting('pilot_scoping', INITIAL_PILOT_SCOPING);

      return this.getSnapshot();
    });
  }

  private insertCaseRecord(c: DemoCase, sortOrder: number): void {
    this.db
      .prepare(
        `INSERT INTO cases (
          id, sort_order, customer_ref, customer_tier, account_tenure, call_time,
          caller_claim, requested_changes_json, call_status, signal_state, signal_timestamp,
          sensitive_changes_paused, assigned_agent, assigned_analyst, priority, fraud_status,
          final_decision, registered_device_label, backup_contact_channel,
          linked_transaction_summary, linked_alert_type, linked_alert_amount, transcript_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        c.id,
        sortOrder,
        c.customerRef,
        c.customerTier,
        c.accountTenure,
        c.callTime,
        c.callerClaim,
        JSON.stringify(c.requestedChanges),
        c.callStatus,
        c.signalState,
        c.signalTimestamp,
        c.sensitiveChangesPaused ? 1 : 0,
        c.assignedAgent,
        c.assignedAnalyst,
        c.priority,
        c.fraudStatus,
        c.finalDecision,
        c.registeredDeviceLabel,
        c.backupContactChannel,
        c.linkedTransactionSummary,
        c.linkedAlertType,
        c.linkedAlertAmount,
        JSON.stringify(c.transcript),
      );

    c.verificationChecklist.forEach((v, idx) => {
      this.db
        .prepare(
          `INSERT INTO verification_checks (
            case_id, check_id, sort_order, label, description, channel_note,
            status, updated_at, updated_by, note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          c.id,
          v.id,
          idx,
          v.label,
          v.description,
          v.channelNote,
          v.status,
          v.updatedAt,
          v.updatedBy,
          v.note,
        );
    });

    c.notes.forEach((n, idx) => {
      this.db
        .prepare(
          `INSERT INTO case_notes (id, case_id, seq, timestamp, author, text)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(n.id, c.id, c.notes.length - idx, n.timestamp, n.author, n.text);
    });

    c.timeline.forEach((ev, idx) => {
      this.db
        .prepare(
          `INSERT INTO timeline_events (id, case_id, seq, timestamp, actor, module, action, detail, tone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          ev.id,
          c.id,
          c.timeline.length - idx,
          ev.timestamp,
          ev.actor,
          ev.module,
          ev.action,
          ev.detail,
          ev.tone,
        );
    });
  }

  private setSetting(key: string, value: unknown): void {
    this.db
      .prepare(
        `INSERT INTO kv_settings (key, value_json) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json`,
      )
      .run(key, JSON.stringify(value));
  }

  private getSetting<T>(key: string, fallback: T): T {
    const row = this.db.prepare('SELECT value_json FROM kv_settings WHERE key = ?').get(key) as
      | { value_json: string }
      | undefined;
    if (!row) return fallback;
    try {
      return JSON.parse(row.value_json) as T;
    } catch {
      return fallback;
    }
  }

  private nextSeq(table: 'case_notes' | 'timeline_events' | 'trading_alerts' | 'webhook_logs'): number {
    const row = this.db
      .prepare(`SELECT COALESCE(MAX(seq), 0) AS maxSeq FROM ${table}`)
      .get() as { maxSeq: number };
    return row.maxSeq + 1;
  }

  private appendTimeline(
    caseId: string,
    ev: Omit<TimelineEvent, 'id' | 'timestamp'>,
    timestamp = formatCurrentTimeLabel(),
  ): void {
    const seq = this.nextSeq('timeline_events');
    this.db
      .prepare(
        `INSERT INTO timeline_events (id, case_id, seq, timestamp, actor, module, action, detail, tone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(makeId('ev'), caseId, seq, timestamp, ev.actor, ev.module, ev.action, ev.detail, ev.tone);
  }

  private recordSimulatedWebhook(
    eventType: string,
    demoCase: DemoCase,
    targetChannel: string,
    extra: Record<string, unknown>,
  ): void {
    const timestamp = formatCurrentTimeLabel();
    const seq = this.nextSeq('webhook_logs');
    const id = `WH-${1000 + seq}`;
    const payload = {
      notice: 'SIMULATED_LOCAL_WEBHOOK_NO_EXTERNAL_CALL',
      signalLabel: 'SIMULATED DEMO SIGNAL',
      eventType,
      caseId: demoCase.id,
      customerRef: demoCase.customerRef,
      timestamp,
      advisoryOnly: true,
      ...extra,
    };
    this.db
      .prepare(
        `INSERT INTO webhook_logs (id, seq, timestamp, event_type, case_id, customer_ref, target_channel, payload_json, simulated_only)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      )
      .run(
        id,
        seq,
        timestamp,
        eventType,
        demoCase.id,
        demoCase.customerRef,
        targetChannel,
        JSON.stringify(payload, null, 2),
      );
  }

  private ensureTradingAlertForCase(
    targetCase: DemoCase,
    desiredStatus: TradingAlertStatus,
    noteText: string,
  ): void {
    const nowLabel = formatCurrentTimeLabel();
    const existing = this.db
      .prepare('SELECT id FROM trading_alerts WHERE case_id = ?')
      .get(targetCase.id) as { id: string } | undefined;

    if (existing) {
      this.db
        .prepare(
          `UPDATE trading_alerts SET status = ?, updated_at = ?, ops_note = ? WHERE id = ?`,
        )
        .run(desiredStatus, nowLabel, noteText, existing.id);
      return;
    }

    const seq = this.nextSeq('trading_alerts');
    const countRow = this.db.prepare('SELECT COUNT(*) AS count FROM trading_alerts').get() as {
      count: number;
    };
    const id = `ALT-${901 + countRow.count}`;
    this.db
      .prepare(
        `INSERT INTO trading_alerts (id, seq, case_id, customer_ref, alert_type, amount_display, summary, status, created_at, updated_at, ops_note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        seq,
        targetCase.id,
        targetCase.customerRef,
        targetCase.linkedAlertType,
        targetCase.linkedAlertAmount,
        `Simulated review notification linked to ${targetCase.id} (${targetCase.callerClaim}).`,
        desiredStatus,
        nowLabel,
        nowLabel,
        noteText,
      );
  }

  public getCase(caseId: string): DemoCase | null {
    const row = this.db.prepare('SELECT * FROM cases WHERE id = ?').get(caseId) as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return this.hydrateCaseRow(row);
  }

  private hydrateCaseRow(row: Record<string, unknown>): DemoCase {
    const id = String(row.id);

    const checks = this.db
      .prepare(
        `SELECT * FROM verification_checks WHERE case_id = ? ORDER BY sort_order ASC`,
      )
      .all(id) as Record<string, unknown>[];

    const notes = this.db
      .prepare(`SELECT * FROM case_notes WHERE case_id = ? ORDER BY seq DESC`)
      .all(id) as Record<string, unknown>[];

    const timeline = this.db
      .prepare(`SELECT * FROM timeline_events WHERE case_id = ? ORDER BY seq DESC`)
      .all(id) as Record<string, unknown>[];

    return {
      id,
      customerRef: String(row.customer_ref),
      customerTier: String(row.customer_tier),
      accountTenure: String(row.account_tenure),
      callTime: String(row.call_time),
      callerClaim: String(row.caller_claim),
      requestedChanges: JSON.parse(String(row.requested_changes_json)) as string[],
      callStatus: String(row.call_status) as CallStatus,
      signalState: String(row.signal_state) as SignalState,
      signalTimestamp: row.signal_timestamp ? String(row.signal_timestamp) : null,
      sensitiveChangesPaused: Number(row.sensitive_changes_paused) === 1,
      assignedAgent: String(row.assigned_agent),
      assignedAnalyst: String(row.assigned_analyst),
      priority: String(row.priority) as CasePriority,
      fraudStatus: String(row.fraud_status) as FraudStatus,
      finalDecision: String(row.final_decision),
      registeredDeviceLabel: String(row.registered_device_label),
      backupContactChannel: String(row.backup_contact_channel),
      linkedTransactionSummary: String(row.linked_transaction_summary),
      linkedAlertType: String(row.linked_alert_type) as DemoCase['linkedAlertType'],
      linkedAlertAmount: String(row.linked_alert_amount),
      transcript: JSON.parse(String(row.transcript_json)) as DemoCase['transcript'],
      verificationChecklist: checks.map((c) => ({
        id: String(c.check_id) as VerificationCheckId,
        label: String(c.label),
        description: String(c.description),
        channelNote: String(c.channel_note),
        status: String(c.status) as VerificationStatus,
        updatedAt: c.updated_at ? String(c.updated_at) : null,
        updatedBy: c.updated_by ? String(c.updated_by) : null,
        note: String(c.note ?? ''),
      })),
      notes: notes.map((n) => ({
        id: String(n.id),
        timestamp: String(n.timestamp),
        author: String(n.author),
        text: String(n.text),
      })),
      timeline: timeline.map((ev) => ({
        id: String(ev.id),
        timestamp: String(ev.timestamp),
        actor: String(ev.actor),
        module: String(ev.module),
        action: String(ev.action),
        detail: String(ev.detail),
        tone: String(ev.tone) as TimelineEvent['tone'],
      })),
    };
  }

  public getCases(): DemoCase[] {
    const rows = this.db
      .prepare('SELECT * FROM cases ORDER BY sort_order ASC')
      .all() as Record<string, unknown>[];
    return rows.map((r) => this.hydrateCaseRow(r));
  }

  public getTradingAlerts(): TradingAlert[] {
    const rows = this.db
      .prepare('SELECT * FROM trading_alerts ORDER BY seq DESC')
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      caseId: String(r.case_id),
      customerRef: String(r.customer_ref),
      alertType: String(r.alert_type) as TradingAlert['alertType'],
      amountDisplay: String(r.amount_display),
      summary: String(r.summary),
      status: String(r.status) as TradingAlertStatus,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      opsNote: String(r.ops_note),
    }));
  }

  public getWebhookLogs(): WebhookLogEntry[] {
    const rows = this.db
      .prepare('SELECT * FROM webhook_logs ORDER BY seq DESC LIMIT 25')
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      timestamp: String(r.timestamp),
      eventType: String(r.event_type),
      caseId: String(r.case_id),
      customerRef: String(r.customer_ref),
      targetChannel: String(r.target_channel),
      payloadJson: String(r.payload_json),
      simulatedOnly: true,
    }));
  }

  public getSnapshot(): DemoSnapshot {
    return {
      cases: this.getCases(),
      tradingAlerts: this.getTradingAlerts(),
      calculatorInputs: this.getSetting('calculator_inputs', INITIAL_CALCULATOR_INPUTS),
      activeCaseId: this.getSetting('active_case_id', INITIAL_CASES[0].id),
      extraScreenedCalls: this.getSetting('extra_screened_calls', 0),
      webhookLogs: this.getWebhookLogs(),
      pilotScoping: this.getSetting('pilot_scoping', INITIAL_PILOT_SCOPING),
      serverTime: new Date().toISOString(),
    };
  }

  public triggerSignal(
    caseId: string,
    signalState: SignalState,
    sourceModule: string,
    autoNotifyOps: boolean,
  ): DemoCase | null {
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;

      const nowLabel = formatCurrentTimeLabel();
      const meta = SIGNAL_META[signalState];
      const nextPriority: CasePriority = signalState === 'red' ? 'Critical' : existing.priority;
      const nextFraudStatus: FraudStatus =
        signalState === 'red' && existing.fraudStatus === 'New'
          ? 'Under Investigation'
          : existing.fraudStatus;

      this.db
        .prepare(
          `UPDATE cases SET signal_state = ?, signal_timestamp = ?, priority = ?, fraud_status = ? WHERE id = ?`,
        )
        .run(
          signalState,
          signalState === 'none' ? null : nowLabel,
          nextPriority,
          nextFraudStatus,
          caseId,
        );

      const tone =
        signalState === 'red'
          ? 'danger'
          : signalState === 'amber'
            ? 'warning'
            : signalState === 'green'
              ? 'success'
              : 'neutral';

      this.appendTimeline(
        caseId,
        {
          actor: 'NeuroCall Demo Signal',
          module: sourceModule,
          action:
            signalState === 'none'
              ? 'Simulated Signal Cleared'
              : `SIMULATED DEMO SIGNAL: ${meta.shortLabel}`,
          detail: meta.detail,
          tone,
        },
        nowLabel,
      );

      this.recordSimulatedWebhook(
        `neurocall.simulated_signal.${signalState}`,
        existing,
        autoNotifyOps && signalState === 'red'
          ? 'Fraud Ops Queue + Trading Review Webhook (Simulated)'
          : 'Support Desktop Event Stream (Simulated)',
        { signalState, sourceModule, autoNotifyOps },
      );

      if (autoNotifyOps && signalState === 'red') {
        this.ensureTradingAlertForCase(
          existing,
          'New',
          'Auto-notified on simulated Red signal trigger — review notification only.',
        );
      }

      return this.getCase(caseId);
    });
  }

  public updateCallStatus(caseId: string, status: CallStatus): DemoCase | null {
    const labels: Record<CallStatus, string> = {
      incoming: 'Incoming / Ringing',
      active: 'Connected / Active',
      on_hold: 'Placed On Hold',
      paused_verification: 'Paused Pending Independent Verification',
      ended: 'Call Ended',
    };
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;
      this.db.prepare('UPDATE cases SET call_status = ? WHERE id = ?').run(status, caseId);
      this.appendTimeline(caseId, {
        actor: existing.assignedAgent,
        module: 'Live Calls',
        action: `Call State Changed: ${labels[status]}`,
        detail: `Simulated call controls updated to "${labels[status]}".`,
        tone: 'info',
      });
      return this.getCase(caseId);
    });
  }

  public pauseSensitiveChanges(caseId: string, sourceModule = 'Live Calls'): DemoCase | null {
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;
      const nextDecision =
        existing.finalDecision === 'Pending Review'
          ? 'Sensitive Changes Paused — Independent Verification Required'
          : existing.finalDecision;
      const nextCallStatus: CallStatus =
        existing.callStatus === 'ended' ? 'ended' : 'paused_verification';
      const nextFraudStatus: FraudStatus =
        existing.fraudStatus === 'New' ? 'Under Investigation' : existing.fraudStatus;

      this.db
        .prepare(
          `UPDATE cases SET sensitive_changes_paused = 1, call_status = ?, fraud_status = ?, final_decision = ? WHERE id = ?`,
        )
        .run(nextCallStatus, nextFraudStatus, nextDecision, caseId);

      this.appendTimeline(caseId, {
        actor: existing.assignedAgent,
        module: sourceModule,
        action: 'Sensitive Account Changes Paused',
        detail:
          '2FA reset, phone number change, and account recovery held in simulation mode pending independent trusted-channel checks.',
        tone: 'warning',
      });

      this.recordSimulatedWebhook(
        'exchange.recovery.sensitive_changes_paused',
        existing,
        'Account-Recovery Audit Stream (Simulated)',
        { sensitiveChangesPaused: true },
      );

      return this.getCase(caseId);
    });
  }

  public escalateFromSupport(caseId: string): DemoCase | null {
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;
      const nextCallStatus: CallStatus =
        existing.callStatus === 'ended' ? 'ended' : 'paused_verification';
      const nextDecision =
        existing.finalDecision === 'Pending Review'
          ? 'Sensitive Changes Paused — Independent Verification Required'
          : existing.finalDecision;

      this.db
        .prepare(
          `UPDATE cases SET sensitive_changes_paused = 1, call_status = ?, priority = 'Critical', fraud_status = 'Escalated', final_decision = ? WHERE id = ?`,
        )
        .run(nextCallStatus, nextDecision, caseId);

      this.appendTimeline(caseId, {
        actor: existing.assignedAgent,
        module: 'Live Calls',
        action: 'Escalated to Fraud Centre & Trading Ops',
        detail:
          'Case elevated to Fraud Prevention Queue (Critical) and simulated review alert dispatched to Trading Operations.',
        tone: 'danger',
      });

      this.ensureTradingAlertForCase(
        existing,
        'Escalated',
        'Escalated from Support Desk — review notification only (no automated trading lock).',
      );

      this.recordSimulatedWebhook(
        'fraud_ops.case.escalated',
        existing,
        'Fraud Ops + Trading Review Webhook (Simulated)',
        { priority: 'Critical', fraudStatus: 'Escalated', reviewNotificationOnly: true },
      );

      return this.getCase(caseId);
    });
  }

  public replayIncomingCall(caseId: string): DemoCase | null {
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;
      const nowLabel = formatCurrentTimeLabel();
      const extra = this.getSetting('extra_screened_calls', 0) + 1;
      this.setSetting('extra_screened_calls', extra);
      this.setSetting('active_case_id', caseId);

      this.db
        .prepare(
          `UPDATE cases SET call_status = 'incoming', signal_state = 'none', signal_timestamp = NULL, sensitive_changes_paused = 0, fraud_status = 'New', final_decision = 'Pending Review', call_time = ? WHERE id = ?`,
        )
        .run(nowLabel, caseId);

      this.db
        .prepare(
          `UPDATE verification_checks SET status = 'pending', updated_at = NULL, updated_by = NULL, note = '' WHERE case_id = ?`,
        )
        .run(caseId);

      this.appendTimeline(
        caseId,
        {
          actor: 'Support Telephony Mock',
          module: 'Live Calls',
          action: 'Incoming Suspicious Recovery Call Replayed',
          detail: `Re-started simulated incoming call for ${existing.customerRef} claiming "${existing.callerClaim}".`,
          tone: 'info',
        },
        nowLabel,
      );

      return this.getCase(caseId);
    });
  }

  public launchNewScenarioCall(): DemoCase {
    return this.withTransaction(() => {
      const extra = this.getSetting('extra_screened_calls', 0) + 1;
      this.setSetting('extra_screened_calls', extra);
      const minOrderRow = this.db
        .prepare('SELECT COALESCE(MIN(sort_order), 0) AS minOrder FROM cases')
        .get() as { minOrder: number };

      const existingCountRow = this.db.prepare('SELECT COUNT(*) AS cnt FROM cases').get() as {
        cnt: number;
      };
      const nextNum = 1043 + extra - 1 + Math.max(0, existingCountRow.cnt - 5);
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

      this.insertCaseRecord(newCase, minOrderRow.minOrder - 1);
      this.setSetting('active_case_id', caseId);
      return this.getCase(caseId)!;
    });
  }

  public updateVerificationItem(
    caseId: string,
    checkId: VerificationCheckId,
    status: VerificationStatus,
    note?: string,
  ): DemoCase | null {
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;
      const targetCheck = existing.verificationChecklist.find((v) => v.id === checkId);
      if (!targetCheck) return null;

      const nowLabel = formatCurrentTimeLabel();
      const nextNote = note !== undefined ? note : targetCheck.note;

      this.db
        .prepare(
          `UPDATE verification_checks SET status = ?, updated_at = ?, updated_by = ?, note = ? WHERE case_id = ? AND check_id = ?`,
        )
        .run(status, nowLabel, existing.assignedAgent, nextNote, caseId, checkId);

      const tone = status === 'passed' ? 'success' : status === 'failed' ? 'danger' : 'neutral';
      this.appendTimeline(
        caseId,
        {
          actor: existing.assignedAgent,
          module: 'Verification',
          action: `Verification Check "${targetCheck.label}": ${status.toUpperCase()}`,
          detail: nextNote
            ? `Updated via independent verification panel. Note: ${nextNote}`
            : `Check marked ${status} on independent verification checklist.`,
          tone,
        },
        nowLabel,
      );

      return this.getCase(caseId);
    });
  }

  public updateFraudMetadata(
    caseId: string,
    patch: {
      assignedAnalyst?: string;
      fraudStatus?: FraudStatus;
      priority?: CasePriority;
      finalDecision?: string;
    },
  ): DemoCase | null {
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;

      if (patch.assignedAnalyst !== undefined) {
        this.db
          .prepare('UPDATE cases SET assigned_analyst = ? WHERE id = ?')
          .run(patch.assignedAnalyst, caseId);
        this.appendTimeline(caseId, {
          actor: 'Fraud Ops Lead (Demo)',
          module: 'Fraud Centre',
          action: `Analyst Assigned: ${patch.assignedAnalyst}`,
          detail: 'Case ownership updated in Fraud Prevention queue.',
          tone: 'info',
        });
      }

      if (patch.fraudStatus !== undefined) {
        let nextDecision = patch.finalDecision ?? existing.finalDecision;
        if (patch.fraudStatus === 'False Alarm') {
          nextDecision = 'Cleared After Independent Verification';
        } else if (patch.fraudStatus === 'Resolved' && nextDecision === 'Pending Review') {
          nextDecision = 'Recovery Denied — Suspected Social Engineering';
        }
        const nextPriority =
          patch.fraudStatus === 'Escalated' ? 'Critical' : (patch.priority ?? existing.priority);

        this.db
          .prepare(
            'UPDATE cases SET fraud_status = ?, priority = ?, final_decision = ? WHERE id = ?',
          )
          .run(patch.fraudStatus, nextPriority, nextDecision, caseId);

        const tone =
          patch.fraudStatus === 'Escalated'
            ? 'danger'
            : patch.fraudStatus === 'Resolved' || patch.fraudStatus === 'False Alarm'
              ? 'success'
              : 'warning';

        this.appendTimeline(caseId, {
          actor:
            (patch.assignedAnalyst ?? existing.assignedAnalyst) !== 'Unassigned'
              ? (patch.assignedAnalyst ?? existing.assignedAnalyst)
              : 'Fraud Desk (Demo)',
          module: 'Fraud Centre',
          action: `Fraud Queue Status: ${patch.fraudStatus}`,
          detail: `Case status updated to "${patch.fraudStatus}".`,
          tone,
        });

        if (patch.fraudStatus === 'Escalated') {
          this.ensureTradingAlertForCase(
            existing,
            'Escalated',
            'Escalated via Fraud Centre — simulated review notification.',
          );
          this.recordSimulatedWebhook(
            'fraud_ops.case.escalated',
            existing,
            'Fraud Ops + Trading Review Webhook (Simulated)',
            { fraudStatus: 'Escalated' },
          );
        } else if (patch.fraudStatus === 'False Alarm') {
          this.ensureTradingAlertForCase(
            existing,
            'Cleared',
            'Cleared following False Alarm resolution in Fraud Centre.',
          );
        }
      } else {
        if (patch.priority !== undefined) {
          this.db
            .prepare('UPDATE cases SET priority = ? WHERE id = ?')
            .run(patch.priority, caseId);
          this.appendTimeline(caseId, {
            actor: 'Fraud Ops (Demo)',
            module: 'Cases',
            action: `Priority Updated: ${patch.priority}`,
            detail: `Case priority changed to ${patch.priority}.`,
            tone: patch.priority === 'Critical' ? 'danger' : 'info',
          });
        }
        if (patch.finalDecision !== undefined) {
          this.db
            .prepare('UPDATE cases SET final_decision = ? WHERE id = ?')
            .run(patch.finalDecision, caseId);
          this.appendTimeline(caseId, {
            actor:
              existing.assignedAnalyst !== 'Unassigned'
                ? existing.assignedAnalyst
                : existing.assignedAgent,
            module: 'Cases',
            action: 'Final Decision Updated',
            detail: patch.finalDecision,
            tone: 'info',
          });
        }
      }

      return this.getCase(caseId);
    });
  }

  public addCaseNote(caseId: string, author: string, text: string): DemoCase | null {
    const trimmed = text.trim();
    if (!trimmed) return this.getCase(caseId);
    return this.withTransaction(() => {
      const existing = this.getCase(caseId);
      if (!existing) return null;
      const nowLabel = formatCurrentTimeLabel();
      const seq = this.nextSeq('case_notes');
      this.db
        .prepare(
          `INSERT INTO case_notes (id, case_id, seq, timestamp, author, text)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(makeId('note'), caseId, seq, nowLabel, author, trimmed);

      this.appendTimeline(
        caseId,
        {
          actor: author,
          module: 'Investigation Notes',
          action: 'Investigation Note Added',
          detail: trimmed,
          tone: 'neutral',
        },
        nowLabel,
      );

      return this.getCase(caseId);
    });
  }

  public updateTradingAlertStatus(
    alertId: string,
    status: TradingAlertStatus,
    opsNote?: string,
  ): TradingAlert | null {
    return this.withTransaction(() => {
      const row = this.db
        .prepare('SELECT * FROM trading_alerts WHERE id = ?')
        .get(alertId) as Record<string, unknown> | undefined;
      if (!row) return null;

      const nowLabel = formatCurrentTimeLabel();
      const nextNote = opsNote !== undefined ? opsNote : String(row.ops_note);
      const linkedCaseId = String(row.case_id);
      const alertSummary = `${String(row.alert_type)} (${alertId})`;

      this.db
        .prepare(
          `UPDATE trading_alerts SET status = ?, updated_at = ?, ops_note = ? WHERE id = ?`,
        )
        .run(status, nowLabel, nextNote, alertId);

      const linkedCase = this.getCase(linkedCaseId);
      if (linkedCase) {
        const tone = status === 'Escalated' ? 'danger' : status === 'Cleared' ? 'success' : 'warning';
        this.appendTimeline(
          linkedCaseId,
          {
            actor: 'Trading Ops Desk (Simulated)',
            module: 'Trading Alerts',
            action: `${alertSummary} marked ${status}`,
            detail: nextNote
              ? `${nextNote} (Review notification only — no live trading control.)`
              : `Simulated review notification status set to ${status}.`,
            tone,
          },
          nowLabel,
        );
      }

      return this.getTradingAlerts().find((a) => a.id === alertId) ?? null;
    });
  }

  public updateCalculatorInputs(patch: Partial<LossCalculatorInputs>): LossCalculatorInputs {
    const current = this.getSetting('calculator_inputs', INITIAL_CALCULATOR_INPUTS);
    const next = { ...current, ...patch };
    this.setSetting('calculator_inputs', next);
    return next;
  }

  public resetCalculatorInputs(): LossCalculatorInputs {
    this.setSetting('calculator_inputs', INITIAL_CALCULATOR_INPUTS);
    return INITIAL_CALCULATOR_INPUTS;
  }

  public updatePilotScoping(patch: Partial<PilotScopingPlan>): PilotScopingPlan {
    const current = this.getSetting('pilot_scoping', INITIAL_PILOT_SCOPING);
    const next: PilotScopingPlan = {
      ...current,
      ...patch,
      updatedAt: formatCurrentTimeLabel(),
    };
    this.setSetting('pilot_scoping', next);
    return next;
  }

  public exportCaseMarkdown(caseId: string): string | null {
    const c = this.getCase(caseId);
    if (!c) return null;
    const checksLines = c.verificationChecklist
      .map((v) => `- **${v.label}**: ${v.status.toUpperCase()}${v.note ? ` — ${v.note}` : ''}`)
      .join('\n');
    const notesLines =
      c.notes.length > 0
        ? c.notes.map((n) => `- [${n.timestamp}] **${n.author}**: ${n.text}`).join('\n')
        : '- None recorded';
    const timelineLines = c.timeline
      .map((ev) => `- [${ev.timestamp}] **${ev.action}** (${ev.module} / ${ev.actor}): ${ev.detail}`)
      .join('\n');

    return `# NeuroCall Fraud Defence System — Simulated Case Audit Report

> **DEMO ENVIRONMENT NOTICE**: All customer references, signals, verification records, and transaction alerts in this report are simulated for concept sales demonstration. Simulated voice signals are advisory only and never proof of identity or fraud.

- **Case ID**: ${c.id}
- **Customer Reference (Fake)**: ${c.customerRef}
- **Call Time**: ${c.callTime}
- **Caller Claim**: "${c.callerClaim}"
- **Requested Changes**: ${c.requestedChanges.join(', ')}
- **Simulated Signal Result**: ${SIGNAL_META[c.signalState].shortLabel} (SIMULATED DEMO SIGNAL)${c.signalTimestamp ? ` at ${c.signalTimestamp}` : ''}
- **Sensitive Changes Paused**: ${c.sensitiveChangesPaused ? 'Yes (Simulation Only)' : 'No'}
- **Support Agent**: ${c.assignedAgent}
- **Fraud Analyst**: ${c.assignedAnalyst}
- **Priority / Fraud Status**: ${c.priority} / ${c.fraudStatus}
- **Final Decision**: ${c.finalDecision}

## Independent Verification Checklist
${checksLines}

## Investigation Notes
${notesLines}

## Chronological Event Timeline
${timelineLines}
`;
  }

  public exportPilotBriefMarkdown(): string {
    const plan = this.getSetting('pilot_scoping', INITIAL_PILOT_SCOPING);
    const calc = this.getSetting('calculator_inputs', INITIAL_CALCULATOR_INPUTS);
    const model = calculateLossModel(calc);

    return `# Controlled Pilot Scoping Brief — NeuroCall Concept Workflow

> **CONCEPT PILOT BRIEF**: Generated from local demo assumptions and buyer-entered parameters. Not a forecast, SLA, or guarantee of live-call detection performance.

- **Prospect Profile**: ${plan.exchangeProfile}
- **Evaluation Mode**: ${plan.evaluationMode}
- **Estimated Daily Account-Recovery Calls**: ${plan.dailyRecoveryCallVolume} calls/day
- **Target Pilot Duration**: ${plan.targetDurationWeeks} weeks
- **Last Updated**: ${plan.updatedAt}

## Included Workflow Scope
${plan.includedWorkflows.map((w) => `- ${w}`).join('\n')}

## Success Criteria & Evaluation Notes
${plan.successCriteriaNote}

## Buyer-Entered Exposure Assumptions (Illustrative Only)
- **Estimated Loss / Incident**: ${formatGBP(calc.lossPerIncident)}
- **Estimated Incidents / Year**: ${calc.incidentsPerYear}
- **Annual Exposure (Assumption)**: ${formatGBP(model.annualExposure)}
- **Calls Screened / Year (Assumption)**: ${calc.callsScreenedPerYear.toLocaleString('en-GB')}
- **Proposed Price / Check (Assumption)**: ${formatGBP(calc.pricePerCheck, true)}
- **Illustrative Screening Cost**: ${formatGBP(model.screeningCost)}
- **Assumed Avoided Loss Share**: ${calc.assumedAvoidedSharePct}%
- **Illustrative Avoided Loss**: ${formatGBP(model.illustrativeAvoidedLoss)}
- **Illustrative Net Value**: ${formatGBP(model.illustrativeNetValue)}

## Mandatory Governance Boundaries
1. Voice signals remain advisory only — the exchange retains full decision-making authority.
2. Independent trusted-channel verification remains mandatory on every account-recovery call.
3. No passwords, OTPs, seed phrases, or wallet recovery phrases are collected or stored.
4. No automated transaction freezes or trading locks are implied without explicit exchange controls.
`;
  }
}
