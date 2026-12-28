"use client";

import { IconButton } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  async function signOut() {
    const { error } = await authClient.signOut();
    if (error) return window.alert("Couldn't sign out. Try again.");
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  return <IconButton icon="logout" label="Sign out" onClick={signOut} />;
}
