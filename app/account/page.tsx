import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { ChangePasswordCard } from "@/components/change-password-card";
import { SignOutButton } from "@/components/sign-out-button";

export default async function AccountPage() {
  const session = await getSession();

  if (!session) {
    return (
      <ScrapbookShell
        eyebrow="ACCOUNT & SECURITY"
        title="Sign in to manage your account."
        description="Update your password or manage your Kahanni session."
      >
        <div className="collection-paper">
          <strong>Not signed in.</strong>
          <small>Sign in with your TKMCE email and password to update your account settings.</small>
          <div className="collection-actions">
            <Link href="/login" className="button button-primary">
              Go to Sign In
            </Link>
          </div>
        </div>
      </ScrapbookShell>
    );
  }

  return (
    <ScrapbookShell
      eyebrow={`ACCOUNT · ${session.user.role === "steward" ? "STEWARD" : "BATCHMATE"}`}
      title={session.user.name}
      description={session.user.email}
      user={{ name: session.user.name, role: session.user.role }}
      headerRight={
        <div className="flex flex-wrap items-center gap-3">
          {session.user.role === "steward" && (
            <Link href="/admin" className="text-link">
              Steward Desk
            </Link>
          )}
          <SignOutButton />
        </div>
      }
    >
      <div className="space-y-6">
        <ChangePasswordCard />
      </div>
    </ScrapbookShell>
  );
}
