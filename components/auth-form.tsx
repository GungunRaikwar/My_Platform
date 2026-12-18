"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

type AuthFormProps = {
  mode: "login" | "signup";
};

function getErrorMessage(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
}

function getCallbackUrl() {
  const requested = new URLSearchParams(window.location.search).get("callbackUrl");
  if (!requested) {
    return "/";
  }

  try {
    const url = new URL(requested, window.location.origin);
    return url.origin === window.location.origin
      ? `${url.pathname}${url.search}${url.hash}`
      : "/";
  } catch {
    return "/";
  }
}

export default function AuthForm({ mode }: AuthFormProps) {
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (isSignup && name.trim().length < 2) {
      setError("Enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignup) {
        const response = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
        });
        const result: unknown = await response.json();

        if (!response.ok) {
          setError(
            getErrorMessage(result) ??
              "Unable to create your account. Please try again.",
          );
          return;
        }

        setSuccess("Account created. You can now sign in.");
        setPassword("");
        setConfirmPassword("");
        return;
      }

      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
        redirectTo: getCallbackUrl(),
      });

      if (!result || result.error) {
        setError("Email or password is incorrect, or this account is inactive.");
        return;
      }

      window.location.assign(result.url ?? getCallbackUrl());
    } catch {
      setError("Unable to complete your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">{isSignup ? "Create your MyPlatform profile" : "Welcome back"}</p>
        <h1>{isSignup ? "Join MyPlatform." : "Sign in."}</h1>
        <p className="auth-intro">
          {isSignup
            ? "Save the stories you love and make your experience your own."
            : "Your plans and stories are only a step away."}
        </p>
        <div className="auth-mode-switch" aria-label="Choose an account action">
          <Link aria-current={!isSignup ? "page" : undefined} href="/login">Login</Link>
          <Link aria-current={isSignup ? "page" : undefined} href="/signup">Create account</Link>
        </div>
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <div className="form-field">
              <label htmlFor="auth-name">Name</label>
              <input
                autoComplete="name"
                id="auth-name"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </div>
          )}
          <div className="form-field">
            <label htmlFor="auth-email">Email address</label>
            <input
              autoComplete="email"
              id="auth-email"
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-field">
              <input
                autoComplete={isSignup ? "new-password" : "current-password"}
                id="auth-password"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          {isSignup && (
            <div className="form-field">
              <label htmlFor="auth-confirm-password">Confirm password</label>
              <div className="password-field">
                <input
                  autoComplete="new-password"
                  id="auth-confirm-password"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                />
                <button
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  aria-pressed={showConfirmPassword}
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  type="button"
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          )}
          {error && <p className="form-message form-message-error" role="alert">{error}</p>}
          {success && <p className="form-message form-message-success" role="status">{success}</p>}
          <p className="auth-demo-note">
            Passwords are securely hashed before storage and are never saved as plain text.
          </p>
          <button
            className="button button-primary auth-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? isSignup
                ? "Creating account..."
                : "Signing in..."
              : isSignup
                ? "Create account"
                : "Continue"}
            <span aria-hidden="true">→</span>
          </button>
        </form>
      </div>
    </section>
  );
}
