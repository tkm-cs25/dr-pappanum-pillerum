import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getProfileByUserId } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { ProfileForm } from "@/components/profile-form";
import { ChangePasswordCard } from "@/components/change-password-card";
import { SignOutButton } from "@/components/sign-out-button";

export default async function AccountPage() {
  const session = await getSession();

  if (!session) {
    return (
      <ScrapbookShell
        eyebrow="ACCOUNT & PROFILE"
        title="Sign in to manage your account."
        description="Edit your Profile, update your profile photo, or change your Kahanni password."
      >
        <div className="collection-paper">
          <strong>Not signed in.</strong>
          <small>Sign in with your TKMCE email and password to update your Profile, photo, or password.</small>
          <div className="collection-actions">
            <Link href="/login?next=/account" className="button button-primary">
              Go to Sign In
            </Link>
          </div>
        </div>
      </ScrapbookShell>
    );
  }

  const myProfile = process.env.DATABASE_URL ? await getProfileByUserId(session.user.id) : null;

  return (
    <ScrapbookShell
      eyebrow={`ACCOUNT · ${session.user.role === "steward" ? "STEWARD" : "BATCHMATE"}`}
      title={session.user.name}
      description={session.user.email}
      user={{ name: session.user.name, role: session.user.role }}
      headerRight={
        <div className="flex flex-wrap items-center gap-3">
          {myProfile?.status === "approved" && (
            <Link href={`/people/${myProfile.slug}`} className="text-link">
              View public profile
            </Link>
          )}
          {session.user.role === "steward" && (
            <Link href="/admin" className="text-link">
              Steward Desk
            </Link>
          )}
          <SignOutButton />
        </div>
      }
    >
      <div className="space-y-8">
        <div id="profile">
          <ProfileForm existing={myProfile} defaultDisplayName={session.user.name} />
        </div>
        <ChangePasswordCard />
      </div>
    </ScrapbookShell>
  );
}
