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
        eyebrow="BATCH STEWARDS ONLY"
        title="The scrapbook control room."
        description="This workspace is restricted to verified 2025 CSE Stewards for moderating profiles, photos, confessions, guestbook notes, and allowlist entries."
      >
        <div className="collection-paper">
          <strong>Steward access required.</strong>
          <small>
            {session
              ? `Signed in as ${session.user.email} (${session.user.role}). Only stewards can view pending submissions.`
              : "Please sign in with a Steward account."}
          </small>
          {!session && (
            <Link href="/login" className="mt-2 inline-block text-sm font-semibold text-[#A65E3F] underline">
              Go to Sign In
            </Link>
          )}
        </div>
      </ScrapbookShell>
    );
  }

  const { queue, allowlistSummary, batchmates, awardCategories } = await listPendingModerationItems();

  return (
    <ScrapbookShell
      eyebrow={`STEWARD CONTROL ROOM · ${session.user.name.toUpperCase()}`}
      title="Keep the scrapbook kind and real."
      description="Approve or reject batch submissions, manage Stewards, and add batchmates."
      headerRight={
        <Link href="/account" className="text-sm font-medium text-[#A65E3F] underline">
          Change password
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
