"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, type PanInfo } from "motion/react";
import * as m from "motion/react-m";
import type { ListenLinks, SleeveTone } from "@/lib/data";
import { Sleeve } from "@/components/ui/Sleeve";
import { StampAnchor } from "@/components/ui/Press";
import { MOTION_SPRINGS, MOTION_TIMING } from "@/lib/motion";

export type ListenTarget = {
  title: string;
  singerDisplay: string;
  episodeCode: string;
  tone: SleeveTone;
  listen: ListenLinks;
};

type ListenContextValue = {
  target: ListenTarget | null;
  openListen: (target: ListenTarget) => void;
  closeListen: () => void;
};

const ListenContext = createContext<ListenContextValue | null>(null);

/** Drag past this distance (px) or flick faster than this velocity (px/s) to dismiss the sheet. */
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 500;
const WIDE_QUERY = "(min-width: 640px)";

export function ListenProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<ListenTarget | null>(null);
  // Mobile gets a draggable bottom sheet; wider viewports get a centred dialog that scales in.
  const [wide, setWide] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  const closeListen = useCallback(() => {
    setTarget(null);
    const prev = triggerRef.current;
    triggerRef.current = null;
    if (prev && typeof prev.focus === "function") {
      requestAnimationFrame(() => prev.focus());
    }
  }, []);

  const openListen = useCallback((nextTarget: ListenTarget) => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      triggerRef.current = document.activeElement;
    }
    setWide(window.matchMedia(WIDE_QUERY).matches);
    setTarget(nextTarget);
  }, []);

  const onSheetDragEnd = useCallback(
    (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
      if (info.offset.y > DISMISS_DISTANCE || info.velocity.y > DISMISS_VELOCITY) closeListen();
    },
    [closeListen],
  );

  useEffect(() => {
    if (!target) return;

    const frame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeListen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [target, closeListen]);

  const value = useMemo<ListenContextValue>(
    () => ({ target, openListen, closeListen }),
    [target, openListen, closeListen],
  );

  return (
    <ListenContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {target && (
          <m.div
            key="listen-backdrop"
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-4 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MOTION_TIMING.fade}
            onClick={closeListen}
          >
            <m.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descId}
              className="panel w-full max-w-[398px] touch-pan-x bg-ground p-5"
              initial={wide ? { opacity: 0, scale: 0.96 } : { opacity: 0, y: 48 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={wide ? { opacity: 0, scale: 0.96 } : { opacity: 0, y: 48 }}
              transition={wide ? MOTION_TIMING.fade : MOTION_SPRINGS.sheet}
              drag={wide ? false : "y"}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.08, bottom: 0.45 }}
              onDragEnd={onSheetDragEnd}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto -mt-1 mb-3 h-1.5 w-10 rounded-full bg-ink/20 sm:hidden" aria-hidden="true" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <Sleeve tone={target.tone} episodeCode={target.episodeCode} size="sm" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
                      Listen to cast version
                    </p>
                    <h2 id={titleId} className="truncate font-display text-[24px] leading-7 text-ink">
                      {target.title}
                    </h2>
                    <p id={descId} className="truncate text-[14px] leading-5 text-muted">
                      {target.singerDisplay} · {target.episodeCode}
                    </p>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeListen}
                  aria-label="Close listen chooser"
                  className="grid size-9 flex-none place-items-center rounded-full border-2 border-ink bg-panel text-ink transition-colors duration-150 hover:bg-tint"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="mt-5 grid gap-3">
                <StampAnchor
                  href={target.listen.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-[48px] items-center justify-center gap-2.5 rounded-[14px] border-2 border-ink bg-accent px-4 text-[15px] font-semibold text-white shadow-hard-sm transition-colors duration-150 hover:bg-accent-dark active:shadow-none"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 1 1-.34-1.46c4.58-1.05 8.5-.6 11.67 1.33a.75.75 0 0 1 .25 1.03Zm1.47-2.72a.94.94 0 0 1-1.29.31c-3.23-1.99-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.36-1.32 9.79-.68 13.5 1.6a.94.94 0 0 1 .31 1.29Zm.13-2.84C14.33 8.54 7.93 8.33 4.23 9.45a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.31-1.04 15.77 1.61a1.12 1.12 0 0 1-1.15 1.93Z" />
                  </svg>
                  Open in Spotify
                </StampAnchor>

                <StampAnchor
                  href={target.listen.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-[48px] items-center justify-center gap-2.5 rounded-[14px] border-2 border-ink bg-panel px-4 text-[15px] font-semibold text-ink shadow-hard-sm transition-colors duration-150 hover:bg-tint active:shadow-none"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.2 28.8 28.8 0 0 0 2 12c0 1.64.14 3.24.42 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95c.28-1.57.42-3.17.42-4.81 0-1.64-.14-3.24-.42-4.81ZM10 15.25V8.75L15.65 12 10 15.25Z" />
                  </svg>
                  Open in YouTube
                </StampAnchor>
              </div>

              <p className="mt-4 text-center text-[12px] leading-4 text-muted">
                Opens in a new tab · no embedded players
              </p>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </ListenContext.Provider>
  );
}

export function useListen() {
  const ctx = useContext(ListenContext);
  if (!ctx) throw new Error("useListen must be used inside <ListenProvider>");
  return ctx;
}
