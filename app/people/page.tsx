import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getProfileByUserId, listApprovedProfiles } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { StudentCard } from "@/components/student-card";
import { ProfileForm } from "@/components/profile-form";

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
      eyebrow="PEOPLE · 2025 CSE"
      title="Every face has a story."
      description="A directory of the batchmates who turned a classroom into a community. Profiles appear after batchmate consent and Steward approval."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/people" className="button button-primary">
            Sign in to add yours
          </Link>
        ) : (
          <Link href="/account" className="text-link">
            My Account
          </Link>
        )
      }
    >
      {profiles.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No approved profiles published yet.</strong>
          <small>
            {session
              ? "Submit your Profile below (or in My Account) to be the first face in the scrapbook."
              : "Sign in as an allowlisted batchmate to be the first face in the scrapbook."}
          </small>
        </div>
      ) : (
        <div className="student-grid mb-12">
          {profiles.map((p) => (
            <Link key={p.id} href={`/people/${p.slug}`} className="student-card-link">
              <StudentCard
                name={p.displayName}
                role={p.roleTagline}
                initials={getInitials(p.displayName)}
                color={p.accentColor}
                avatarUrl={p.avatarUrl}
              />
            </Link>
          ))}
        </div>
      )}

      {session && <ProfileForm existing={myProfile} defaultDisplayName={session.user.name} />}
    </ScrapbookShell>
  );
}
