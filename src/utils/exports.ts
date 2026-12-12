import type { DemoCase, LossCalculatorInputs, PilotScopingPlan } from '../types/demo.ts';
import { SIGNAL_META, formatGBP } from './formatters.ts';
import { calculateLossModel } from './lossCalculator.ts';

export function buildCaseAuditMarkdown(c: DemoCase): string {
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

export function buildPilotBriefMarkdown(
  plan: PilotScopingPlan,
  calc: LossCalculatorInputs,
): string {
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

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
