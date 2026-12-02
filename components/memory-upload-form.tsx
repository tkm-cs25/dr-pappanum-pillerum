"use client";

import { useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { createAlbumAction, submitMilestoneAction, submitPhotoAction } from "@/lib/actions/memories";

interface AlbumOption {
  id: string;
  title: string;
  eventDate: string;
}

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export function MemoryUploadForms({
  albums,
  isSteward = false,
}: {
  albums: AlbumOption[];
  isSteward?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const albumInFlightRef = useRef(false);
  const photoInFlightRef = useRef(false);
  const [albumMsg, setAlbumMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [photoMsg, setPhotoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  function handleCreateAlbum(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (albumInFlightRef.current) return;
    albumInFlightRef.current = true;
    const form = e.currentTarget;
    const fd = new FormData(form);
    setAlbumMsg(null);
    startTransition(async () => {
      try {
        const res = await createAlbumAction(fd);
        if (res.ok) {
          form.reset();
          setAlbumMsg({ ok: true, text: res.message ?? "Created!" });
        } else {
          setAlbumMsg({ ok: false, text: res.error });
        }
      } finally {
        albumInFlightRef.current = false;
      }
    });
  }

  async function handlePhotoUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (photoInFlightRef.current) return;
    setPhotoMsg(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file") as File | null;
    const albumId = String(fd.get("albumId") ?? "");
    const caption = String(fd.get("caption") ?? "").trim();
    const shape = String(fd.get("shape") ?? "square") as "tall" | "wide" | "square";

    if (!albumId) {
      setPhotoMsg({ ok: false, text: "Select an album first." });
      return;
    }
    if (caption.length < 2) {
      setPhotoMsg({ ok: false, text: "Add a short caption (at least 2 characters)." });
      return;
    }
    if (!file || file.size === 0) {
      setPhotoMsg({ ok: false, text: "Choose an image file first." });
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setPhotoMsg({ ok: false, text: "Only JPEG, PNG, and WebP images are allowed." });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setPhotoMsg({ ok: false, text: "Image must be 8 MB or smaller." });
      return;
    }

    photoInFlightRef.current = true;
    setUploading(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const blob = await upload(`memories/${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/uploads/blob",
      });
      const res = await submitPhotoAction({
        albumId,
        blobUrl: blob.url,
        blobPathname: blob.pathname,
        caption,
        shape,
      });
      setPhotoMsg(res.ok ? { ok: true, text: res.message ?? "Uploaded!" } : { ok: false, text: res.error });
      if (res.ok) form.reset();
    } catch (err) {
      setPhotoMsg({ ok: false, text: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setUploading(false);
      photoInFlightRef.current = false;
    }
  }

  return (
    <div className={isSteward ? "grid grid-cols-1 gap-6 lg:grid-cols-2" : "max-w-xl"}>
      {isSteward && (
        <form
          onSubmit={handleCreateAlbum}
          className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4"
        >
          <h2 className="font-serif text-xl text-[#34312D]">Create an album (Steward)</h2>
          <input
            name="title"
            required
            placeholder="Album title (e.g. First Semester Rain)"
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              name="category"
              required
              placeholder="Category (Campus life, Trips)"
              className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
            <input
              name="eventDate"
              required
              placeholder="Date label (e.g. OCT 2025)"
              className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>
          <textarea
            name="description"
            rows={2}
            placeholder="Optional description"
            className="w-full rounded-lg border border-[#D9B98C] bg-white p-3 text-sm text-[#34312D]"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-full bg-[#34312D] px-5 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
          >
            {isPending ? "Creating..." : "Create album"}
          </button>
          {albumMsg && (
            <p className={`rounded-lg px-3 py-2 text-sm ${albumMsg.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
              {albumMsg.text}
            </p>
          )}
        </form>
      )}

      <form
        onSubmit={handlePhotoUpload}
        className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4"
      >
        <h2 className="font-serif text-xl text-[#34312D]">Upload a photo</h2>
        {albums.length === 0 && (
          <p className="text-xs text-[#6E655A]">
            No albums exist yet. A Steward needs to create the first album before photos can be uploaded.
          </p>
        )}
        <select
          name="albumId"
          required
          className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        >
          <option value="">Select an album...</option>
          {albums.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title} ({a.eventDate})
            </option>
          ))}
        </select>
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            name="caption"
            required
            placeholder="Photo caption"
            className="sm:col-span-2 rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
          <select
            name="shape"
            defaultValue="square"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          >
            <option value="square">Square</option>
            <option value="tall">Tall</option>
            <option value="wide">Wide</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={uploading || albums.length === 0}
          className="rounded-full bg-[#34312D] px-5 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
        >
          {uploading ? "Uploading to Vercel Blob..." : "Upload photo"}
        </button>
        {photoMsg && (
          <p className={`rounded-lg px-3 py-2 text-sm ${photoMsg.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
            {photoMsg.text}
          </p>
        )}
      </form>
    </div>
  );
}

export function MilestoneForm() {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const form = e.currentTarget;
    const fd = new FormData(form);
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await submitMilestoneAction(fd);
        if (res.ok) {
          form.reset();
          setFeedback({ ok: true, text: res.message ?? "Submitted!" });
        } else {
          setFeedback({ ok: false, text: res.error });
        }
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4"
    >
      <h2 className="font-serif text-xl text-[#34312D]">Add a batch milestone</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <input
          name="title"
          required
          placeholder="Milestone title"
          className="md:col-span-2 rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="eventDate"
          type="date"
          required
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <input
          name="displayDateLabel"
          required
          placeholder="Display label (e.g. AUGUST 2025)"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="category"
          defaultValue="Campus"
          placeholder="Category (Campus, Trips, Hackathon)"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>
      <textarea
        name="summary"
        required
        rows={3}
        placeholder="What happened that day?"
        className="w-full rounded-lg border border-[#D9B98C] bg-white p-3 text-sm text-[#34312D]"
      />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[#34312D] px-6 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
      >
        {isPending ? "Submitting..." : "Submit milestone"}
      </button>
      {feedback && (
        <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
          {feedback.text}
        </p>
      )}
    </form>
  );
}
