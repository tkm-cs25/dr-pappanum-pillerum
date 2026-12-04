"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, Volume2, VolumeX } from "lucide-react";
import { KahanniLogo } from "@/components/kahanni-logo";

const TOTAL_FRAMES = 120;
const INITIAL_PRELOAD_COUNT = 20;
const BATCH_SIZE = 10;
const SEEN_STORAGE_KEY = "tkm-walkin-seen";
const AUDIO_SRC = "/audio/tkm-morning.mp3";
const MAX_AUDIO_VOLUME = 0.85;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function getFrameUrl(index: number): string {
  const num = String(index + 1).padStart(3, "0");
  return `/frames/frame_${num}.webp`;
}

function computeScrollVolume(progress: number): number {
  if (progress >= 0.8) {
    const fade = Math.max(0, 1 - (progress - 0.8) / 0.18);
    return MAX_AUDIO_VOLUME * fade;
  }
  return MAX_AUDIO_VOLUME;
}

export function TkmScrollEntrance() {
  const [dismissed, setDismissed] = useState(false);
  const pendingScrollTargetRef = useRef<number | null>(null);

  // If the visitor already walked through the entrance in this session, skip it before paint
  useIsomorphicLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem(SEEN_STORAGE_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, []);

  // Compensate scrollY instantaneously before paint so Hero stays locked in place
  useIsomorphicLayoutEffect(() => {
    if (!dismissed || pendingScrollTargetRef.current === null) return;
    const top = pendingScrollTargetRef.current;
    pendingScrollTargetRef.current = null;
    window.scrollTo({
      top,
      behavior: "instant" as ScrollBehavior,
    });
  }, [dismissed]);

  const handleComplete = useCallback((sectionHeight: number) => {
    try {
      window.sessionStorage.setItem(SEEN_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    pendingScrollTargetRef.current = Math.max(0, window.scrollY - sectionHeight);
    setDismissed(true);
  }, []);

  if (dismissed) return null;

  return <TkmScrollEntranceStage onComplete={handleComplete} />;
}

function TkmScrollEntranceStage({
  onComplete,
}: {
  onComplete: (sectionHeight: number) => void;
}) {
  const rawReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const reduceMotion = mounted && Boolean(rawReduceMotion);

  useEffect(() => {
    setMounted(true);
  }, []);
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef<boolean>(false);
  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    new Array(TOTAL_FRAMES).fill(null)
  );
  const loadedRef = useRef<boolean[]>(new Array(TOTAL_FRAMES).fill(false));
  const currentFrameRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const isMobileRef = useRef<boolean>(false);
  const [firstFrameReady, setFirstFrameReady] = useState(false);

  // Nostalgic morning birds & campus ambiance audio state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const userMutedRef = useRef<boolean>(false);
  const progressRef = useRef<number>(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [controlsHidden, setControlsHidden] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.25,
    restDelta: 0.0005,
  });

  const frameIndexMotion = useTransform(
    smoothProgress,
    [0, 1],
    [0, TOTAL_FRAMES - 1]
  );

  // Scroll-synced typography beats (GPU-only: opacity & y)
  const beat1Opacity = useTransform(
    smoothProgress,
    [0, 0.02, 0.2, 0.28],
    [1, 1, 1, 0]
  );
  const beat1Y = useTransform(smoothProgress, [0, 0.28], [0, -22]);

  const beat2Opacity = useTransform(
    smoothProgress,
    [0.38, 0.47, 0.7, 0.8],
    [0, 1, 1, 0]
  );
  const beat2Y = useTransform(smoothProgress, [0.38, 0.47, 0.8], [20, 0, -18]);

  const scrollCueOpacity = useTransform(smoothProgress, [0, 0.14], [1, 0]);
  const controlsOpacity = useTransform(smoothProgress, [0.85, 0.96], [1, 0]);
  const fadeOutVeilOpacity = useTransform(smoothProgress, [0.88, 1], [0, 1]);
  const progressBarScaleX = useTransform(smoothProgress, [0, 1], [0.02, 1]);

  const findBestLoadedImage = useCallback(
    (targetIndex: number): HTMLImageElement | null => {
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, targetIndex));
      if (loadedRef.current[clamped] && imagesRef.current[clamped]) {
        return imagesRef.current[clamped];
      }
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const back = clamped - offset;
        if (back >= 0 && loadedRef.current[back] && imagesRef.current[back]) {
          return imagesRef.current[back];
        }
        const fwd = clamped + offset;
        if (
          fwd < TOTAL_FRAMES &&
          loadedRef.current[fwd] &&
          imagesRef.current[fwd]
        ) {
          return imagesRef.current[fwd];
        }
      }
      return null;
    },
    []
  );

  const drawFrame = useCallback(
    (targetIndex: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      const img = findBestLoadedImage(targetIndex);
      if (!img || img.naturalWidth === 0) return;

      const cw = canvas.width;
      const ch = canvas.height;
      if (cw === 0 || ch === 0) return;

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const canvasAspect = cw / ch;
      const imgAspect = iw / ih;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      if (isMobileRef.current) {
        // Mobile Warm Scrapbook Cinema Frame: exact uncropped 16:9 contain
        ctx.fillStyle = "#f6eedc";
        ctx.fillRect(0, 0, cw, ch);
        let drawW = cw;
        let drawH = ch;
        let offsetX = 0;
        let offsetY = 0;
        if (canvasAspect > imgAspect) {
          drawH = ch;
          drawW = ch * imgAspect;
          offsetX = (cw - drawW) / 2;
        } else {
          drawW = cw;
          drawH = cw / imgAspect;
          offsetY = (ch - drawH) / 2;
        }
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      } else {
        // Desktop full-bleed cinema cover
        let sx = 0;
        let sy = 0;
        let sw = iw;
        let sh = ih;
        if (canvasAspect > imgAspect) {
          sh = iw / canvasAspect;
          sy = (ih - sh) / 2;
        } else {
          sw = ih * canvasAspect;
          sx = (iw - sw) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      }
    },
    [findBestLoadedImage]
  );

  const scheduleDraw = useCallback(
    (frameIdx: number) => {
      currentFrameRef.current = frameIdx;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        drawFrame(currentFrameRef.current);
      });
    },
    [drawFrame]
  );

  // Sync canvas dimensions with container & devicePixelRatio
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const mq = window.matchMedia("(max-width: 767px)");
    const syncSize = () => {
      isMobileRef.current = mq.matches;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(rect.width * dpr);
      const nextH = Math.round(rect.height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      drawFrame(currentFrameRef.current);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);
    mq.addEventListener("change", syncSize);

    return () => {
      ro.disconnect();
      mq.removeEventListener("change", syncSize);
    };
  }, [drawFrame, reduceMotion]);

  // Progressive frame preloading: frames 1-20 immediately, rest in idle batches
  useEffect(() => {
    if (reduceMotion) {
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        imagesRef.current[0] = img;
        loadedRef.current[0] = true;
        setFirstFrameReady(true);
        scheduleDraw(0);
      };
      img.src = getFrameUrl(0);
      return;
    }

    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;

    const loadSingleFrame = (index: number): Promise<void> =>
      new Promise((resolve) => {
        if (cancelled || loadedRef.current[index]) {
          resolve();
          return;
        }
        const img = new window.Image();
        img.decoding = "async";
        img.onload = () => {
          if (cancelled) {
            resolve();
            return;
          }
          imagesRef.current[index] = img;
          loadedRef.current[index] = true;
          if (index === 0) {
            setFirstFrameReady(true);
            scheduleDraw(currentFrameRef.current);
          } else if (Math.abs(index - currentFrameRef.current) <= 2) {
            scheduleDraw(currentFrameRef.current);
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = getFrameUrl(index);
      });

    const loadBatch = async (startIndex: number) => {
      if (cancelled || startIndex >= TOTAL_FRAMES) return;
      const end = Math.min(startIndex + BATCH_SIZE, TOTAL_FRAMES);
      const promises: Promise<void>[] = [];
      for (let i = startIndex; i < end; i++) {
        promises.push(loadSingleFrame(i));
      }
      await Promise.all(promises);
      if (cancelled || end >= TOTAL_FRAMES) return;

      const scheduleNext = () => {
        void loadBatch(end);
      };

      if (typeof window.requestIdleCallback === "function") {
        idleHandle = window.requestIdleCallback(scheduleNext, { timeout: 220 });
      } else {
        timeoutHandle = window.setTimeout(scheduleNext, 32);
      }
    };

    // Paint Frame 1 first, then immediately fetch frames 2-20, then background batches
    void loadSingleFrame(0).then(() => {
      if (cancelled) return;
      const initialPromises: Promise<void>[] = [];
      for (let i = 1; i < INITIAL_PRELOAD_COUNT; i++) {
        initialPromises.push(loadSingleFrame(i));
      }
      void Promise.all(initialPromises).then(() => {
        if (!cancelled) {
          void loadBatch(INITIAL_PRELOAD_COUNT);
        }
      });
    });

    return () => {
      cancelled = true;
      if (idleHandle !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) {
        window.clearTimeout(timeoutHandle);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [reduceMotion, scheduleDraw]);

  // Subscribe to Framer Motion frame index changes
  useEffect(() => {
    if (reduceMotion) return;
    const unsubscribe = frameIndexMotion.on("change", (latest) => {
      const idx = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(latest)));
      if (idx !== currentFrameRef.current) {
        scheduleDraw(idx);
      }
    });
    return () => unsubscribe();
  }, [frameIndexMotion, reduceMotion, scheduleDraw]);

  // Hide faded-out top-right controls from pointer events and keyboard focus
  useEffect(() => {
    const unsubscribe = controlsOpacity.on("change", (latest) => {
      setControlsHidden(latest <= 0.02);
    });
    return () => unsubscribe();
  }, [controlsOpacity]);

  // Nostalgic morning birds & piano ambiance:
  // Attempts immediate autoplay on open, and synchronously unlocks on the very first touch/swipe/click/key gesture
  useEffect(() => {
    if (!mounted || reduceMotion) return;
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;
    audio.volume = MAX_AUDIO_VOLUME;

    const removeGestureListeners = () => {
      document.removeEventListener("touchstart", onGesture, true);
      document.removeEventListener("touchend", onGesture, true);
      document.removeEventListener("pointerdown", onGesture, true);
      document.removeEventListener("mousedown", onGesture, true);
      document.removeEventListener("click", onGesture, true);
      document.removeEventListener("keydown", onGesture, true);
      window.removeEventListener("wheel", onGesture, true);
      window.removeEventListener("scroll", onGesture, true);
    };

    const tryStartAudio = () => {
      if (userMutedRef.current || completedRef.current) return;
      if (!audio.paused) {
        setIsPlaying(true);
        removeGestureListeners();
        return;
      }
      audio.muted = false;
      audio.volume = computeScrollVolume(progressRef.current);
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            removeGestureListeners();
          })
          .catch(() => {
            // Browser requires a user gesture before unmuted playback; keep listeners armed
          });
      }
    };

    function onGesture(e: Event) {
      if (
        controlsRef.current &&
        e.target instanceof Node &&
        controlsRef.current.contains(e.target)
      ) {
        return;
      }
      tryStartAudio();
    }

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    // Arm capture-phase gesture listeners so even the first swipe to scroll unlocks sound instantly
    document.addEventListener("touchstart", onGesture, {
      capture: true,
      passive: true,
    });
    document.addEventListener("touchend", onGesture, {
      capture: true,
      passive: true,
    });
    document.addEventListener("pointerdown", onGesture, {
      capture: true,
      passive: true,
    });
    document.addEventListener("mousedown", onGesture, {
      capture: true,
      passive: true,
    });
    document.addEventListener("click", onGesture, {
      capture: true,
      passive: true,
    });
    document.addEventListener("keydown", onGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("wheel", onGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("scroll", onGesture, {
      capture: true,
      passive: true,
    });

    // Try immediate unmuted autoplay on open
    tryStartAudio();

    const unsubProgress = smoothProgress.on("change", (p) => {
      progressRef.current = p;
      if (!audio.paused && !userMutedRef.current) {
        audio.volume = computeScrollVolume(p);
      }
    });

    return () => {
      unsubProgress();
      removeGestureListeners();
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.pause();
    };
  }, [mounted, reduceMotion, smoothProgress]);

  const handleToggleSound = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isMuted && !audio.paused) {
      userMutedRef.current = true;
      audio.pause();
      setIsMuted(true);
      setIsPlaying(false);
    } else {
      userMutedRef.current = false;
      setIsMuted(false);
      audio.muted = false;
      audio.volume = computeScrollVolume(progressRef.current);
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [isMuted]);

  const handleSkip = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const sectionHeight = containerRef.current?.offsetHeight ?? 0;
    onComplete(sectionHeight);
  }, [onComplete]);

  // Once the visitor scrolls completely past the entrance into the site, retire it seamlessly
  useEffect(() => {
    const checkPassed = () => {
      if (completedRef.current) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom <= 0) {
        completedRef.current = true;
        if (audioRef.current) {
          audioRef.current.pause();
        }
        onComplete(el.offsetHeight);
      }
    };

    window.addEventListener("scroll", checkPassed, { passive: true });
    return () => window.removeEventListener("scroll", checkPassed);
  }, [onComplete]);

  // Reduced-motion clean static presentation
  if (reduceMotion) {
    return (
      <section
        ref={containerRef}
        aria-label="TKM College of Engineering entrance"
        className="relative w-full bg-[#f6eedc] overflow-hidden"
      >
        <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-16 md:p-0">
          {/* Mobile static scrapbook card / Desktop full-bleed canvas */}
          <div className="mb-5 text-center md:hidden">
            <span className="inline-block font-[family-name:var(--body)] text-[12px] font-bold uppercase tracking-[0.14em] text-[#87452f]">
              AUGUST 2025 · TKMCE, KOLLAM
            </span>
            <p className="mt-2 font-[family-name:var(--display)] text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-[#2f231b]">
              Our batch’s first day of college.
            </p>
          </div>

          <div className="relative w-full max-w-[440px] rounded-md border border-[#d8cfbd] bg-[#fffdf7] p-2.5 pb-9 shadow-[0_14px_34px_rgba(72,54,31,0.16)] md:absolute md:inset-0 md:max-w-none md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none">
            <div className="relative aspect-video w-full overflow-hidden bg-[#eee1c9] md:aspect-auto md:h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/frames/frame_001.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-contain md:object-cover"
              />
              <canvas
                ref={canvasRef}
                className="relative block h-full w-full"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2.5 text-right font-[family-name:var(--hand)] text-[20px] leading-none text-[#53483b] md:hidden">
              <span className="font-[family-name:var(--brand-script)] text-[22px] font-bold">Kahanni</span> — where our story began
            </p>
          </div>

          {/* Desktop static copy overlay */}
          <div className="pointer-events-none relative z-20 hidden max-w-[680px] px-6 text-center md:block">
            <div className="rounded-xl border border-[#fffaf0]/30 bg-[#2a1c14]/55 px-9 py-7 backdrop-blur-sm">
              <span className="inline-block font-[family-name:var(--body)] text-[12px] font-bold uppercase tracking-[0.16em] text-[#f6eedc]">
                AUGUST 2025 · TKMCE, KOLLAM
              </span>
              <p className="mt-3 font-[family-name:var(--display)] text-[48px] font-medium leading-[1.1] tracking-[-0.02em] text-[#fffaf0]">
                Our batch’s first day of college.
              </p>
              <p className="mt-3 inline-flex items-center justify-center gap-2.5 text-[#f6eedc]">
                <KahanniLogo size={30} tone="light" />
                <span className="font-[family-name:var(--brand-script)] text-[38px] font-bold leading-none">
                  Kahanni
                </span>{" "}
                <span className="font-[family-name:var(--hand)] text-[28px] text-[#f3ddc0]">
                  — where our story began.
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      aria-label="TKM College of Engineering walk-in entrance"
      className="relative h-[360vh] w-full bg-[#f6eedc] md:h-[450vh]"
    >
      {/* Sticky Full-Viewport Cinema Stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#f6eedc]">
        {/* Subtle Warm Paper Grain on Mobile Scrapbook Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25 mix-blend-multiply md:hidden"
          style={{
            backgroundImage:
              "radial-gradient(#8f7b5c 0.55px, transparent 0.55px)",
            backgroundSize: "10px 10px",
          }}
        />

        {/* Built-in DOM audio element for best browser autoplay compatibility */}
        <audio
          ref={audioRef}
          src={AUDIO_SRC}
          autoPlay
          loop
          playsInline
          preload="auto"
          className="hidden"
        />

        {/* Subtle Top-Right Morning Sound Toggle & Skip Controls */}
        <motion.div
          ref={controlsRef}
          aria-hidden={controlsHidden}
          style={{ opacity: controlsOpacity }}
          className={`absolute right-4 top-4 z-40 flex items-center gap-2 md:right-6 md:top-5 ${
            controlsHidden ? "pointer-events-none invisible" : ""
          }`}
        >
          <button
            type="button"
            onClick={handleToggleSound}
            tabIndex={controlsHidden ? -1 : undefined}
            aria-label="Campus morning sound"
            aria-pressed={isPlaying}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-bold uppercase tracking-[0.1em] shadow-[0_4px_16px_rgba(44,28,16,0.14)] backdrop-blur-md transition-colors md:min-h-[40px] ${
              isPlaying
                ? "border-[#34312d]/20 bg-[#f6eedc]/90 text-[#34312d] hover:bg-[#fffaf0]"
                : isMuted
                  ? "border-[#34312d]/20 bg-[#f6eedc]/85 text-[#554b3f] hover:bg-[#fffaf0]"
                  : "border-[#a65e3f]/40 bg-[#a65e3f] text-[#fff8ef] hover:bg-[#87452f]"
            }`}
          >
            {isPlaying ? (
              <>
                <Volume2 size={14} aria-hidden="true" className="text-[#87452f]" />
                <span>Sound on</span>
              </>
            ) : isMuted ? (
              <>
                <VolumeX size={14} aria-hidden="true" className="text-[#554b3f]" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 size={14} aria-hidden="true" className="animate-pulse" />
                <span>Tap for sound</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleSkip}
            tabIndex={controlsHidden ? -1 : undefined}
            aria-label="Skip entrance animation"
            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#34312d]/20 bg-[#f6eedc]/85 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#554b3f] shadow-[0_4px_16px_rgba(44,28,16,0.14)] backdrop-blur-md transition-colors hover:bg-[#fffaf0] hover:text-[#2f231b] md:min-h-[40px]"
          >
            <span>Skip</span>
          </button>
        </motion.div>

        {/* Responsive Stage Layout:
            - Mobile (<768px): Centered Warm Scrapbook Cinema Frame (uncropped 16:9) with heading above & scroll cue below
            - Desktop (>=768px): Full-bleed edge-to-edge 100vw x 100dvh cinema canvas */}
        <div className="relative flex h-full w-full flex-col items-center justify-between px-4 pb-8 pt-[72px] md:block md:p-0">
          {/* MOBILE TOP HEADING AREA (transitions between Beat 1 and Beat 2) */}
          <div className="relative z-20 grid w-full max-w-[440px] shrink-0 place-items-center text-center md:hidden">
            {/* Mobile Beat 1 (0% - 25%) */}
            <motion.div
              style={{ opacity: beat1Opacity, y: beat1Y }}
              className="col-start-1 row-start-1 flex flex-col items-center"
            >
              <span className="inline-flex items-center gap-2 font-[family-name:var(--body)] text-[12px] font-bold uppercase tracking-[0.12em] text-[#87452f]">
                <span className="h-[1.5px] w-4 bg-[#a65e3f]" aria-hidden="true" />
                AUGUST 2025 · TKMCE, KOLLAM
                <span className="h-[1.5px] w-4 bg-[#a65e3f]" aria-hidden="true" />
              </span>
              <p className="mt-2.5 font-[family-name:var(--display)] text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-[#2f231b]">
                Our batch’s first day
                <br />
                <em className="font-normal italic text-[#87452f]">of college.</em>
              </p>
            </motion.div>

            {/* Mobile Beat 2 (45% - 75%) */}
            <motion.div
              style={{ opacity: beat2Opacity, y: beat2Y }}
              className="col-start-1 row-start-1 flex flex-col items-center"
            >
              <span className="font-[family-name:var(--body)] text-[12px] font-bold uppercase tracking-[0.12em] text-[#87452f]">
                CSE ’29 · B.TECH · TKMCE
              </span>
              <p className="mt-2 inline-flex items-center gap-2 font-[family-name:var(--brand-script)] text-[36px] font-bold leading-none text-[#2f231b]">
                <KahanniLogo size={28} />
                <span>Kahanni</span>
              </p>
              <span className="mt-1 font-[family-name:var(--hand)] text-[24px] leading-tight text-[#87452f]">
                — where our story began.
              </span>
            </motion.div>
          </div>

          {/* CANVAS WRAPPER:
              Mobile: Warm Scrapbook Postcard/Polaroid Cinema Frame (full uncropped 16:9)
              Desktop: Full-bleed edge-to-edge 100vw x 100dvh */}
          <div className="relative z-10 my-auto w-full max-w-[460px] rounded-[6px] border border-[#d8cfbd] bg-[#fffdf7] p-2.5 pb-9 shadow-[0_18px_42px_rgba(72,54,31,0.18)] md:absolute md:inset-0 md:my-0 md:max-w-none md:rounded-none md:border-0 md:bg-[#2a1c14] md:p-0 md:shadow-none">
            {/* Decorative scrapbook tape on mobile postcard frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-5 w-16 -translate-x-1/2 -rotate-2 bg-[#d9b98c]/70 shadow-xs md:hidden"
            />

            <div className="relative aspect-video w-full overflow-hidden rounded-[3px] bg-[#eee1c9] md:aspect-auto md:h-full md:rounded-none md:bg-[#2a1c14]">
              {/* Instant first-frame poster prevents dark blank screen before canvas hydrates/draws */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/frames/frame_001.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-contain md:object-cover"
              />
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className={`relative block h-full w-full transition-opacity duration-300 ${
                  firstFrameReady ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>

            {/* Mobile Polaroid Footnote Caption */}
            <div className="mt-2.5 flex items-center justify-end px-1 md:hidden">
              <span className="font-[family-name:var(--hand)] text-[20px] leading-none text-[#53483b]">
                walk right in ♡
              </span>
            </div>
          </div>

          {/* MOBILE BOTTOM SCROLL CUE & PROGRESS TRACK */}
          <div className="relative z-20 flex w-full max-w-[260px] shrink-0 flex-col items-center gap-3 md:hidden">
            <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#34312d]/12">
              <motion.div
                style={{ scaleX: progressBarScaleX }}
                className="h-full w-full origin-left bg-[#a65e3f]"
              />
            </div>
            <motion.div
              style={{ opacity: scrollCueOpacity }}
              className="inline-flex items-center gap-1.5 font-[family-name:var(--body)] text-[12px] font-bold uppercase tracking-[0.12em] text-[#554b3f]"
            >
              <span>Scroll to walk in</span>
              <ArrowDown size={14} aria-hidden="true" className="text-[#87452f]" />
            </motion.div>
          </div>

          {/* DESKTOP CINEMATIC VIGNETTE & SCROLL-SYNCED TYPOGRAPHY */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 hidden md:block"
            style={{
              background:
                "linear-gradient(180deg, rgba(31, 18, 12, 0.42) 0%, rgba(31, 18, 12, 0.08) 38%, rgba(31, 18, 12, 0.14) 68%, rgba(31, 18, 12, 0.62) 100%)",
            }}
          />

          {/* Desktop Beat 1: 0% - 25% scroll */}
          <motion.div
            style={{ opacity: beat1Opacity, y: beat1Y }}
            className="pointer-events-none absolute inset-x-0 bottom-7 z-30 hidden flex-col items-center px-8 text-center md:flex"
          >
            <div className="flex flex-col items-center rounded-xl bg-[#1f130c]/50 px-8 py-4 backdrop-blur-[3px]">
              <span className="inline-flex items-center gap-3 font-[family-name:var(--body)] text-[12px] font-bold uppercase tracking-[0.16em] text-[#f6eedc]">
                <span className="h-[1.5px] w-7 bg-[#d9b98c]" aria-hidden="true" />
                AUGUST 2025 · TKMCE, KOLLAM
                <span className="h-[1.5px] w-7 bg-[#d9b98c]" aria-hidden="true" />
              </span>
              <p className="mt-2 max-w-[780px] font-[family-name:var(--display)] text-[clamp(36px,4.4vw,56px)] font-medium leading-[1.08] tracking-[-0.02em] text-[#fffaf0] drop-shadow-[0_2px_16px_rgba(24,14,8,0.5)]">
                Our batch’s first day of college.
              </p>
            </div>
            <motion.div
              style={{ opacity: scrollCueOpacity }}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#fffaf0]/30 bg-[#24160e]/55 px-4 py-2 font-[family-name:var(--body)] text-[12px] font-semibold uppercase tracking-[0.14em] text-[#f6eedc] backdrop-blur-sm"
            >
              <span>Scroll to walk in</span>
              <ArrowDown size={14} aria-hidden="true" />
            </motion.div>
          </motion.div>

          {/* Desktop Beat 2: 45% - 75% scroll */}
          <motion.div
            style={{ opacity: beat2Opacity, y: beat2Y }}
            className="pointer-events-none absolute inset-x-0 bottom-20 z-30 hidden flex-col items-center px-8 text-center md:flex"
          >
            <div className="rounded-xl border border-[#fffaf0]/18 bg-[#22150e]/42 px-8 py-5 backdrop-blur-sm">
              <p className="inline-flex items-center justify-center gap-3 font-[family-name:var(--brand-script)] text-[clamp(42px,4.6vw,58px)] font-bold leading-none text-[#fffaf0] drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
                <KahanniLogo size={40} tone="light" />
                <span>Kahanni</span>
              </p>
              <p className="mt-1.5 font-[family-name:var(--hand)] text-[clamp(26px,2.8vw,34px)] leading-tight text-[#f3ddc0]">
                — where our story began.
              </p>
            </div>
          </motion.div>

          {/* Desktop subtle bottom progress hair-line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-30 hidden h-[3px] bg-[#fffaf0]/15 md:block"
          >
            <motion.div
              style={{ scaleX: progressBarScaleX }}
              className="h-full w-full origin-left bg-[#d9b98c]"
            />
          </div>
        </div>

        {/* 88% - 100% Warm Paper Cross-Fade Veil directly into Hero */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: fadeOutVeilOpacity }}
          className="pointer-events-none absolute inset-0 z-30 bg-[#f6eedc]"
        />
      </div>
    </section>
  );
}
