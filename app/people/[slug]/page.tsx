import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getApprovedProfileBySlug } from "@/lib/services/people";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export default async function PersonProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = process.env.DATABASE_URL ? await getApprovedProfileBySlug(slug) : null;

  if (!profile) {
    notFound();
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
        {profile.avatarUrl && (
          <div className="h-24 w-24 overflow-hidden rounded-full border border-[#D9B98C] bg-[#EFE4CC]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="h-full w-full object-cover"
            />
          </div>
        )}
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
