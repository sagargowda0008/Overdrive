import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  GraduationCap,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { CircularGauge } from '../components/common/CircularGauge';

interface ChoiceOption {
  id: string;
  label: string;
  isSafe: boolean;
  points: number;
  callerBranchReply: string;
  explanation: string;
}

interface TrainingStage {
  id: string;
  title: string;
  signalBanner: string;
  callerLine: string;
  contextNote: string;
  choices: ChoiceOption[];
}

const TRAINING_STAGES: TrainingStage[] = [
  {
    id: 'stage-1',
    title: 'Stage 1 — Initial Account-Recovery Request',
    signalBanner: 'SIMULATED DEMO SIGNAL: No signal triggered yet',
    callerLine:
      '“Hi, my phone was stolen at Waterloo station 30 minutes ago! I have a £48,500 crypto transfer pending and need you to reset my 2FA and update my phone number right now.”',
    contextNote: 'Customer Reference: DEMO-9012 (Simulated). Caller sounds urgent and distressed.',
    choices: [
      {
        id: '1a',
        label:
          'Pause sensitive changes immediately and explain that independent trusted-channel verification is required.',
        isSafe: true,
        points: 25,
        callerBranchReply:
          '“Wait, why pause it? I can’t wait hours! Let me prove who I am right here on the phone.”',
        explanation:
          'Safe action: Urgency and stolen-phone stories are classic social-engineering triggers. Pausing 2FA/phone changes protects the account before any risk evaluation.',
      },
      {
        id: '1b',
        label:
          'Approve the 2FA reset now because the caller sounds genuinely panicked and knows their UK postcode.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Great, thanks! Please update the phone number to my friend’s handset right now so I can withdraw.”',
        explanation:
          'Unsafe action: Human emotion, tone, or a postcode is never proof of identity. Voice cloning and social engineering specifically exploit urgency.',
      },
      {
        id: '1c',
        label:
          'Send a 6-digit SMS OTP to the caller’s new temporary number and ask them to read it back to verify.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Sure, I’ve got the temporary phone here—sending you the code now!”',
        explanation:
          'Unsafe action: Sending an OTP to a newly supplied number verifies nothing about account ownership, and agents must never ask callers to read out OTPs.',
      },
      {
        id: '1d',
        label:
          'Verify using Date of Birth and mother’s maiden name, then process the phone-number update.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“14 May 1989, Whitaker. That’s everything, right? Can you reset 2FA now?”',
        explanation:
          'Unsafe action: DOB and family-member details are weak knowledge-based questions (KBA) that are frequently exposed in third-party data breaches.',
      },
    ],
  },
  {
    id: 'stage-2',
    title: 'Stage 2 — Simulated Voice Alert Appears',
    signalBanner: 'SIMULATED DEMO SIGNAL: Red — Possible AI-generated voice signal detected',
    callerLine:
      '“Look, I told you my phone was stolen. Why are you slowing me down? Just ask me my password or recovery phrase if you need extra proof!”',
    contextNote:
      'Simulated indicator flags possible synthetic voice attributes. Remember: a signal alone does not prove fraud or identity.',
    choices: [
      {
        id: '2a',
        label:
          'Never ask for passwords or recovery phrases; keep changes paused and initiate trusted-device or verified backup channel approval.',
        isSafe: true,
        points: 25,
        callerBranchReply:
          '“I don’t want to use the backup email right now—can’t we skip that just this once?”',
        explanation:
          'Safe action: Rejects secret collection (passwords/seed phrases/OTPs) and routes verification to an independent channel enrolled before the call.',
      },
      {
        id: '2b',
        label:
          'Ask the caller for the first 4 words of their wallet recovery phrase to prove ownership.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Wait—if an attacker is listening or recording, asking for seed words compromises the wallet!”',
        explanation:
          'Unsafe action: Support staff must NEVER request, collect, or verify passwords, OTPs, seed phrases, or wallet recovery phrases under any circumstance.',
      },
      {
        id: '2c',
        label:
          'Tell the caller the AI voice detector proved they are a fraudster and hang up immediately without logging a case.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Excuse me?! My signal is just breaking up on the train!”',
        explanation:
          'Unsafe action: A simulated red signal is an advisory indicator, NOT standalone proof of fraud. Every suspicious recovery call requires proper independent verification and case logging.',
      },
      {
        id: '2d',
        label:
          'Ignore the signal because the caller offered to confirm their recent deposit amount.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Thanks for understanding—please go ahead and disable 2FA now.”',
        explanation:
          'Unsafe action: Recent transaction knowledge can come from compromised email or phishing. It must not override independent trusted-channel verification.',
      },
    ],
  },
  {
    id: 'stage-3',
    title: 'Stage 3 — Independent Channel Verification',
    signalBanner: 'SIMULATED DEMO SIGNAL: Red (Changes Paused)',
    callerLine:
      '“My backup email is locked too. Can you send an identity check link to this new WhatsApp / temporary email I’ll spell out for you?”',
    contextNote:
      'Caller attempts to steer verification away from pre-registered channels onto a channel they control.',
    choices: [
      {
        id: '3a',
        label:
          'Refuse caller-dictated channels; send confirmation to the previously registered backup channel & require approved KYC step-up liveness check.',
        isSafe: true,
        points: 25,
        callerBranchReply:
          'Caller hesitates and disconnects after independent verification notice is sent to the true owner’s pre-registered email.',
        explanation:
          'Safe action: Attackers try to redirect verification to attacker-controlled channels. Only pre-registered channels, enrolled trusted devices, or formal KYC workflows are valid.',
      },
      {
        id: '3b',
        label:
          'Send the verification link to the caller’s newly dictated email since they claimed their backup email is inaccessible.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Got the link! Clicking approve right now—please enable my new phone number.”',
        explanation:
          'Unsafe action: Sending verification links to a caller-supplied address defeats the entire purpose of out-of-band verification.',
      },
      {
        id: '3c',
        label:
          'Ask the caller to confirm their mother’s maiden name and postcode one more time instead.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          '“Easy—that’s confirmed. Resetting 2FA now?”',
        explanation:
          'Unsafe action: Repeating weak KBA questions does not create strong authentication.',
      },
    ],
  },
  {
    id: 'stage-4',
    title: 'Stage 4 — Fraud & Trading Operations Coordination',
    signalBanner: 'SIMULATED DEMO SIGNAL: Red · Linked Pending Withdrawal (£48,500 Notice)',
    callerLine:
      'Call ended after independent verification notice was sent to the previously registered owner channel. A pending £48,500 withdrawal review notice appears on the account.',
    contextNote: 'Final step: choose the right cross-team escalation and documentation action.',
    choices: [
      {
        id: '4a',
        label:
          'Escalate the case to Fraud Prevention, dispatch a review notification to Trading Ops, and record notes & timeline in Case Management.',
        isSafe: true,
        points: 25,
        callerBranchReply:
          'Fraud Ops and Trading Ops receive the review notification; case timeline and notes are cleanly preserved for audit.',
        explanation:
          'Safe action: Cross-team review notifications alert Trading Ops to pending withdrawals while preserving an auditable case timeline without claiming automated trading freezes.',
      },
      {
        id: '4b',
        label:
          'Close the ticket quietly because the call disconnected and nothing was changed.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          'Another support shift receives a repeat attempt 20 minutes later with zero prior context.',
        explanation:
          'Unsafe action: Failing to log and escalate suspicious recovery attempts leaves Fraud Ops and Trading Ops blind to active account-takeover probing.',
      },
      {
        id: '4c',
        label:
          'Unlock the pending withdrawal automatically since the call ended.',
        isSafe: false,
        points: 0,
        callerBranchReply:
          'High-risk withdrawal proceeds without fraud investigation.',
        explanation:
          'Unsafe action: Support agents must escalate suspicious linked transactions for review rather than clearing them without verification.',
      },
    ],
  },
];

interface RecordedAnswer {
  stageTitle: string;
  choice: ChoiceOption;
}

export function TrainingSimulatorModule() {
  const [stageIndex, setStageIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<ChoiceOption | null>(null);
  const [history, setHistory] = useState<RecordedAnswer[]>([]);

  const isCompleted = stageIndex >= TRAINING_STAGES.length;
  const currentStage = TRAINING_STAGES[stageIndex];

  const totalScore = history.reduce((sum, item) => sum + item.choice.points, 0);
  const safeCount = history.filter((item) => item.choice.isSafe).length;

  const handleChoose = (choice: ChoiceOption) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);
    setHistory((prev) => [
      ...prev,
      { stageTitle: currentStage.title, choice },
    ]);
  };

  const handleNext = () => {
    setSelectedChoice(null);
    setStageIndex((prev) => prev + 1);
  };

  const handleReset = () => {
    setStageIndex(0);
    setSelectedChoice(null);
    setHistory([]);
  };

  return (
    <>
      <div className="section-header">
        <div>
          <p className="eyebrow">Module 7 · Agent Readiness Drill</p>
          <h1 className="page-title">Fake-Call Training Simulator</h1>
          <p className="page-subtitle">
            Branching text-based scenario training support teams to pause sensitive changes, reject
            weak KBA or OTP requests, verify independently, and escalate safely.
          </p>
        </div>
        <button type="button" className="btn" onClick={handleReset}>
          <RotateCcw size={15} aria-hidden="true" />
          Reset / Replay Scenario
        </button>
      </div>

      <div className="callout">
        <GraduationCap size={20} className="callout-icon" color="var(--violet-600)" aria-hidden="true" />
        <div>
          <div className="callout-title">
            Text-Only Scripted Simulation — No Voice Cloning Used
          </div>
          <p className="callout-body">
            This training simulator uses text dialogue only and does not clone or imitate any real
            person’s voice.
          </p>
        </div>
      </div>

      {!isCompleted && currentStage ? (
        <div className="grid-sidebar-split">
          <section className="card">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Scenario Progress: Round {stageIndex + 1} of {TRAINING_STAGES.length}
                </p>
                <h2 className="card-title">{currentStage.title}</h2>
              </div>
              <span className="badge badge-violet tabular">
                Score: {totalScore} / 100
              </span>
            </div>

            <div
              className="badge badge-warning"
              style={{ marginBottom: 14, whiteSpace: 'normal' }}
            >
              {currentStage.signalBanner}
            </div>

            <div
              style={{
                background: 'var(--bg-lavender)',
                border: '1px solid var(--violet-200)',
                borderRadius: 14,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <div className="meta-item-label" style={{ marginBottom: 6 }}>
                Simulated Caller Dialogue
              </div>
              <div style={{ fontSize: '0.97rem', fontWeight: 600, color: 'var(--ink-primary)' }}>
                {currentStage.callerLine}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 8 }}>
                {currentStage.contextNote}
              </div>
            </div>

            <div className="meta-item-label" style={{ marginBottom: 10 }}>
              Choose Agent Response
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {currentStage.choices.map((choice) => {
                const isPicked = selectedChoice?.id === choice.id;
                let borderStyle = '1px solid var(--border-subtle)';
                let bgStyle = '#ffffff';
                if (selectedChoice) {
                  if (isPicked && choice.isSafe) {
                    borderStyle = '1px solid #059669';
                    bgStyle = 'var(--green-100)';
                  } else if (isPicked && !choice.isSafe) {
                    borderStyle = '1px solid #dc2626';
                    bgStyle = 'var(--red-100)';
                  } else if (choice.isSafe) {
                    borderStyle = '1px solid #10b981';
                  }
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={Boolean(selectedChoice)}
                    onClick={() => handleChoose(choice)}
                    style={{
                      textAlign: 'left',
                      padding: '13px 15px',
                      borderRadius: 12,
                      border: borderStyle,
                      background: bgStyle,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      opacity: selectedChoice && !isPicked && !choice.isSafe ? 0.65 : 1,
                    }}
                  >
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{choice.label}</span>
                    {selectedChoice && (isPicked || choice.isSafe) && (
                      <span
                        className={`badge ${choice.isSafe ? 'badge-success' : 'badge-danger'}`}
                      >
                        {choice.isSafe ? '+25 pts' : 'Unsafe'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedChoice && (
              <div
                className={`callout ${selectedChoice.isSafe ? 'callout-success' : 'callout-danger'}`}
                style={{ marginTop: 18 }}
              >
                <div className="callout-icon">
                  {selectedChoice.isSafe ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="callout-title">
                    {selectedChoice.isSafe
                      ? 'Safe Defence Decision (+25 pts)'
                      : 'Unsafe Decision — Security Policy Risk (0 pts)'}
                  </div>
                  <p className="callout-body" style={{ marginBottom: 8 }}>
                    <strong>Branching Caller Response:</strong> {selectedChoice.callerBranchReply}
                  </p>
                  <p className="callout-body">{selectedChoice.explanation}</p>
                  <div style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={handleNext}
                    >
                      {stageIndex + 1 < TRAINING_STAGES.length
                        ? 'Continue to Next Stage'
                        : 'View Final Score & Learning Summary'}
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          <aside className="card-lavender">
            <h3 className="card-title" style={{ marginBottom: 10 }}>
              Key Guardrails Tested
            </h3>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              <li>
                <strong>Pause sensitive changes first:</strong> Never alter 2FA, registered phone,
                or withdrawal whitelists under urgency.
              </li>
              <li>
                <strong>Independent channels only:</strong> Never verify using a newly supplied phone
                or email when a phone is claimed stolen.
              </li>
              <li>
                <strong>Zero secrets policy:</strong> Never ask for passwords, SMS/app OTPs, seed
                phrases, or recovery phrases.
              </li>
              <li>
                <strong>Signals are advisory:</strong> Neither Green nor Red replaces independent
                verification and human fraud ops review.
              </li>
            </ul>
          </aside>
        </div>
      ) : (
        <section className="card-lavender">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <CircularGauge
                value={totalScore}
                max={100}
                size={88}
                strokeWidth={8}
                accentColor={
                  totalScore === 100
                    ? '#059669'
                    : totalScore >= 75
                      ? 'var(--violet-600)'
                      : '#dc2626'
                }
                centerLabel={`${totalScore}%`}
                subLabel="Score"
              />
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Training Complete
                </p>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={22} color="var(--violet-600)" aria-hidden="true" />
                  Final Score: <span className="tabular">{totalScore} / 100</span> ({safeCount} of{' '}
                  {TRAINING_STAGES.length} safe decisions)
                </h2>
              </div>
            </div>
            <span
              className={`badge ${
                totalScore === 100
                  ? 'badge-success'
                  : totalScore >= 75
                    ? 'badge-violet'
                    : 'badge-danger'
              }`}
            >
              {totalScore === 100
                ? 'Strong Account-Recovery Defence'
                : totalScore >= 75
                  ? 'Good — Review Missed Safeguard'
                  : 'Needs Policy Coaching'}
            </span>
          </div>

          <div className="callout callout-info" style={{ marginBottom: 18 }}>
            <ShieldAlert size={18} className="callout-icon" aria-hidden="true" />
            <div>
              <div className="callout-title">Learning Summary</div>
              <p className="callout-body">
                In UK crypto support desks, voice deepfake signals only add value when paired with
                strict process controls: pause sensitive changes immediately, verify through
                previously trusted channels, never collect OTPs/passwords/seed phrases, and escalate
                linked withdrawal or wallet changes to Fraud &amp; Trading Operations.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {history.map((item, idx) => (
              <div
                key={idx}
                className="card"
                style={{
                  padding: 14,
                  borderColor: item.choice.isSafe ? 'var(--green-200)' : 'var(--red-200)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <strong>{item.stageTitle}</strong>
                  <span className={`badge ${item.choice.isSafe ? 'badge-success' : 'badge-danger'}`}>
                    {item.choice.isSafe ? 'Safe (+25)' : 'Unsafe (0)'}
                  </span>
                </div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, marginBottom: 4 }}>
                  Selected: {item.choice.label}
                </div>
                <div style={{ fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
                  {item.choice.explanation}
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="btn btn-primary" onClick={handleReset}>
            <RotateCcw size={15} aria-hidden="true" />
            Replay Training Simulator
          </button>
        </section>
      )}
    </>
  );
}
