const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function normalizeEmail(value: unknown) {
  if (typeof value !== "string") {
    throw new Error("Enter an email address to continue.");
  }

  const email = value.trim();
  if (!EMAIL_PATTERN.test(email)) {
    throw new Error("Enter a valid email address, such as name@example.com.");
  }

  return email;
}
