import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listApprovedMilestones } from "@/lib/services/memories";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { MilestoneForm } from "@/components/memory-upload-form";

export default async function JourneyPage() {
  const [items, session] = await Promise.all([
    process.env.DATABASE_URL ? listApprovedMilestones() : Promise.resolve([]),
    getSession(),
  ]);

  return (
    <ScrapbookShell
      eyebrow="OUR JOURNEY"
      title="One chapter at a time."
      description="A shared timeline of the first day, the first win, the big events and the small moments that became batch lore."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/journey" className="button button-primary">
            Sign in to add a milestone
          </Link>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>Our timeline is ready for its first chapter.</strong>
          <small>
            {session
              ? "Submit the first milestone below — Stewards approve it before it goes live."
              : "Sign in as a batchmate to add a milestone."}
          </small>
        </div>
      ) : (
        <div className="timeline-preview mb-12">
          <div className="timeline-line" />
          {items.map((item) => (
            <article key={item.id} className="timeline-item">
              <span className="timeline-pin" />
              <span className="timeline-date">{item.displayDateLabel}</span>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
            </article>
          ))}
        </div>
      )}

      {session && <MilestoneForm />}
    </ScrapbookShell>
  );
}
