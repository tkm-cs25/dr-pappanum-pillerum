"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";

type Memory = { id?: string; title: string; date: string; category: string; image: string; shape: string };

export function MemoryGallery({
  memories,
  showFooterLink = true,
}: {
  memories: Memory[];
  showFooterLink?: boolean;
}) {
  const [active, setActive] = useState<Memory | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActive(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      lastTriggerRef.current?.focus();
    };
  }, [active]);

  return (
    <>
      <div className="memory-grid">
        {memories.map((memory, idx) => (
          <button
            type="button"
            className={`memory-card memory-${memory.shape}`}
            key={memory.id ?? `${memory.title}-${idx}`}
            onClick={(event) => {
              lastTriggerRef.current = event.currentTarget;
              setActive(memory);
            }}
            aria-label={`Open photo: ${memory.title}`}
          >
            <div className="memory-photo">
              <Image src={memory.image} alt={memory.title} fill sizes="(max-width: 720px) 92vw, 33vw" />
            </div>
            <div className="memory-caption">
              <span>
                {memory.date} · {memory.category}
              </span>
              <strong>{memory.title}</strong>
              <ArrowUpRight size={17} aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>

      {showFooterLink && (
        <div className="gallery-footnote">
          <span>THE ALBUM IS WAITING FOR YOUR PHOTOS.</span>
          <Link href="/memories">
            See all albums <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}

      {active && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setActive(null)}
        >
          <button
            ref={closeButtonRef}
            type="button"
            className="lightbox-close"
            aria-label="Close photo"
            onClick={() => setActive(null)}
          >
            <X aria-hidden="true" />
          </button>
          <div className="lightbox-content" onClick={(event) => event.stopPropagation()}>
            <div className="lightbox-image">
              <Image src={active.image} alt={active.title} fill sizes="90vw" />
            </div>
            <p>
              {active.title} <span>· {active.date}</span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
