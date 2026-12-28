const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled. You can try again anytime.",
  cancelled: "Google sign-in was cancelled. You can try again anytime.",
  invalid_state: "Your sign-in session expired or was invalid. Please try again.",
  state_mismatch: "Your sign-in session expired or was invalid. Please try again.",
  oauth_callback_failed: "Google sign-in could not be completed. Please try again.",
  account_not_linked: "An account with this email already exists. Sign in with your email and password instead.",
  unable_to_link_account: "Could not link your Google account. Please sign in with your email and password.",
  email_not_found: "Google did not share an email address for this account.",
};

export function formatOAuthError(code: string, description?: string | null): string {
  const known = OAUTH_ERROR_MESSAGES[code.toLowerCase()];
  if (known) return known;
  if (description) return description;
  return "Google sign-in failed. Please try again.";
}
