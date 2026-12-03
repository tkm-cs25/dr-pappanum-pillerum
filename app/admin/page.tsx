import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listPendingModerationItems } from "@/lib/services/admin";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { AdminModerationPanel } from "@/components/admin-moderation-tabs";

export default async function AdminPage() {
  const session = await getSession();

  if (!session || session.user.role !== "steward") {
    return (
      <ScrapbookShell
        eyebrow="STEWARD DESK"
        title="The scrapbook control room."
        description="This workspace is restricted to verified 2025 CSE Stewards for moderating profiles, photos, confessions, guestbook notes, and allowlist entries."
        user={session ? { name: session.user.name, role: session.user.role } : null}
      >
        <div className="collection-paper">
          <strong>Steward access required.</strong>
          <small>
            {session
              ? `Signed in as ${session.user.email} (${session.user.role}). Only stewards can view pending submissions.`
              : "Please sign in with a Steward account."}
          </small>
          {!session && (
            <div className="collection-actions">
              <Link href="/login?next=/admin" className="button button-primary">
                Go to Sign In
              </Link>
            </div>
          )}
        </div>
      </ScrapbookShell>
    );
  }

  const { queue, allowlistSummary, batchmates, awardCategories } = await listPendingModerationItems();

  return (
    <ScrapbookShell
      eyebrow={`STEWARD DESK · ${session.user.name.toUpperCase()}`}
      title="Keep the scrapbook kind and real."
      description="Approve or reject batch submissions, manage Stewards, and add batchmates."
      user={{ name: session.user.name, role: session.user.role }}
      headerRight={
        <Link href="/account" className="text-link">
          My Account
        </Link>
      }
    >
      <AdminModerationPanel
        queue={queue}
        allowlistSummary={allowlistSummary}
        batchmates={batchmates}
        awardCategories={awardCategories}
        currentUserId={session.user.id}
      />
    </ScrapbookShell>
  );
}
