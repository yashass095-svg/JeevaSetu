"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import {
  createDonorAccount,
  requestPasswordReset,
  signIn,
} from "@/lib/auth-service";
import { normalizeEmail } from "@/lib/email-validation";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { useAppData } from "@/components/app-provider";
import type { UserRole } from "@/types";

const PASSWORD_RESET_SUCCESS =
  "If an account exists for this email, password reset instructions have been sent. Check your inbox and spam folder.";

const roleLabels: Record<UserRole, string> = {
  donor: "Donor",
  inspector: "Inspector",
  ngo: "NGO Partner",
  recovery: "Recovery Partner",
  admin: "Administrator",
};

export function LoginForm({
  selectedRole = null,
}: {
  selectedRole?: UserRole | null;
}) {
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();
  const {
    refreshAccount,
    status: accountStatus,
    error: accountError,
  } = useAppData();
  const displayedError =
    error ??
    (!isResettingPassword &&
    (accountStatus === "profile_missing" || accountStatus === "error")
      ? accountError
      : null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreatingAccount && selectedRole && selectedRole !== "donor") {
      setError("Only donor accounts can be created through public registration.");
      return;
    }
    const form = event.currentTarget;
    const emailField = form.elements.namedItem("email");

    if (!(emailField instanceof HTMLInputElement)) {
      setError("The sign-in form is incomplete. Refresh the page and try again.");
      return;
    }

    let email: string;
    try {
      email = normalizeEmail(emailField.value);
    } catch (validationError) {
      setError(
        validationError instanceof Error
          ? validationError.message
          : "Enter a valid email address.",
      );
      return;
    }
    emailField.value = email;

    if (isResettingPassword) {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);
      try {
        await requestPasswordReset(email);
        setSuccess(PASSWORD_RESET_SUCCESS);
      } catch (resetError) {
        if (
          resetError instanceof FirebaseError &&
          resetError.code === "auth/user-not-found"
        ) {
          setSuccess(PASSWORD_RESET_SUCCESS);
        } else if (
          resetError instanceof FirebaseError &&
          resetError.code === "auth/invalid-email"
        ) {
          setError("Enter a valid email address.");
        } else if (
          resetError instanceof FirebaseError &&
          resetError.code === "auth/network-request-failed"
        ) {
          setError(
            "We couldn't reach the password reset service. Check your connection and try again.",
          );
        } else if (
          resetError instanceof Error &&
          resetError.message.startsWith("Firebase configuration is missing:")
        ) {
          setError(
            "Password recovery is unavailable because Firebase is not configured. Please contact support.",
          );
        } else if (
          resetError instanceof Error &&
          resetError.message === "Firebase Authentication is unavailable."
        ) {
          setError(
            "Password recovery is unavailable right now. Please contact support.",
          );
        } else if (
          resetError instanceof FirebaseError &&
          resetError.code === "auth/too-many-requests"
        ) {
          setError(
            "Too many password reset attempts. Please wait a while and try again.",
          );
        } else {
          setError(
            "We couldn't send password reset instructions right now. Please try again later.",
          );
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const passwordField = form.elements.namedItem("password");
    const nameField = form.elements.namedItem("name");
    if (!(passwordField instanceof HTMLInputElement)) {
      setError("The sign-in form is incomplete. Refresh the page and try again.");
      return;
    }

    const password = passwordField.value;
    if (!password) {
      setError(
        isCreatingAccount
          ? "Enter a password to create your account."
          : "Enter your password to sign in.",
      );
      return;
    }

    let name = "";
    if (isCreatingAccount) {
      if (!(nameField instanceof HTMLInputElement) || !nameField.value.trim()) {
        setError("Enter your name to create a donor account.");
        return;
      }
      name = nameField.value.trim();
      if (password.length < 6) {
        setError("Use a password with at least 6 characters.");
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      if (isCreatingAccount) {
        await createDonorAccount(name, email, password);
        await refreshAccount();
        setSuccess("Your donor account is ready. Opening your dashboard…");
        router.push("/dashboard/donor");
      } else {
        const profile = await signIn(email, password, selectedRole ?? undefined);
        setSuccess("Signed in successfully. Opening your dashboard…");
        router.push(`/dashboard/${profile.role}`);
      }
    } catch (submitError) {
      if (submitError instanceof FirebaseError) {
        if (submitError.code === "auth/email-already-in-use") {
          setError("An account already uses this email. Sign in instead.");
        } else if (submitError.code === "auth/invalid-credential") {
          setError("The email or password is incorrect.");
        } else if (submitError.code === "auth/weak-password") {
          setError("Use a password with at least 6 characters.");
        } else {
          setError(getFirebaseErrorMessage(submitError, "authenticate"));
        }
      } else if (submitError instanceof Error) {
        setError(submitError.message);
      } else {
        setError("Could not authenticate. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit} noValidate>
      {isCreatingAccount && (
        <label>
          Your name
          <input
            type="text"
            name="name"
            autoComplete="name"
            maxLength={100}
            required
          />
        </label>
      )}
      <label>
        Email address
        <input
          type="email"
          name="email"
          placeholder="you@atme.edu.in"
          autoComplete="email"
          required
        />
      </label>
      {!isResettingPassword && (
        <>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete={
                isCreatingAccount ? "new-password" : "current-password"
              }
              minLength={6}
              required
            />
          </label>
          {!isCreatingAccount && (
            <button
              className="text-link"
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setIsResettingPassword(true);
                setError(null);
                setSuccess(null);
              }}
            >
              Forgot Password?
            </button>
          )}
        </>
      )}
      <p className="form-note">
        {isResettingPassword
          ? "Enter your email address and we’ll send password reset instructions if an account exists."
          : isCreatingAccount
            ? "New accounts are created as donors. Staff roles must be assigned by a project administrator."
            : selectedRole
              ? `Use your ${roleLabels[selectedRole]} account. Access is checked against your verified profile.`
              : "Use your JeevaSetu account. Your workspace is determined by its verified role."}
      </p>
      {displayedError && (
        <p className="form-error" role="alert">
          {displayedError}
        </p>
      )}
      {success && (
        <p className="form-success" role="status">
          {success}
        </p>
      )}
      <button
        className="button button-primary button-full"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting
          ? isResettingPassword
            ? "Sending…"
            : "Please wait…"
          : isResettingPassword
            ? "Send reset email"
            : isCreatingAccount
              ? "Create donor account"
              : "Sign in"}
        <span aria-hidden="true">→</span>
      </button>
      {isResettingPassword ? (
        <button
          className="text-link auth-mode-toggle"
          type="button"
          disabled={isSubmitting}
          onClick={() => {
            setIsResettingPassword(false);
            setError(null);
            setSuccess(null);
          }}
        >
          Back to sign in
        </button>
      ) : selectedRole === null || selectedRole === "donor" ? (
        <button
          className="text-link auth-mode-toggle"
          type="button"
          disabled={isSubmitting}
          onClick={() => {
            setIsCreatingAccount(!isCreatingAccount);
            setError(null);
            setSuccess(null);
          }}
        >
          {isCreatingAccount
            ? "Already have an account? Sign in"
            : "New to JeevaSetu? Create a donor account"}
        </button>
      ) : null}
    </form>
  );
}
