import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { getApprovedProfileBySlug } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export default async function PersonProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [profile, session] = await Promise.all([
    process.env.DATABASE_URL ? getApprovedProfileBySlug(slug) : Promise.resolve(null),
    getSession(),
  ]);

  if (!profile) {
    notFound();
  }

  const hasSocials = Boolean(
    profile.socialsJson?.github || profile.socialsJson?.linkedin || profile.socialsJson?.instagram
  );

  return (
    <ScrapbookShell
      eyebrow={`2025 CSE PROFILE${profile.nickname ? ` · "${profile.nickname}"` : ""}`}
      title={profile.displayName}
      description={profile.roleTagline}
      backHref="/people"
      backLabel="All people"
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        session?.user.id === profile.userId ? (
          <Link href="/account#profile" className="text-link">
            Edit my profile
          </Link>
        ) : null
      }
    >
      <div className="scrapbook-card space-y-6 p-6 sm:p-8">
        {profile.avatarUrl && (
          <div className="h-24 w-24 overflow-hidden rounded-full border border-[rgba(76,59,43,0.2)] bg-[#eee1c9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        {profile.bio && (
          <p className="max-w-prose text-base leading-relaxed text-[#34312d] break-words">
            {profile.bio}
          </p>
        )}

        {hasSocials && (
          <div className="flex flex-wrap gap-3 pt-1">
            {profile.socialsJson?.github && (
              <a
                href={profile.socialsJson.github}
                target="_blank"
                rel="noreferrer"
                className="scrapbook-btn-secondary"
              >
                GitHub <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
            {profile.socialsJson?.linkedin && (
              <a
                href={profile.socialsJson.linkedin}
                target="_blank"
                rel="noreferrer"
                className="scrapbook-btn-secondary"
              >
                LinkedIn <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
            {profile.socialsJson?.instagram && (
              <a
                href={profile.socialsJson.instagram}
                target="_blank"
                rel="noreferrer"
                className="scrapbook-btn-secondary"
              >
                Instagram <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        <div className="border-t border-[rgba(76,59,43,0.14)] pt-4">
          <Link href="/people" className="text-link">
            <ArrowLeft size={15} aria-hidden="true" /> Back to directory
          </Link>
        </div>
      </div>
    </ScrapbookShell>
  );
}
