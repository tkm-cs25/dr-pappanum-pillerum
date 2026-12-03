import Link from "next/link";
import { ExternalLink } from "lucide-react";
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
      eyebrow="PROJECTS"
      title="Ideas that made it out of the notebook."
      description="A shelf for batch-built projects, prototypes, hackathon builds and the links that prove we made them."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/projects" className="button button-primary">
            Sign in to submit
          </Link>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No approved projects on the shelf yet.</strong>
          <small>
            {session
              ? "Submit what your team built below — Stewards approve it before it goes live."
              : "Sign in as a batchmate to showcase what your team built."}
          </small>
        </div>
      ) : (
        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((proj) => (
            <article key={proj.id} className="scrapbook-card flex min-w-0 flex-col p-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#354b34]">
                {proj.category}
              </span>
              <h3 className="mt-2 font-serif text-xl font-semibold text-[#34312d] break-words">
                {proj.title}
              </h3>
              <p className="mt-1 text-sm font-semibold text-[#87452f] break-words">{proj.tagline}</p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-[#5d5347] break-words">
                {proj.description}
              </p>
              {(proj.repoUrl || proj.liveUrl) && (
                <div className="mt-5 flex flex-wrap gap-3 border-t border-[rgba(76,59,43,0.14)] pt-4">
                  {proj.repoUrl && (
                    <a
                      href={proj.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#34312d] underline decoration-[#87452f]/50 underline-offset-4 hover:text-[#87452f]"
                    >
                      Source Code <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a
                      href={proj.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#87452f] underline decoration-[#87452f]/50 underline-offset-4 hover:text-[#5c2a19]"
                    >
                      Live Demo <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {(page > 1 || hasNext) && (
        <div className="mb-10 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={`/projects?page=${page - 1}`} className="scrapbook-btn-secondary">
              ← Previous page
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5d5347]">
            Page {page}
          </span>
          {hasNext ? (
            <Link href={`/projects?page=${page + 1}`} className="scrapbook-btn-secondary">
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
