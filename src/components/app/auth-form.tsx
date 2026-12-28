"use client";

import Link from "next/link";
import { useState } from "react";
import { PrimaryButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const registering = mode === "register";

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setError("");
    setPending(true);

    try {
      const { error } = registering
        ? await authClient.signUp.email({ email, password, name: String(form.get("name")).trim() })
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
    }
    setPending(false);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col justify-center gap-section border-l-2 border-outline-variant px-page-margin py-gutter-xl">
      <h1 className="font-headline text-display-lg-mobile">
        {registering ? "Start your " : "Welcome "}
        <span className="italic text-primary">{registering ? "notebook" : "back"}</span>
      </h1>

      <form onSubmit={submit} className="flex flex-col gap-gutter-md">
        {registering && (
          <Field label="Name">
            <input name="name" required maxLength={255} autoComplete="name" className={inputClass} />
          </Field>
        )}
        <Field label="Email">
          <input name="email" type="email" required maxLength={255} autoComplete="email" className={inputClass} />
        </Field>
        <Field label="Password">
          <input
            name="password"
            type="password"
            required
            minLength={registering ? 8 : undefined}
            autoComplete={registering ? "new-password" : "current-password"}
            className={inputClass}
          />
        </Field>
        {error && (
          <p role="alert" className="text-body-md text-error">
            {error}
          </p>
        )}
        <PrimaryButton type="submit" disabled={pending} className="disabled:opacity-60">
          {registering ? "Create account" : "Sign in"}
        </PrimaryButton>
      </form>

      <p className="text-body-md text-on-surface-variant">
        {registering ? "Already have an account? " : "New here? "}
        <Link href={registering ? "/login" : "/register"} className="text-primary underline">
          {registering ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}
