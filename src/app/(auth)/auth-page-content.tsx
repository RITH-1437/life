import { Suspense } from "react";
import { AuthForm } from "@/components/app/auth-form";
import { formatOAuthError } from "@/lib/auth/oauth-errors";

export type AuthSearchParams = Promise<{ error?: string | string[]; error_description?: string | string[] }>;

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

async function AuthFormWithError({
  mode,
  searchParams,
}: {
  mode: "login" | "register";
  searchParams: AuthSearchParams;
}) {
  const params = await searchParams;
  const code = first(params.error);
  const initialError = code ? formatOAuthError(code, first(params.error_description)) : "";
  return <AuthForm mode={mode} initialError={initialError} />;
}

export function AuthPageContent({
  mode,
  searchParams,
}: {
  mode: "login" | "register";
  searchParams: AuthSearchParams;
}) {
  return (
    <Suspense fallback={<AuthForm mode={mode} />}>
      <AuthFormWithError mode={mode} searchParams={searchParams} />
    </Suspense>
  );
}
