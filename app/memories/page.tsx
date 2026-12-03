import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listAlbumsWithPhotoCounts, listApprovedPhotos } from "@/lib/services/memories";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { MemoryGallery } from "@/components/memory-gallery";
import { MemoryUploadForms } from "@/components/memory-upload-form";

const PAGE_SIZE = 24;

export default async function MemoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: rawPage } = await searchParams;
  const page = Math.min(1000, Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1));
  const offset = (page - 1) * PAGE_SIZE;

  const [albumsList, fetchedPhotos, session] = await Promise.all([
    process.env.DATABASE_URL ? listAlbumsWithPhotoCounts() : Promise.resolve([]),
    process.env.DATABASE_URL ? listApprovedPhotos(PAGE_SIZE + 1, offset) : Promise.resolve([]),
    getSession(),
  ]);

  const hasNext = fetchedPhotos.length > PAGE_SIZE;
  const approvedPhotos = fetchedPhotos.slice(0, PAGE_SIZE);

  return (
    <ScrapbookShell
      eyebrow="MEMORY LANE"
      title="The moments we keep."
      description="Albums for campus days, celebrations, trips, tiny victories and all the in-between moments."
      user={session ? { name: session.user.name, role: session.user.role } : null}
      headerRight={
        !session ? (
          <Link href="/login?next=/memories" className="button button-primary">
            Sign in to upload
          </Link>
        ) : null
      }
    >
      {approvedPhotos.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No approved photographs uploaded yet.</strong>
          <small>
            {session
              ? "Upload batch photos below — Stewards approve them before they go live."
              : "Sign in as a batchmate to upload photos — Stewards approve them before they go live."}
          </small>
        </div>
      ) : (
        <div className="mb-12 space-y-6">
          <MemoryGallery memories={approvedPhotos} showFooterLink={false} />
          {(page > 1 || hasNext) && (
            <div className="flex items-center justify-between pt-2 text-sm">
              {page > 1 ? (
                <Link href={`/memories?page=${page - 1}`} className="scrapbook-btn-secondary">
                  ← Previous page
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5d5347]">
                Page {page}
              </span>
              {hasNext ? (
                <Link href={`/memories?page=${page + 1}`} className="scrapbook-btn-secondary">
                  Next page →
                </Link>
              ) : (
                <span />
              )}
            </div>
          )}
        </div>
      )}

      {session && <MemoryUploadForms albums={albumsList} isSteward={session.user.role === "steward"} />}
    </ScrapbookShell>
  );
}
