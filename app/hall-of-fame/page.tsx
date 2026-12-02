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
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to vote
          </Link>
        ) : null
      }
    >
      <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {categories.map((cat) => (
          <section key={cat.id} className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6">
            <h2 className="font-serif text-xl text-[#34312D]">{cat.title}</h2>
            <p className="mt-1 text-sm text-[#6E655A]">{cat.subtitle}</p>
            <div className="mt-5 space-y-3">
              {cat.nominations.length === 0 ? (
                <p className="text-xs italic text-[#6E655A]">No approved nominations yet.</p>
              ) : (
                cat.nominations.map((nom) => (
                  <div
                    key={nom.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#D9B98C]/60 bg-white px-4 py-3"
                  >
                    <div>
                      <Link href={`/people/${nom.nomineeSlug}`} className="font-medium text-[#34312D] hover:text-[#A65E3F]">
                        {nom.nomineeName}
                      </Link>
                      <p className="text-xs text-[#6E655A]">{nom.reason}</p>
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

      {session && <NominationForm categories={categories} profiles={profiles} />}
    </ScrapbookShell>
  );
}
