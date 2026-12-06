export type CardBrand =
  | "Visa"
  | "Mastercard"
  | "Amex"
  | "RuPay"
  | "Discover"
  | "Vault Token"
  | "Unknown";

export function isAgentVaultMockToken(value: string): boolean {
  return value.trim().startsWith("av_");
}

export function detectCardBrand(raw: string): CardBrand {
  if (isAgentVaultMockToken(raw)) return "Vault Token";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "Unknown";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return "Mastercard";
  }
  if (/^(60|6521|6522|81|82|508)/.test(digits)) return "RuPay";
  if (/^(6011|65|64[4-9])/.test(digits)) return "Discover";
  return "Unknown";
}

export function formatCardNumberInput(raw: string): string {
  if (raw.trim().startsWith("av_")) return raw.trim();
  const digits = raw.replace(/\D/g, "");
  const brand = detectCardBrand(digits);
  if (brand === "Amex") {
    const trimmed = digits.slice(0, 15);
    const p1 = trimmed.slice(0, 4);
    const p2 = trimmed.slice(4, 10);
    const p3 = trimmed.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(" ");
  }
  const trimmed = digits.slice(0, 16);
  return trimmed.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

/**
 * Standard ISO/IEC 7812 Luhn checksum validation.
 */
export function passesLuhnCheck(digits: string): boolean {
  if (!/^\d+$/.test(digits) || digits.length < 13) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number.parseInt(digits[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(raw: string): {
  valid: boolean;
  brand: CardBrand;
  error: string | null;
} {
  if (isAgentVaultMockToken(raw)) {
    return { valid: true, brand: "Vault Token", error: null };
  }
  const digits = raw.replace(/\D/g, "");
  const brand = detectCardBrand(digits);
  if (!digits) return { valid: false, brand, error: null };

  const expectedLen = brand === "Amex" ? 15 : 16;
  if (digits.length < expectedLen) {
    return {
      valid: false,
      brand,
      error: `Enter ${expectedLen} digits (${digits.length}/${expectedLen})`,
    };
  }
  if (!passesLuhnCheck(digits)) {
    return {
      valid: false,
      brand,
      error: "Invalid card number (failed Luhn check)",
    };
  }
  return { valid: true, brand, error: null };
}

export function formatExpiryInput(raw: string): string {
  if (raw.trim().startsWith("av_")) return raw.trim();
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateExpiry(
  raw: string,
  now: Date = new Date()
): { valid: boolean; error: string | null } {
  if (isAgentVaultMockToken(raw)) return { valid: true, error: null };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, error: null };

  const match = /^(\d{2})\/(\d{2})$/.exec(trimmed);
  if (!match) {
    return { valid: false, error: "Use MM/YY format" };
  }
  const month = Number.parseInt(match[1], 10);
  const yearTwo = Number.parseInt(match[2], 10);
  if (month < 1 || month > 12) {
    return { valid: false, error: "Month must be 01–12" };
  }

  const fullYear = 2000 + yearTwo;
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (fullYear < currentYear || (fullYear === currentYear && month < currentMonth)) {
    return { valid: false, error: "Card is expired" };
  }
  if (fullYear > currentYear + 15) {
    return { valid: false, error: "Check expiry year" };
  }
  return { valid: true, error: null };
}

export function formatCvvInput(raw: string, brand: CardBrand): string {
  if (raw.trim().startsWith("av_")) return raw.trim();
  const maxLen = brand === "Amex" ? 4 : 3;
  return raw.replace(/\D/g, "").slice(0, maxLen);
}

export function validateCvv(
  raw: string,
  brand: CardBrand
): { valid: boolean; error: string | null } {
  if (isAgentVaultMockToken(raw)) return { valid: true, error: null };
  const digits = raw.replace(/\D/g, "");
  if (!digits) return { valid: false, error: null };
  const requiredLen = brand === "Amex" ? 4 : 3;
  if (digits.length !== requiredLen) {
    return {
      valid: false,
      error: `Enter ${requiredLen} digits`,
    };
  }
  return { valid: true, error: null };
}
