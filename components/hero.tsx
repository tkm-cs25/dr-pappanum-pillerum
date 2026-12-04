"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import {
  ArrowDown,
  ArrowUpRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  Sparkles,
  X,
} from "lucide-react";
import { KahanniLogo } from "@/components/kahanni-logo";

const photos = [
  {
    id: "nights",
    src: "/images/hero-nights.jpg",
    alt: "2025 B.Tech CSE batch gathered under warm fairy lights at night",
    caption: "our kind of nights",
  },
  {
    id: "onam",
    src: "/images/hero-onam.jpg",
    alt: "2025 B.Tech CSE batch celebrating Onam in traditional attire on campus",
    caption: "same chaos, gold & mundu",
  },
  {
    id: "campus",
    src: "/images/hero-campus.jpg",
    alt: "2025 B.Tech CSE batch sitting together on the lawn outside the college verandah",
    caption: "the place it all began",
  },
] as const;

const scribbleItems = ["classes", "projects", "trips", "inside jokes", "everything in between"];

const AUTO_ROTATE_MS = 5000;
const WHEEL_COOLDOWN_MS = 420;

const STACK_SLOTS = [
  { x: 0, y: 0, rotate: -2, scale: 1, zIndex: 30, opacity: 1 },
  { x: 22, y: -12, rotate: 4.5, scale: 0.94, zIndex: 20, opacity: 0.96 },
  { x: -18, y: 12, rotate: -5.5, scale: 0.89, zIndex: 10, opacity: 0.9 },
] as const;

export function Hero() {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const deckRef = useRef<HTMLDivElement | null>(null);
  const wheelLockUntilRef = useRef(0);
  const didDragRef = useRef(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const step = useCallback((delta: number) => {
    setActiveIndex((prev) => (prev + delta + photos.length) % photos.length);
  }, []);

  // Gentle auto-rotate when idle (pauses on hover, focus, drag, or open lightbox)
  useEffect(() => {
    if (reduceMotion || isPaused || lightboxIndex !== null) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % photos.length);
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion, isPaused, lightboxIndex]);

  // Horizontal trackpad / wheel scroll over the deck rotates one photo per gesture
  useEffect(() => {
    const el = deckRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      const isHorizontal = absX > absY && absX > 12;
      const isShiftScroll = event.shiftKey && absY > 12;

      if (!isHorizontal && !isShiftScroll) return;

      event.preventDefault();
      const now = Date.now();
      if (now < wheelLockUntilRef.current) return;
      wheelLockUntilRef.current = now + WHEEL_COOLDOWN_MS;

      const delta = isHorizontal ? event.deltaX : event.deltaY;
      step(delta > 0 ? 1 : -1);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [step]);

  // Lightbox body scroll lock and keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + photos.length) % photos.length));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex]);

  const handleDragStart = () => {
    didDragRef.current = false;
    setIsPaused(true);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 8) {
      didDragRef.current = true;
    }
    if (info.offset.x < -50 || info.velocity.x < -280) {
      step(1);
    } else if (info.offset.x > 50 || info.velocity.x > 280) {
      step(-1);
    }
    window.setTimeout(() => {
      didDragRef.current = false;
      setIsPaused(false);
    }, 120);
  };

  const handleDeckKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
  };

  const activeLightboxPhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <section className="hero-section" id="top">
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="kicker-line" aria-hidden="true" />
            <span>TKM COLLEGE OF ENGINEERING</span>
            <span className="kicker-year">· EST. 2025</span>
            <span className="kicker-line kicker-line-end" aria-hidden="true" />
          </div>

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            We came for a degree.
            <br />
            <em>We found a family.</em>
          </motion.h1>

          <p className="hero-malayalam">
            <KahanniLogo size={30} />
            <span>Kahanni</span>
            <Heart size={17} fill="currentColor" aria-hidden="true" />
          </p>

          <p className="hero-description">
            A collection of unforgettable people, questionable decisions, legendary memories and stories worth
            remembering.
          </p>

          <div className="hero-actions">
            <Link href="#memories" className="button button-primary">
              Explore our memories <ArrowUpRight size={16} />
            </Link>
            <Link href="#people" className="button button-ghost">
              Meet the batch
            </Link>
          </div>

          <div className="hero-scribble" aria-label="What this scrapbook holds">
            {scribbleItems.map((item) => (
              <span className="scribble-item" key={item}>
                <span className="scribble-box" aria-hidden="true">
                  <Check size={11} strokeWidth={2.75} />
                </span>
                {item}
              </span>
            ))}
          </div>
        </div>

        <div
          ref={deckRef}
          className="hero-deck-wrap"
          role="region"
          aria-roledescription="carousel"
          aria-label="Batch memory polaroid stack"
          tabIndex={0}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
          onKeyDown={handleDeckKeyDown}
        >
          <div className="hero-deck-stage">
            <div className="collage-tape deck-tape" aria-hidden="true" />

            {photos.map((photo, index) => {
              const offset = (index - activeIndex + photos.length) % photos.length;
              const slot = STACK_SLOTS[offset] ?? STACK_SLOTS[2];
              const isFront = offset === 0;

              return (
                <motion.figure
                  key={photo.id}
                  className={`polaroid deck-polaroid${isFront ? " deck-polaroid-front" : ""}`}
                  style={{ zIndex: slot.zIndex }}
                  initial={false}
                  animate={{
                    x: slot.x,
                    y: slot.y,
                    rotate: slot.rotate,
                    scale: slot.scale,
                    opacity: slot.opacity,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0.15 }
                      : { type: "spring", stiffness: 260, damping: 24, mass: 0.8 }
                  }
                  drag={isFront ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.68}
                  whileDrag={isFront ? { scale: 1.02, cursor: "grabbing" } : undefined}
                  onDragStart={isFront ? handleDragStart : undefined}
                  onDragEnd={isFront ? handleDragEnd : undefined}
                  onClick={() => {
                    if (didDragRef.current) return;
                    if (isFront) {
                      step(1);
                    } else {
                      setActiveIndex(index);
                    }
                  }}
                  aria-hidden={!isFront}
                >
                  <div className="polaroid-photo deck-polaroid-photo">
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 700px) 90vw, (max-width: 1024px) 520px, 500px"
                      priority={index === 0}
                      draggable={false}
                    />
                    {isFront && (
                      <button
                        type="button"
                        className="deck-expand-btn"
                        aria-label={`View full photo: ${photo.caption}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          setLightboxIndex(index);
                        }}
                      >
                        <Maximize2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <figcaption className="deck-polaroid-caption">
                    <span>{photo.caption}</span>
                    <span className="deck-polaroid-count" aria-hidden="true">
                      0{index + 1} / 0{photos.length}
                    </span>
                  </figcaption>
                </motion.figure>
              );
            })}

            <div className="collage-sticker deck-sticker" aria-hidden="true">
              <Sparkles size={16} aria-hidden="true" />
              <span>
                good times
                <br />
                live here
              </span>
            </div>
            <span className="collage-heart deck-heart" aria-hidden="true">
              ♡
            </span>
          </div>

          <div className="deck-controls">
            <button
              type="button"
              className="deck-nav-btn"
              onClick={() => step(-1)}
              aria-label="Previous batch photo"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>

            <div className="deck-dots" role="tablist" aria-label="Choose a batch photo">
              {photos.map((photo, index) => (
                <button
                  key={photo.id}
                  type="button"
                  role="tab"
                  aria-selected={index === activeIndex}
                  aria-label={`Show photo ${index + 1}: ${photo.caption}`}
                  className={`deck-dot${index === activeIndex ? " deck-dot-active" : ""}`}
                  onClick={() => setActiveIndex(index)}
                />
              ))}
            </div>

            <button
              type="button"
              className="deck-nav-btn"
              onClick={() => step(1)}
              aria-label="Next batch photo"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>

            <span className="deck-hint">swipe or scroll ↔</span>
          </div>
        </div>
      </div>

      <div className="hero-meta-bar">
        <span className="hero-meta-spacer" aria-hidden="true" />
        <a className="scroll-cue" href="#people">
          <span>SCROLL TO REMEMBER</span>
          <span className="scroll-cue-arrow" aria-hidden="true">
            <ArrowDown size={14} />
          </span>
        </a>
        <div className="hero-bottom-note">
          <Camera size={14} className="hero-bottom-note-icon" aria-hidden="true" />
          <span>REAL PEOPLE. REAL MEMORIES. ALWAYS A WORK IN PROGRESS.</span>
        </div>
      </div>

      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxPhoto.caption}
          onClick={() => setLightboxIndex(null)}
        >
          <button
            ref={closeButtonRef}
            type="button"
            className="lightbox-close"
            aria-label="Close photo"
            onClick={() => setLightboxIndex(null)}
          >
            <X aria-hidden="true" />
          </button>

          <button
            type="button"
            className="hero-lightbox-nav hero-lightbox-prev"
            aria-label="Previous photo"
            onClick={(event) => {
              event.stopPropagation();
              setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length);
            }}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>

          <div className="lightbox-content hero-lightbox-content" onClick={(event) => event.stopPropagation()}>
            <div className="lightbox-image hero-lightbox-image">
              <Image src={activeLightboxPhoto.src} alt={activeLightboxPhoto.alt} fill sizes="94vw" />
            </div>
            <p className="hero-lightbox-caption">
              {activeLightboxPhoto.caption}{" "}
              <span>
                · 0{lightboxIndex + 1} / 0{photos.length}
              </span>
            </p>
          </div>

          <button
            type="button"
            className="hero-lightbox-nav hero-lightbox-next"
            aria-label="Next photo"
            onClick={(event) => {
              event.stopPropagation();
              setLightboxIndex((lightboxIndex + 1) % photos.length);
            }}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
