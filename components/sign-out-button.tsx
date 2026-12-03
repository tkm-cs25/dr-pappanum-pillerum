"use client";

import { useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);

  async function handleSignOut() {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    try {
      await authClient.signOut();
      // Full navigation clears Next.js Client Router Cache so authenticated pages don't linger.
      window.location.assign("/login");
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleSignOut}
      className="scrapbook-btn-secondary"
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
