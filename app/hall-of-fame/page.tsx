import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listAwardCategoriesWithStandings } from "@/lib/services/awards-projects";
import { listApprovedProfiles } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { NominationForm, VoteButton } from "@/components/award-vote-card";

export default async function HallOfFamePage() {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const sessionPromise = getSession();
  const [session, categories, profiles] = await Promise.all([
    sessionPromise,
    hasDb
      ? sessionPromise.then((s) => listAwardCategoriesWithStandings(s?.user.id))
      : Promise.resolve([]),
    hasDb ? listApprovedProfiles() : Promise.resolve([]),
  ]);

  return (
    <ScrapbookShell
      eyebrow="HALL OF FAME"
      title="A little fame. A lot of fun."
      description="Friendly batch awards, nominations and voting. One vote per batchmate per category — you can switch while voting is open."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/hall-of-fame" className="button button-primary">
            Sign in to vote
          </Link>
        ) : null
      }
    >
      {categories.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>Award categories are being prepared.</strong>
          <small>Once Stewards open the batch superlatives, nominations and voting will appear right here.</small>
        </div>
      ) : (
        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {categories.map((cat) => (
            <section key={cat.id} className="scrapbook-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#34312d]">{cat.title}</h2>
                {!cat.votingOpen && (
                  <span className="rounded-[4px] bg-[#eee1c9] px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#5d5347]">
                    Voting closed
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-[#5d5347]">{cat.subtitle}</p>
              <div className="mt-5 divide-y divide-[rgba(76,59,43,0.14)] border-t border-[rgba(76,59,43,0.14)]">
                {cat.nominations.length === 0 ? (
                  <p className="pt-4 text-sm italic text-[#5d5347]">No approved nominations yet.</p>
                ) : (
                  cat.nominations.map((nom) => (
                    <div
                      key={nom.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/people/${nom.nomineeSlug}`}
                          className="inline-flex min-h-[32px] items-center font-semibold text-[#34312d] hover:text-[#87452f] break-words"
                        >
                          {nom.nomineeName}
                        </Link>
                        <p className="text-sm text-[#5d5347] break-words">{nom.reason}</p>
                      </div>
                      <VoteButton
                        categoryId={cat.id}
                        nominationId={nom.id}
                        isSelected={cat.myVoteNominationId === nom.id}
                        voteCount={Number(nom.voteCount)}
                        disabled={!session || !cat.votingOpen}
                      />
                    </div>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {session && <NominationForm categories={categories} profiles={profiles} />}
    </ScrapbookShell>
  );
}
