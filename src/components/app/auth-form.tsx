"use client";

import Link from "next/link";
import { useState } from "react";
import { PrimaryButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { authClient } from "@/lib/auth/client";
import { formatOAuthError } from "@/lib/auth/oauth-errors";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  );
}

export function AuthForm({ mode, initialError = "" }: { mode: "login" | "register"; initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const registering = mode === "register";
  const busy = pending || googlePending;

  async function signInWithGoogle() {
    if (busy) return;
    setError("");
    setGooglePending(true);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: registering ? "/register" : "/login",
      });
      if (error) {
        setError(formatOAuthError(error.code ?? "oauth_callback_failed", error.message));
        setGooglePending(false);
      }
      // On success the browser navigates to Google's consent screen.
    } catch {
      setError("Couldn't reach the sign-in service. Try again.");
      setGooglePending(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = registering ? String(form.get("name") ?? "").trim() : "";

    if (registering && !name) {
      setError("Please enter your name.");
      return;
    }
    if (!email) {
      setError("Please enter your email address.");
      return;
    }
    if (registering && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError("");
    setPending(true);

    try {
      const { error } = registering
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });

      if (!error) {
        // Full navigation, so no state from an earlier session survives.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/dashboard");
        return;
      }
      setError(error.message || "That didn't work. Check your details and try again.");
    } catch {
      setError("Couldn't reach the sign-in service. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-dvh bg-surface-container/40">
      <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-center bg-surface px-page-margin pt-[max(24px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] sm:border-x sm:border-outline-variant sm:shadow-sm">
        <div className="flex flex-col gap-gutter-xl">
          <header className="flex flex-col gap-gutter-sm">
            <span className="text-label-sm uppercase tracking-wider text-primary">life-2027</span>
            <h1 className="text-balance font-headline text-display-lg-mobile">
              {registering ? "Start your " : "Welcome "}
              <span className="relative inline-block px-gutter-xs italic text-primary">
                {registering ? "notebook" : "back"}
                <svg
                  aria-hidden="true"
                  fill="none"
                  preserveAspectRatio="none"
                  viewBox="0 0 110 14"
                  className="pointer-events-none absolute -bottom-1 left-0 h-3 w-full"
                >
                  <path
                    d="M3 9C28 3 78 3 106 8"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="text-pretty text-body-md text-on-surface-variant">
              Goals, tasks, habits, mood and money in one quiet notebook.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm rounded-md border border-error/40 bg-error/5 px-gutter-md py-gutter-sm text-body-md text-error"
            >
              <Icon name="error" className="mt-0.5 shrink-0 text-[18px]" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-gutter-lg">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              aria-busy={googlePending}
              className="inline-flex min-h-touch-target w-full items-center justify-center gap-gutter-sm rounded-full border border-outline-variant bg-surface-container-low px-gutter-xl py-gutter-md text-label-lg text-on-surface transition duration-[120ms] hover:border-primary hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
            >
              <GoogleMark />
              {googlePending ? "Redirecting to Google…" : "Continue with Google"}
            </button>

            <div className="flex items-center gap-gutter-md text-label-sm uppercase tracking-wider text-on-surface-variant">
              <span className="h-px flex-1 bg-outline-variant" />
              <span>or</span>
              <span className="h-px flex-1 bg-outline-variant" />
            </div>

            <form onSubmit={submit} className="flex flex-col gap-gutter-md" aria-busy={pending}>
              {registering && (
                <Field label="Name">
                  <input
                    name="name"
                    required
                    maxLength={255}
                    autoComplete="name"
                    placeholder="Your name"
                    className={inputClass}
                  />
                </Field>
              )}
              <Field label="Email">
                <input
                  name="email"
                  type="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={255}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </Field>
              <div className="flex flex-col gap-gutter-xs">
                <Field label="Password">
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={registering ? 8 : undefined}
                      autoComplete={registering ? "new-password" : "current-password"}
                      placeholder={registering ? "At least 8 characters" : "Enter your password"}
                      className={`${inputClass} pr-[52px]`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 flex w-touch-target items-center justify-center rounded-r-md text-on-surface-variant transition duration-[120ms] hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                    >
                      <Icon name={showPassword ? "visibility_off" : "visibility"} className="text-[20px]" />
                    </button>
                  </div>
                </Field>
                {registering && (
                  <p className="text-label-sm tracking-normal text-on-surface-variant">
                    Must be at least 8 characters.
                  </p>
                )}
              </div>

              <PrimaryButton type="submit" disabled={busy} aria-busy={pending} className="mt-gutter-xs w-full">
                {pending
                  ? registering
                    ? "Creating account…"
                    : "Signing in…"
                  : registering
                    ? "Create account"
                    : "Sign in"}
              </PrimaryButton>
            </form>
          </div>

          <p className="border-t border-outline-variant/60 pt-gutter-lg text-center text-body-md text-on-surface-variant">
            {registering ? "Already have an account? " : "New here? "}
            <Link
              href={registering ? "/login" : "/register"}
              className="inline-flex min-h-touch-target items-center rounded-sm px-gutter-xs font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {registering ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
