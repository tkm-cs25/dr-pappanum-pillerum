import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listApprovedProjects } from "@/lib/services/awards-projects";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { ProjectSubmissionForm } from "@/components/award-vote-card";

const PAGE_SIZE = 24;

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: rawPage } = await searchParams;
  const page = Math.min(1000, Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1));
  const offset = (page - 1) * PAGE_SIZE;

  const [fetched, session] = await Promise.all([
    process.env.DATABASE_URL ? listApprovedProjects(PAGE_SIZE + 1, offset) : Promise.resolve([]),
    getSession(),
  ]);

  const hasNext = fetched.length > PAGE_SIZE;
  const items = fetched.slice(0, PAGE_SIZE);

  return (
    <ScrapbookShell
      eyebrow="BUILT BY THE PEOPLE IN THE ROOM"
      title="Ideas that made it out of the notebook."
      description="A shelf for student projects, prototypes, hackathon builds and the links that prove we made them."
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to submit
          </Link>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No approved projects on the shelf yet.</strong>
          <small>Sign in as a batchmate to showcase what your team built.</small>
        </div>
      ) : (
        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((proj) => (
            <article key={proj.id} className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#526B50]">
                {proj.category}
              </span>
              <h3 className="mt-2 font-serif text-xl text-[#34312D]">{proj.title}</h3>
              <p className="mt-1 text-sm font-medium text-[#A65E3F]">{proj.tagline}</p>
              <p className="mt-3 text-sm text-[#6E655A]">{proj.description}</p>
              <div className="mt-4 flex gap-3 text-xs font-semibold">
                {proj.repoUrl && (
                  <a href={proj.repoUrl} target="_blank" rel="noreferrer" className="underline text-[#34312D]">
                    Source Code
                  </a>
                )}
                {proj.liveUrl && (
                  <a href={proj.liveUrl} target="_blank" rel="noreferrer" className="underline text-[#A65E3F]">
                    Live Demo
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {(page > 1 || hasNext) && (
        <div className="mb-10 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link
              href={`/projects?page=${page - 1}`}
              className="rounded-full border border-[#D9B98C] px-4 py-1.5 font-medium text-[#34312D] hover:bg-[#EFE4CC]"
            >
              ← Previous page
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-[#6E655A]">Page {page}</span>
          {hasNext ? (
            <Link
              href={`/projects?page=${page + 1}`}
              className="rounded-full border border-[#D9B98C] px-4 py-1.5 font-medium text-[#34312D] hover:bg-[#EFE4CC]"
            >
              Next page →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}

      {session && <ProjectSubmissionForm />}
    </ScrapbookShell>
  );
}
