import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { countSealedTimeCapsules, listUnlockedTimeCapsules } from "@/lib/services/community";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { TimeCapsuleForm } from "@/components/community-forms";

export default async function TimeCapsulePage() {
  const [unlocked, sealedCount, session] = await Promise.all([
    process.env.DATABASE_URL ? listUnlockedTimeCapsules() : Promise.resolve([]),
    process.env.DATABASE_URL ? countSealedTimeCapsules() : Promise.resolve(0),
    getSession(),
  ]);

  return (
    <ScrapbookShell
      eyebrow="FOR THE FUTURE US"
      title="Write it now. Open it later."
      description="Letters to future selves and messages from the batch, sealed safely in Neon until their reveal date."
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to seal a letter
          </Link>
        ) : null
      }
    >
      <div className="mb-8 rounded-xl border border-[#D9B98C] bg-[#EFE4CC]/60 px-5 py-3 text-sm text-[#34312D]">
        <strong>{sealedCount}</strong> approved letter{sealedCount === 1 ? "" : "s"} currently sealed for future reveal dates.
      </div>

      {unlocked.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No letters have reached their reveal date yet.</strong>
          <small>Seal a letter below — it will unlock automatically on the date you choose.</small>
        </div>
      ) : (
        <div className="mb-12 space-y-5">
          {unlocked.map((letter) => (
            <article key={letter.id} className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#526B50]">
                TO: {letter.recipientLabel}
              </span>
              <h3 className="mt-1 font-serif text-xl text-[#34312D]">{letter.title}</h3>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#34312D]">
                {letter.body}
              </p>
            </article>
          ))}
        </div>
      )}

      {session && <TimeCapsuleForm />}
    </ScrapbookShell>
  );
}
