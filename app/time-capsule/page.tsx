import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import {
  countSealedTimeCapsules,
  listMyTimeCapsules,
  listUnlockedTimeCapsules,
} from "@/lib/services/community";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { TimeCapsuleForm } from "@/components/community-forms";

export default async function TimeCapsulePage() {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const now = new Date();
  const minRevealDate = new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10);
  const sessionPromise = getSession();
  const [session, unlocked, sealedCount, myLetters] = await Promise.all([
    sessionPromise,
    hasDb ? listUnlockedTimeCapsules(now) : Promise.resolve([]),
    hasDb ? countSealedTimeCapsules(now) : Promise.resolve(0),
    hasDb
      ? sessionPromise.then((s) => (s ? listMyTimeCapsules(s.user.id, now) : []))
      : Promise.resolve([]),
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

      {session && myLetters.length > 0 && (
        <section className="mb-12 space-y-4">
          <h2 className="font-serif text-xl text-[#34312D]">Your Time Capsule Letters ({myLetters.length})</h2>
          <div className="space-y-3">
            {myLetters.map((letter) => (
              <article key={letter.id} className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-wider text-[#6E655A]">
                  <span>
                    TO: {letter.recipientLabel} · {letter.isPublicOnReveal ? "Public on reveal" : "Private"}
                  </span>
                  <span>
                    {letter.status} · Reveals {letter.revealAt.toISOString().slice(0, 10)}
                  </span>
                </div>
                <h3 className="mt-1 font-serif text-lg text-[#34312D]">{letter.title}</h3>
                {letter.isUnlocked && letter.body ? (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#34312D]">
                    {letter.body}
                  </p>
                ) : (
                  <p className="mt-2 text-xs italic text-[#6E655A]">
                    Sealed until {letter.revealAt.toISOString().slice(0, 10)}.
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {session && <TimeCapsuleForm minRevealDate={minRevealDate} />}
    </ScrapbookShell>
  );
}
