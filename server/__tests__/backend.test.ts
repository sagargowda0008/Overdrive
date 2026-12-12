import test from 'node:test';
import assert from 'node:assert/strict';
import { NeuroCallRepository } from '../db.ts';
import { validateNoSecrets } from '../../src/utils/guardrails.ts';

test('SQLite repository seeds initial cases, alerts, webhooks, and pilot scoping', () => {
  const repo = new NeuroCallRepository(':memory:');
  try {
    const snap = repo.getSnapshot();
    assert.equal(snap.cases.length, 5);
    assert.equal(snap.tradingAlerts.length, 4);
    assert.equal(snap.webhookLogs.length, 2);
    assert.equal(snap.activeCaseId, 'CASE-2026-1042');
    assert.equal(snap.pilotScoping.targetDurationWeeks, 4);
  } finally {
    repo.close();
  }
});

test('SQLite repository executes full support-to-audit lifecycle and resets cleanly', () => {
  const repo = new NeuroCallRepository(':memory:');
  try {
    const signalled = repo.triggerSignal('CASE-2026-1042', 'red', 'Signal Demo', true);
    assert.ok(signalled);
    assert.equal(signalled.signalState, 'red');
    assert.equal(signalled.priority, 'Critical');

    const paused = repo.pauseSensitiveChanges('CASE-2026-1042', 'Live Calls');
    assert.equal(paused?.sensitiveChangesPaused, true);

    const escalated = repo.escalateFromSupport('CASE-2026-1042');
    assert.equal(escalated?.fraudStatus, 'Escalated');

    const verif = repo.updateVerificationItem(
      'CASE-2026-1042',
      'trusted_device',
      'passed',
      'Confirmed via enrolled hardware key',
    );
    assert.equal(
      verif?.verificationChecklist.find((v) => v.id === 'trusted_device')?.status,
      'passed',
    );

    const withNote = repo.addCaseNote(
      'CASE-2026-1042',
      'Hannah Patel',
      'Confirmed account owner did not request 2FA reset',
    );
    assert.ok(
      withNote?.notes.some((n) => n.text.includes('Confirmed account owner did not request')),
    );

    const alertUpdated = repo.updateTradingAlertStatus(
      'ALT-901',
      'Under Review',
      'Hold review confirmed',
    );
    assert.equal(alertUpdated?.status, 'Under Review');

    const auditMd = repo.exportCaseMarkdown('CASE-2026-1042');
    assert.ok(auditMd && auditMd.includes('SIMULATED DEMO SIGNAL'));
    assert.ok(auditMd.includes('Trusted-Device Approval'));

    const pilotUpdated = repo.updatePilotScoping({
      targetDurationWeeks: 6,
      dailyRecoveryCallVolume: 300,
    });
    assert.equal(pilotUpdated.targetDurationWeeks, 6);
    const pilotMd = repo.exportPilotBriefMarkdown();
    assert.ok(pilotMd.includes('6 weeks'));
    assert.ok(pilotMd.includes('300 calls/day'));

    const webhooks = repo.getWebhookLogs();
    assert.ok(webhooks.length >= 4);

    const resetSnap = repo.resetDemoData();
    const resetCase = resetSnap.cases.find((c) => c.id === 'CASE-2026-1042');
    assert.equal(resetCase?.signalState, 'none');
    assert.equal(resetCase?.fraudStatus, 'New');
  } finally {
    repo.close();
  }
});

test('Security guardrail blocks secret values while allowing safe policy notes', () => {
  assert.equal(validateNoSecrets('Caller asked for OTP — refused per policy').safe, true);
  assert.equal(validateNoSecrets('password is supersecret123').safe, false);
  assert.equal(validateNoSecrets('otp: 482910').safe, false);
  assert.equal(
    validateNoSecrets(
      'abandon ability able about above absent absorb abstract absurd abuse access accident',
    ).safe,
    false,
  );
});
