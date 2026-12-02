import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getProfileByUserId, listApprovedProfiles } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { ProfileForm } from "@/components/profile-form";
import { ChangePasswordCard } from "@/components/change-password-card";

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function PeoplePage() {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const sessionPromise = getSession();
  const [session, profiles, myProfile] = await Promise.all([
    sessionPromise,
    hasDb ? listApprovedProfiles() : Promise.resolve([]),
    hasDb ? sessionPromise.then((s) => (s ? getProfileByUserId(s.user.id) : null)) : Promise.resolve(null),
  ]);

  return (
    <ScrapbookShell
      eyebrow="THE PEOPLE BEHIND THE MADNESS"
      title="Every face has a story."
      description="A directory of the people who turned a classroom into a community. Profiles appear after batchmate consent and Steward approval."
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to add yours
          </Link>
        ) : (
          <Link href="/account" className="text-sm font-medium text-[#A65E3F] underline">
            Account &amp; Password
          </Link>
        )
      }
    >
      {profiles.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No approved profiles published yet.</strong>
          <small>Sign in as an allowlisted batchmate below to be the first face in the scrapbook.</small>
        </div>
      ) : (
        <div className="mb-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {profiles.map((p) => (
            <Link
              key={p.id}
              href={`/people/${p.slug}`}
              className="group rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-5 transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#EFE4CC] font-serif text-lg font-semibold text-[#34312D]">
                {p.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.avatarUrl} alt={p.displayName} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  getInitials(p.displayName)
                )}
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#34312D] group-hover:text-[#A65E3F]">
                {p.displayName}
              </h3>
              <p className="mt-1 text-sm text-[#6E655A]">{p.roleTagline}</p>
            </Link>
          ))}
        </div>
      )}

      {session && (
        <div className="space-y-8">
          <ProfileForm existing={myProfile} />
          <ChangePasswordCard />
        </div>
      )}
    </ScrapbookShell>
  );
}
