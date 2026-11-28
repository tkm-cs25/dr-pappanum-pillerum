import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listAlbumsWithPhotoCounts, listApprovedPhotos } from "@/lib/services/memories";
import { ScrapbookShell } from "@/components/scrapbook-shell";
import { MemoryGallery } from "@/components/memory-gallery";
import { MemoryUploadForms } from "@/components/memory-upload-form";

export default async function MemoriesPage() {
  const [albumsList, approvedPhotos, session] = await Promise.all([
    process.env.DATABASE_URL ? listAlbumsWithPhotoCounts() : Promise.resolve([]),
    process.env.DATABASE_URL ? listApprovedPhotos(36) : Promise.resolve([]),
    getSession(),
  ]);

  return (
    <ScrapbookShell
      eyebrow="MEMORY LANE"
      title="The moments we keep."
      description="Albums for campus days, celebrations, trips, tiny victories and all the in-between moments."
      headerRight={
        !session ? (
          <Link href="/login" className="text-sm font-medium text-[#A65E3F] underline">
            Sign in to upload
          </Link>
        ) : null
      }
    >
      {approvedPhotos.length === 0 ? (
        <div className="collection-paper mb-10">
          <strong>No approved photographs uploaded yet.</strong>
          <small>Create an album and upload batch photos below — Stewards approve them before they go live.</small>
        </div>
      ) : (
        <div className="mb-12">
          <MemoryGallery memories={approvedPhotos} />
        </div>
      )}

      {session && <MemoryUploadForms albums={albumsList} />}
    </ScrapbookShell>
  );
}
