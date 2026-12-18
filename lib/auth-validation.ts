export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function hasValidPasswordLength(password: string): boolean {
  const byteLength = Buffer.byteLength(password, "utf8");
  return byteLength >= 8 && byteLength <= 72;
}

export function isValidNewPassword(password: string): boolean {
  return hasValidPasswordLength(password);
}

export function isValidLoginPassword(password: string): boolean {
  return password.length > 0 && Buffer.byteLength(password, "utf8") <= 72;
}
