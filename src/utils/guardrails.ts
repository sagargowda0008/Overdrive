export interface SecretGuardrailResult {
  safe: boolean;
  reason?: string;
}

const PASSWORD_VALUE_PATTERN = /\b(?:password|passphrase)\s*(?:is|=|:)\s*\S+/i;
const OTP_VALUE_PATTERN =
  /\b(?:otp|one[- ]time\s+(?:passcode|password|code|pin)|2fa\s+code|sms\s+code|verification\s+code)\s*(?:is|=|:)?\s*\d{4,8}\b/i;
const OTP_REVERSE_PATTERN = /\b\d{4,8}\s+(?:is\s+(?:my|the)\s+)?(?:otp|2fa\s+code|sms\s+code)\b/i;
const SEED_PHRASE_VALUE_PATTERN =
  /\b(?:seed\s+phrase|recovery\s+phrase|wallet\s+recovery|mnemonic)\s*(?:is|=|:)\s*(?:[a-z]{3,12}\s+){3,}[a-z]{3,12}/i;

function looksLikeMnemonicSequence(text: string): boolean {
  const tokens = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length < 12) return false;
  const wordLikeCount = tokens.filter((t) => /^[a-z]{3,10}$/.test(t)).length;
  return wordLikeCount >= 12 && wordLikeCount / tokens.length >= 0.85;
}

/**
 * Enforces the security policy boundary: never store passwords, OTP values,
 * seed phrases, or wallet recovery phrases in notes or checklist records.
 */
export function validateNoSecrets(text: string): SecretGuardrailResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { safe: true };
  }
  if (PASSWORD_VALUE_PATTERN.test(trimmed)) {
    return {
      safe: false,
      reason:
        'Security policy blocked this entry: never store or record customer passwords or passphrases.',
    };
  }
  if (OTP_VALUE_PATTERN.test(trimmed) || OTP_REVERSE_PATTERN.test(trimmed)) {
    return {
      safe: false,
      reason:
        'Security policy blocked this entry: never request, display, or store one-time passcodes (OTPs).',
    };
  }
  if (SEED_PHRASE_VALUE_PATTERN.test(trimmed) || looksLikeMnemonicSequence(trimmed)) {
    return {
      safe: false,
      reason:
        'Security policy blocked this entry: never request, collect, or store seed phrases or wallet recovery phrases.',
    };
  }
  return { safe: true };
}
