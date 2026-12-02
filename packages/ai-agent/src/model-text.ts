/** Reduce accidental credential disclosure; this is not health-data de-identification. */
export function modelText(value: string): string {
  return value
    .replace(/(?:bearer\s+\S+|(?:api[_ -]?key|token|secret|password|otp|verification code)\s*[:=]?\s*\S+)/gi, "[private]")
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b(?:\d[ ()-]*){10,19}\b/g, "[number]")
    .replace(/\b\d{6,}\b/g, "[number]");
}
