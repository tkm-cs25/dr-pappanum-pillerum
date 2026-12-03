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
        <form onSubmit={handleCreateAlbum} className="scrapbook-card space-y-5 p-6">
          <h2 className="font-serif text-xl font-semibold text-[#34312d]">Create an album (Steward)</h2>
          <div>
            <label htmlFor="album-title" className="scrapbook-label">
              Album Title
            </label>
            <input
              id="album-title"
              name="title"
              required
              placeholder="e.g. First Semester Rain"
              className="scrapbook-input"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="album-category" className="scrapbook-label">
                Category
              </label>
              <input
                id="album-category"
                name="category"
                required
                placeholder="Campus life, Trips"
                className="scrapbook-input"
              />
            </div>
            <div>
              <label htmlFor="album-date" className="scrapbook-label">
                Date Label
              </label>
              <input
                id="album-date"
                name="eventDate"
                required
                placeholder="e.g. OCT 2025"
                className="scrapbook-input"
              />
            </div>
          </div>
          <div>
            <label htmlFor="album-description" className="scrapbook-label">
              Description (optional)
            </label>
            <textarea
              id="album-description"
              name="description"
              rows={2}
              placeholder="A short note about this album"
              className="scrapbook-input"
            />
          </div>
          <button type="submit" disabled={isPending} className="scrapbook-btn-dark">
            {isPending ? "Creating..." : "Create album"}
          </button>
          {albumMsg && (
            <p
              role="status"
              className={`rounded-[4px] px-3.5 py-2.5 text-sm font-medium ${
                albumMsg.ok ? "bg-[#526b50]/15 text-[#354b34]" : "bg-[#a65e3f]/12 text-[#75351f]"
              }`}
            >
              {albumMsg.text}
            </p>
          )}
        </form>
      )}

      <form onSubmit={handlePhotoUpload} className="scrapbook-card space-y-5 p-6">
        <h2 className="font-serif text-xl font-semibold text-[#34312d]">Upload a photo</h2>
        {albums.length === 0 && (
          <p className="text-sm text-[#5d5347]">
            No albums exist yet. A Steward needs to create the first album before photos can be uploaded.
          </p>
        )}
        <div>
          <label htmlFor="photo-album" className="scrapbook-label">
            Album
          </label>
          <select id="photo-album" name="albumId" required className="scrapbook-input">
            <option value="">Select an album...</option>
            {albums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} ({a.eventDate})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="photo-file" className="scrapbook-label">
            Photo File (JPEG, PNG, WebP · max 8 MB)
          </label>
          <input
            id="photo-file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="scrapbook-input file:mr-3 file:rounded-[4px] file:border-0 file:bg-[#34312d] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#fff8ed]"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="photo-caption" className="scrapbook-label">
              Caption
            </label>
            <input
              id="photo-caption"
              name="caption"
              required
              placeholder="Photo caption"
              className="scrapbook-input"
            />
          </div>
          <div>
            <label htmlFor="photo-shape" className="scrapbook-label">
              Frame Shape
            </label>
            <select id="photo-shape" name="shape" defaultValue="square" className="scrapbook-input">
              <option value="square">Square</option>
              <option value="tall">Tall</option>
              <option value="wide">Wide</option>
            </select>
          </div>
        </div>
        <button type="submit" disabled={uploading || albums.length === 0} className="scrapbook-btn-dark">
          {uploading ? "Uploading photo..." : "Upload photo"}
        </button>
        {photoMsg && (
          <p
            role="status"
            className={`rounded-[4px] px-3.5 py-2.5 text-sm font-medium ${
              photoMsg.ok ? "bg-[#526b50]/15 text-[#354b34]" : "bg-[#a65e3f]/12 text-[#75351f]"
            }`}
          >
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
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <h2 className="font-serif text-xl font-semibold text-[#34312d]">Add a batch milestone</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <label htmlFor="milestone-title" className="scrapbook-label">
            Milestone Title
          </label>
          <input
            id="milestone-title"
            name="title"
            required
            placeholder="Milestone title"
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="milestone-date" className="scrapbook-label">
            Event Date
          </label>
          <input id="milestone-date" name="eventDate" type="date" required className="scrapbook-input" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="milestone-label" className="scrapbook-label">
            Display Date Label
          </label>
          <input
            id="milestone-label"
            name="displayDateLabel"
            required
            placeholder="e.g. AUGUST 2025"
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="milestone-category" className="scrapbook-label">
            Category
          </label>
          <input
            id="milestone-category"
            name="category"
            defaultValue="Campus"
            placeholder="Campus, Trips, Hackathon"
            className="scrapbook-input"
          />
        </div>
      </div>
      <div>
        <label htmlFor="milestone-summary" className="scrapbook-label">
          Story
        </label>
        <textarea
          id="milestone-summary"
          name="summary"
          required
          rows={3}
          placeholder="What happened that day?"
          className="scrapbook-input"
        />
      </div>
      <button type="submit" disabled={isPending} className="scrapbook-btn-dark">
        {isPending ? "Submitting..." : "Submit milestone"}
      </button>
      {feedback && (
        <p
          role="status"
          className={`rounded-[4px] px-3.5 py-2.5 text-sm font-medium ${
            feedback.ok ? "bg-[#526b50]/15 text-[#354b34]" : "bg-[#a65e3f]/12 text-[#75351f]"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </form>
  );
}
