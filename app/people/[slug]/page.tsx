import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { getApprovedProfileBySlug } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export default async function PersonProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = process.env.DATABASE_URL ? await getApprovedProfileBySlug(slug) : null;

  if (!profile) {
    return (
      <ScrapbookShell
        eyebrow={`BATCH PROFILE · ${slug.toUpperCase().replaceAll("-", " ")}`}
        title={
          <>
            This story is waiting
            <br />
            to be told.
          </>
        }
        description="Student profiles are published only after the person has reviewed and approved their details."
        backHref="/people"
        backLabel="All people"
      >
        <div className="collection-paper">
          <UserRound size={24} />
          <strong>Profile not found or still awaiting Steward approval.</strong>
          <small>No identity is fabricated for unpublished routes.</small>
        </div>
      </ScrapbookShell>
    );
  }

  return (
    <ScrapbookShell
      eyebrow={`2025 CSE BATCH PROFILE${profile.nickname ? ` · "${profile.nickname}"` : ""}`}
      title={profile.displayName}
      description={profile.roleTagline}
      backHref="/people"
      backLabel="All people"
    >
      <div className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-8 shadow-sm space-y-5">
        {profile.bio && <p className="text-base leading-relaxed text-[#34312D]">{profile.bio}</p>}

        <div className="flex flex-wrap gap-3 pt-2">
          {profile.socialsJson?.github && (
            <a
              href={profile.socialsJson.github}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#D9B98C] px-4 py-1.5 text-sm text-[#34312D] hover:bg-[#EFE4CC]"
            >
              GitHub
            </a>
          )}
          {profile.socialsJson?.linkedin && (
            <a
              href={profile.socialsJson.linkedin}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#D9B98C] px-4 py-1.5 text-sm text-[#34312D] hover:bg-[#EFE4CC]"
            >
              LinkedIn
            </a>
          )}
          {profile.socialsJson?.instagram && (
            <a
              href={profile.socialsJson.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#D9B98C] px-4 py-1.5 text-sm text-[#34312D] hover:bg-[#EFE4CC]"
            >
              Instagram
            </a>
          )}
        </div>

        <div className="pt-4">
          <Link href="/people" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A65E3F]">
            <ArrowLeft size={15} /> Back to directory
          </Link>
        </div>
      </div>
    </ScrapbookShell>
  );
}
