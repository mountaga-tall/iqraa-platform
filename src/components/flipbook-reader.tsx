"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";

const HTMLFlipBook = dynamic(() => import("react-pageflip"), { ssr: false });

type FlipbookReaderProps = {
  bookId: string;
  title: string;
  pageCount: number;
  initialPage?: number;
  locale?: "fr" | "ar" | "en";
};

const labels = {
  fr: { previous: "Précédent", next: "Suivant", page: "Page", of: "sur", zoomIn: "Agrandir", zoomOut: "Réduire", fullscreen: "Plein écran", loading: "Préparation du livre…", error: "Impossible de charger cette page. Vérifiez votre connexion puis réessayez.", retry: "Réessayer", contents: "Lecture en ligne", unavailable: "Ce livre n’est pas disponible pour ce compte." },
  en: { previous: "Previous", next: "Next", page: "Page", of: "of", zoomIn: "Zoom in", zoomOut: "Zoom out", fullscreen: "Fullscreen", loading: "Preparing your book…", error: "This page could not be loaded. Check your connection and try again.", retry: "Try again", contents: "Online reading", unavailable: "This book is not available for this account." },
  ar: { previous: "السابق", next: "التالي", page: "صفحة", of: "من", zoomIn: "تكبير", zoomOut: "تصغير", fullscreen: "ملء الشاشة", loading: "جارٍ تجهيز الكتاب…", error: "تعذر تحميل الصفحة. تحقق من الاتصال وحاول مجددًا.", retry: "إعادة المحاولة", contents: "قراءة عبر الإنترنت", unavailable: "هذا الكتاب غير متاح لهذا الحساب." }
} as const;

type FlipPageProps = { page: number; bookId: string; title: string; retryKey: number };
type FlipBookHandle = { pageFlip: () => { turnToPage: (page: number) => void } };

function FlipPage({ page, bookId, title, retryKey }: FlipPageProps) {
  const [failed, setFailed] = useState(false);
  const src = `/api/reader/${encodeURIComponent(bookId)}/pages/${page}?v=${retryKey}`;

  return (
    <div className="iqraa-flip-page" data-density="soft">
      <div className="iqraa-page-paper">
        {failed ? (
          <div className="iqraa-page-error" role="status">{title}</div>
        ) : (
          // Page images are generated derivatives, served only after server-side entitlement checks.
          <Image src={src} alt={`${title} — page ${page}`} width={840} height={1188} unoptimized draggable={false} onError={() => setFailed(true)} />
        )}
        <span className="iqraa-page-number" aria-hidden="true">{page}</span>
      </div>
    </div>
  );
}

export function FlipbookReader({ bookId, title, pageCount, initialPage = 1, locale = "fr" }: FlipbookReaderProps) {
  const flipRef = useRef<FlipBookHandle | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(Math.min(Math.max(initialPage, 1), Math.max(pageCount, 1)));
  const [zoom, setZoom] = useState(1);
  const [retryKey, setRetryKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const t = labels[locale];
  const safePageCount = Number.isFinite(pageCount) && pageCount > 0 ? Math.min(pageCount, 2000) : 0;

  const saveProgress = useCallback(async (page: number) => {
    try {
      await fetch(`/api/reader/${encodeURIComponent(bookId)}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ page })
      });
    } catch {
      // Reading remains available if progress synchronisation is temporarily offline.
    }
  }, [bookId]);

  const onFlip = useCallback((event: { data: number }) => {
    const page = Math.min(Math.max(Number(event.data) + 1, 1), safePageCount);
    setCurrentPage(page);
    void saveProgress(page);
  }, [safePageCount, saveProgress]);

  const goTo = useCallback((page: number) => {
    const bounded = Math.min(Math.max(page, 1), safePageCount);
    flipRef.current?.pageFlip().turnToPage(bounded - 1);
    setCurrentPage(bounded);
    void saveProgress(bounded);
  }, [safePageCount, saveProgress]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setLoadError(true);
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") goTo(currentPage + 1);
      if (event.key === "ArrowLeft") goTo(currentPage - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentPage, goTo]);

  if (!bookId || safePageCount < 1) return <p role="alert">{t.unavailable}</p>;

  return (
    <section className="iqraa-reader" ref={containerRef} aria-label={t.contents}>
      <header className="iqraa-reader-heading">
        <div><span>{t.contents}</span><h1>{title}</h1></div>
        <strong>{t.page} {currentPage} {t.of} {safePageCount}</strong>
      </header>
      {loadError && <p className="iqraa-reader-notice" role="status">{t.error}</p>}
      <div className="iqraa-reader-stage">
        <button className="iqraa-reader-arrow" type="button" onClick={() => goTo(currentPage - 1)} disabled={currentPage <= 1} aria-label={t.previous}>‹</button>
        <div className="iqraa-reader-book" style={{ transform: `scale(${zoom})` }}>
          <HTMLFlipBook
            ref={flipRef}
            width={420}
            height={594}
            size="stretch"
            minWidth={280}
            maxWidth={840}
            minHeight={396}
            maxHeight={1188}
            maxShadowOpacity={0.32}
            showCover={false}
            mobileScrollSupport
            usePortrait
            drawShadow
            flippingTime={650}
            startPage={currentPage - 1}
            onFlip={onFlip}
            className="iqraa-page-flip"
            style={{ margin: "0 auto" }}
            startZIndex={0}
            autoSize
            clickEventForward
            useMouseEvents
            swipeDistance={24}
            showPageCorners
            disableFlipByClick={false}
          >
            {Array.from({ length: safePageCount }, (_, index) => (
              <FlipPage key={`${index + 1}-${retryKey}`} page={index + 1} bookId={bookId} title={title} retryKey={retryKey} />
            ))}
          </HTMLFlipBook>
        </div>
        <button className="iqraa-reader-arrow" type="button" onClick={() => goTo(currentPage + 1)} disabled={currentPage >= safePageCount} aria-label={t.next}>›</button>
      </div>
      <footer className="iqraa-reader-controls">
        <button type="button" onClick={() => setZoom((value) => Math.max(.75, Number((value - .1).toFixed(2))))} disabled={zoom <= .75} aria-label={t.zoomOut}>−</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoom((value) => Math.min(1.3, Number((value + .1).toFixed(2))))} disabled={zoom >= 1.3} aria-label={t.zoomIn}>＋</button>
        <label className="iqraa-reader-jump">{t.page}
          <input aria-label={t.page} type="number" min={1} max={safePageCount} value={currentPage} onChange={(event) => goTo(Number(event.target.value))} />
        </label>
        <button type="button" onClick={toggleFullscreen} aria-pressed={isFullscreen}>{t.fullscreen}</button>
        <button type="button" onClick={() => { setRetryKey((value) => value + 1); setLoadError(false); }} aria-label={t.retry}>↻</button>
      </footer>
    </section>
  );
}
