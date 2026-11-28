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
      eyebrow="LEAVE YOUR MARK"
      title="A note for the people who were here."
      description="A public wall of messages, thank-yous and tiny reminders. Entries appear after Steward approval."
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to sign
          </Link>
        ) : null
      }
    >
      {entries.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>The guestbook is fresh and waiting.</strong>
          <small>Sign in as a batchmate to leave the first note.</small>
        </div>
      ) : (
        <div className="mb-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          {entries.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6">
              <p className="text-base leading-relaxed text-[#34312D]">“{entry.message}”</p>
              <footer className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#A65E3F]">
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
