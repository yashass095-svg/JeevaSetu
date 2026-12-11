import { FirebaseError } from "firebase/app";

const loggedErrors = new WeakSet<object>();

function safeDiagnosticText(value: string, maxLength = 500) {
  return value
    .replace(/\bBearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[redacted-api-key]")
    .replace(
      /\b(uid|donorId|volunteerUid|recoveryPartnerId|acceptedBy)\s*[:=]\s*["']?[^,\s}"']+/gi,
      "$1=[redacted]",
    )
    .replace(
      /\b(latitude|longitude|accuracyM|lat|lng)\s*[:=]\s*["']?-?\d+(?:\.\d+)?/gi,
      "$1=[redacted]",
    )
    .replace(
      /\b(password|token|secret|api[-_ ]?key|authorization)\s*[:=]\s*["']?[^"'\s,;]+/gi,
      "$1=[redacted]",
    )
    .replace(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      "[redacted-email]",
    )
    .replace(
      /\b(users|food_donations|inspections|recovery_requests|ngo_declines)\/[^\s/?#]+/g,
      "$1/[redacted-id]",
    )
    .replace(/\b[A-Za-z0-9_-]{28,}\b/g, "[redacted-id]")
    .slice(0, maxLength);
}

export function logFirebaseError(error: unknown, operation: string) {
  const isObject = (typeof error === "object" && error !== null) ||
    typeof error === "function";
  if (isObject) {
    const errorObject = error as object;
    if (loggedErrors.has(errorObject)) return;
    loggedErrors.add(errorObject);
  }

  const details =
    typeof error === "object" && error !== null
      ? (error as {
          name?: unknown;
          code?: unknown;
          message?: unknown;
          stack?: unknown;
        })
      : null;
  const name =
    error instanceof Error
      ? error.name
      : typeof details?.name === "string"
        ? details.name
        : "UnknownError";
  const code =
    typeof details?.code === "string" ? details.code : "unknown";
  const message =
    error instanceof Error
      ? error.message
      : typeof details?.message === "string"
        ? details.message
        : "A non-Error value was thrown.";
  const stack =
    error instanceof Error
      ? error.stack
      : typeof details?.stack === "string"
        ? details.stack
        : null;

  console.error("[Firebase] operation failed", {
    operation: safeDiagnosticText(operation),
    name: safeDiagnosticText(name),
    code: safeDiagnosticText(code),
    message: safeDiagnosticText(message),
    ...(stack ? { stack: safeDiagnosticText(stack, 3000) } : {}),
  });
}

export async function withFirebaseOperation<T>(
  operation: string,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch (error) {
    logFirebaseError(error, operation);
    throw error;
  }
}

export function getFirebaseErrorMessage(
  error: unknown,
  action: string,
  operation = action,
) {
  logFirebaseError(error, operation);

  if (!(error instanceof FirebaseError)) {
    return error instanceof Error
      ? error.message
      : `Could not ${action}. Please try again.`;
  }

  if (
    error.code === "auth/invalid-api-key" ||
    error.code.startsWith("auth/api-key-not-valid")
  ) {
    return "Firebase rejected this Web App API key. In Firebase Console, compare frontend/.env.local with Project settings → General → Your apps → Web app. In Google Cloud Console, check that the key is enabled and its API and website restrictions allow Firebase Authentication. Restart Next.js after correcting the configuration.";
  }

  if (error.code === "auth/invalid-email") {
    return "Firebase rejected the email address. Remove leading or trailing spaces and enter a valid address, such as name@example.com.";
  }

  if (
    error.code === "unauthenticated" ||
    error.code.endsWith("/unauthenticated")
  ) {
    return "Your Firebase session is missing or expired. Sign in again before accessing JeevaSetu records.";
  }

  if (
    error.code === "permission-denied" ||
    error.code.endsWith("/permission-denied")
  ) {
    return "Firebase denied this request. Confirm that you are signed in, your account has the required role, and the deployed Firestore rules match this app.";
  }

  if (
    error.code === "unavailable" ||
    error.code === "network-request-failed" ||
    error.code === "deadline-exceeded"
  ) {
    return "Firebase is temporarily unreachable. Check your connection and try again.";
  }

  if (error.code === "not-found" || error.code.endsWith("/not-found")) {
    return "That Firestore record no longer exists. Refresh the dashboard and try again.";
  }

  if (
    error.code === "already-exists" ||
    error.code.endsWith("/already-exists")
  ) {
    return "That record has already been created or processed. Refresh the dashboard before trying again.";
  }

  if (error.code === "failed-precondition") {
    return "Firebase could not complete this request. Check the Firestore database and required indexes.";
  }

  return `Could not ${action} (${error.code}). Please try again.`;
}
