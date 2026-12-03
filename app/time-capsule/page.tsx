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
      eyebrow="TIME CAPSULE"
      title="Write it now. Open it later."
      description="Letters to future selves and messages from the batch, kept sealed until their scheduled reveal date."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/time-capsule" className="button button-primary">
            Sign in to seal a letter
          </Link>
        ) : null
      }
    >
      <div className="mb-8 rounded-[6px] border border-[rgba(76,59,43,0.16)] bg-[#eee1c9]/75 px-5 py-3.5 text-sm text-[#34312d]">
        <strong>{sealedCount}</strong> approved Time Capsule {sealedCount === 1 ? "Letter" : "Letters"} currently
        sealed for future reveal dates.
      </div>

      {unlocked.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No letters have reached their reveal date yet.</strong>
          <small>
            {session
              ? "Seal a letter below — it will unlock automatically on the date you choose."
              : "Sign in as a batchmate to seal a letter for a future reveal date."}
          </small>
        </div>
      ) : (
        <div className="mb-12 space-y-5">
          {unlocked.map((letter) => (
            <article key={letter.id} className="scrapbook-card p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#354b34]">
                TO: {letter.recipientLabel}
              </span>
              <h3 className="mt-1 font-serif text-xl font-semibold text-[#34312d] break-words">
                {letter.title}
              </h3>
              <p className="mt-3 max-w-prose whitespace-pre-line text-base leading-relaxed text-[#34312d] break-words">
                {letter.body}
              </p>
            </article>
          ))}
        </div>
      )}

      {session && myLetters.length > 0 && (
        <section className="mb-12 space-y-4">
          <h2 className="font-serif text-2xl font-medium text-[#34312d]">
            Your Time Capsule Letters ({myLetters.length})
          </h2>
          <div className="space-y-4">
            {myLetters.map((letter) => (
              <article key={letter.id} className="scrapbook-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#5d5347]">
                  <span>
                    TO: {letter.recipientLabel} · {letter.isPublicOnReveal ? "Public on reveal" : "Private"}
                  </span>
                  <span>
                    {letter.status} · Reveals {letter.revealAt.toISOString().slice(0, 10)}
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-lg font-semibold text-[#34312d] break-words">
                  {letter.title}
                </h3>
                {letter.isUnlocked && letter.body ? (
                  <p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#34312d] break-words">
                    {letter.body}
                  </p>
                ) : (
                  <p className="mt-2 text-sm italic text-[#5d5347]">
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
