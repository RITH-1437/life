"use client";

import { useState } from "react";
import { IconButton } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    if (pending) return;
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setPending(false);
        return;
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    } catch {
      setPending(false);
    }
  }

  return (
    <IconButton
      icon="logout"
      label={pending ? "Signing out…" : "Sign out"}
      title="Sign out"
      disabled={pending}
      aria-busy={pending}
      onClick={signOut}
    />
  );
}
