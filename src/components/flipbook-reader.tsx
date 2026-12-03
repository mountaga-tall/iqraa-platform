"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

export type FlipbookPage = { src: string; alt: string };
export type FlipbookTocItem = { title: string; page: number };

type FlipbookReaderProps = {
  pages: FlipbookPage[];
  title: string;
  readerLabel: string;
  previousLabel: string;
  nextLabel: string;
  pageLabel: string;
  fullscreenLabel: string;
  closeFullscreenLabel: string;
  onPageChange?: (page: number) => void;
  watermark?: string;
  initialPage?: number;
  toc?: FlipbookTocItem[];
  tocLabel: string;
};

export function FlipbookReader({
  pages, title, readerLabel, previousLabel, nextLabel, pageLabel,
  fullscreenLabel, closeFullscreenLabel, onPageChange, watermark, initialPage = 1, toc = [], tocLabel
}: FlipbookReaderProps) {
  const [page, setPage] = useState(() => Math.max(0, Math.min(pages.length - 1, initialPage - 1)));
  const [zoom, setZoom] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const total = pages.length;
  const step = isMobile ? 1 : 2;

  const goTo = useCallback((next: number) => {
    const bounded = Math.max(0, Math.min(total - 1, next));
    setPage(bounded);
    onPageChange?.(bounded + 1);
  }, [onPageChange, total]);

  const toggleFullscreen = useCallback(async () => {
    if (!frame.current) return;
    if (!document.fullscreenElement) {
      await frame.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") goTo(page + step);
      if (event.key === "ArrowLeft") goTo(page - step);
      if ((event.ctrlKey || event.metaKey) && ["s", "p"].includes(event.key.toLowerCase())) event.preventDefault();
      if (event.key === "Escape") setZoom(false);
    };
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [goTo, page, step]);

  if (!total) return <p className="flipbook-empty" role="status">Aucune page disponible pour le moment.</p>;

  const current = pages[page];
  const facing = pages[page + 1];
  const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";

  return (
    <section className={`flipbook-shell${fullscreen ? " is-fullscreen" : ""}`} aria-label={readerLabel}>
      <div className="flipbook-toolbar">
        <strong className="flipbook-title">{title}</strong>
        {toc.length > 0 && <details className="flipbook-toc"><summary>{tocLabel}</summary><nav aria-label={tocLabel}>{toc.map((item, index) => <button type="button" key={`${item.page}-${index}`} onClick={() => goTo(item.page - 1)}>{item.title}<small>{item.page}</small></button>)}</nav></details>}
        <div className="flipbook-tools">
          <button type="button" className="flipbook-tool" onClick={() => setZoom((value) => !value)} aria-pressed={zoom}>
            {zoom ? "−" : "+"} <span>{zoom ? "100%" : "Zoom"}</span>
          </button>
          <button type="button" className="flipbook-tool" onClick={toggleFullscreen}>
            <span aria-hidden="true">⛶</span> {fullscreen ? closeFullscreenLabel : fullscreenLabel}
          </button>
        </div>
      </div>
      <div
        className={`flipbook-stage${zoom ? " is-zoomed" : ""}`}
        ref={frame}
        onContextMenu={(event) => event.preventDefault()}
        onTouchStart={(event) => { touchStart.current = event.changedTouches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
          if (Math.abs(delta) > 45) goTo(page + (delta < 0 ? (rtl ? -step : step) : (rtl ? step : -step)));
          touchStart.current = null;
        }}
        onDoubleClick={() => setZoom((value) => !value)}
      >
        <div className="flipbook-spread" key={page}>
          <div className="flipbook-page">
            <Image src={current.src} alt={current.alt} fill sizes="(max-width: 720px) 92vw, 46vw" unoptimized priority={page < 2} draggable={false} />
          </div>
          {facing && (
            <div className="flipbook-page flipbook-page-facing">
              <Image src={facing.src} alt={facing.alt} fill sizes="(max-width: 720px) 92vw, 46vw" unoptimized draggable={false} />
            </div>
          )}
          {watermark && <span className="flipbook-watermark" aria-hidden="true">{watermark}</span>}
        </div>
      </div>
      <div className="flipbook-controls">
        <button type="button" className="flipbook-nav" onClick={() => goTo(page - step)} disabled={page === 0} aria-label={previousLabel}>← <span>{previousLabel}</span></button>
        <span className="flipbook-counter" aria-live="polite">{pageLabel} {page + 1}{!isMobile && facing ? `–${page + 2}` : ""} / {total}</span>
        <button type="button" className="flipbook-nav" onClick={() => goTo(page + step)} disabled={page >= total - 1} aria-label={nextLabel}><span>{nextLabel}</span> →</button>
      </div>
    </section>
  );
}
