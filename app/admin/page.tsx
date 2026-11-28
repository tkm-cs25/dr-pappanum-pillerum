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

  const data = await listPendingModerationItems();

  const queue = [
    ...data.pendingProfiles.map((p) => {
      const links = Object.entries(p.socialsJson ?? {})
        .filter(([, value]) => Boolean(value))
        .map(([k, v]) => `${k}: ${v}`)
        .join(" · ");
      const parts = [p.roleTagline, p.bio, p.avatarUrl ? `avatar: ${p.avatarUrl}` : null, links].filter(Boolean);
      return {
        id: p.id,
        entity: "profile" as const,
        label: "Profile",
        title: p.displayName,
        detail: parts.join(" — "),
      };
    }),
    ...data.pendingPhotos.map((p) => ({
      id: p.id,
      entity: "photo" as const,
      label: "Photo",
      title: p.caption,
      detail: p.blobUrl,
    })),
    ...data.pendingMilestones.map((m) => ({
      id: m.id,
      entity: "milestone" as const,
      label: "Milestone",
      title: `${m.displayDateLabel} — ${m.title}`,
      detail: m.summary,
    })),
    ...data.pendingConfessions.map((c) => ({
      id: c.id,
      entity: "confession" as const,
      label: "Confession",
      title: `Note (${c.noteColor})`,
      detail: c.body,
    })),
    ...data.pendingGuestbook.map((g) => ({
      id: g.id,
      entity: "guestbook" as const,
      label: "Guestbook Note",
      title: g.authorDisplayName,
      detail: g.message,
    })),
    ...data.pendingCapsules.map((t) => ({
      id: t.id,
      entity: "timeCapsule" as const,
      label: "Time Capsule Letter",
      title: `${t.title} (To: ${t.recipientLabel})`,
      detail: `Reveals ${t.revealAt.toISOString().slice(0, 10)} — ${t.body}`,
    })),
    ...data.pendingNominations.map((n) => ({
      id: n.id,
      entity: "nomination" as const,
      label: "Nomination",
      title: "Nomination",
      detail: n.reason,
    })),
    ...data.pendingProjects.map((pr) => {
      const links = [pr.repoUrl ? `repo: ${pr.repoUrl}` : null, pr.liveUrl ? `live: ${pr.liveUrl}` : null]
        .filter(Boolean)
        .join(" · ");
      const parts = [pr.tagline, pr.description, links].filter(Boolean);
      return {
        id: pr.id,
        entity: "project" as const,
        label: "Project",
        title: pr.title,
        detail: parts.join(" — "),
      };
    }),
  ];

  return (
    <ScrapbookShell
      eyebrow={`STEWARD CONTROL ROOM · ${session.user.name.toUpperCase()}`}
      title="Keep the scrapbook kind and real."
      description="Approve or reject batch submissions and manage the 2025 CSE allowlist."
    >
      <AdminModerationPanel queue={queue} allowlist={data.allowlist} />
    </ScrapbookShell>
  );
}
