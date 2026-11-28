import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listApprovedConfessions } from "@/lib/services/community";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { ConfessionForm } from "@/components/community-forms";

const colorClass: Record<string, string> = {
  yellow: "note-yellow",
  pink: "note-pink",
  green: "note-green",
};

export default async function ConfessionsPage() {
  const [items, session] = await Promise.all([
    process.env.DATABASE_URL ? listApprovedConfessions() : Promise.resolve([]),
    getSession(),
  ]);

  return (
    <ScrapbookShell
      eyebrow="THE THINGS WE NEVER SAID OUT LOUD"
      title="Leave it here. Let it be kind."
      description="Anonymous confessions and appreciation notes, published only after Steward moderation. No names are stored."
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to submit
          </Link>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No confessions published yet.</strong>
          <small>Be the first to leave a kind anonymous note for the batch.</small>
        </div>
      ) : (
        <div className="note-grid mb-12">
          {items.map((item) => (
            <article key={item.id} className={`paper-note ${colorClass[item.noteColor] ?? "note-yellow"}`}>
              <span className="pin" />
              <p>“{item.body}”</p>
            </article>
          ))}
        </div>
      )}

      {session && <ConfessionForm />}
    </ScrapbookShell>
  );
}
