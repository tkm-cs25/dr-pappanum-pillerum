import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listApprovedGuestbookEntries } from "@/lib/services/community";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { GuestbookForm } from "@/components/community-forms";

export default async function GuestbookPage() {
  const [entries, session] = await Promise.all([
    process.env.DATABASE_URL ? listApprovedGuestbookEntries() : Promise.resolve([]),
    getSession(),
  ]);

  return (
    <ScrapbookShell
      eyebrow="GUESTBOOK"
      title="A note for the people who were here."
      description="A public wall of messages, thank-yous and tiny reminders. Guestbook Notes appear after Steward approval."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/guestbook" className="button button-primary">
            Sign in to sign
          </Link>
        ) : null
      }
    >
      {entries.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>The guestbook is fresh and waiting.</strong>
          <small>
            {session
              ? "Leave the first Guestbook Note below — Stewards approve it before it goes live."
              : "Sign in as a batchmate to leave the first note."}
          </small>
        </div>
      ) : (
        <div className="mb-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          {entries.map((entry) => (
            <article key={entry.id} className="scrapbook-card p-6">
              <p className="text-base leading-relaxed text-[#34312d] break-words">“{entry.message}”</p>
              <footer className="mt-4 text-xs font-bold uppercase tracking-wider text-[#87452f]">
                — {entry.authorDisplayName}
              </footer>
            </article>
          ))}
        </div>
      )}

      {session && <GuestbookForm defaultName={session.user.name} />}
    </ScrapbookShell>
  );
}
