import { useEffect, useState } from 'react';
import { ArrowUpRight, Download, Minus, Plus, X } from 'lucide-react';

interface DocumentPreviewModalProps {
  open: boolean;
  title: string;
  pdfUrl: string;
  previewImageUrl?: string;
  onClose: () => void;
}

const ZOOM_STEPS = [75, 100, 125, 150];

export function DocumentPreviewModal({
  open,
  title,
  pdfUrl,
  previewImageUrl,
  onClose,
}: DocumentPreviewModalProps) {
  const [zoomIndex, setZoomIndex] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setZoomIndex(1);
    setImageFailed(false);
  }, [open, pdfUrl, previewImageUrl]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const zoomPercent = ZOOM_STEPS[zoomIndex];
  const widthStyle =
    zoomPercent === 100
      ? 'w-full max-w-[1040px]'
      : zoomPercent === 75
        ? 'w-full max-w-[780px]'
        : zoomPercent === 125
          ? 'w-[125%] max-w-none min-w-[1040px]'
          : 'w-[150%] max-w-none min-w-[1280px]';

  const useImagePreview = Boolean(previewImageUrl) && !imageFailed;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-[#0F172A]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-preview-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full flex-col overflow-hidden bg-band"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h3
              id="doc-preview-title"
              className="truncate font-display text-[17px] font-bold tracking-[-0.02em] text-ink"
            >
              {title}
            </h3>
            <p className="text-[12px] text-ink-subtle">Full-page PDF preview</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {useImagePreview && (
              <div className="hidden sm:inline-flex items-center rounded-md border border-line bg-band">
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoomIndex === 0}
                  onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex h-8 w-8 items-center justify-center text-ink transition-colors hover:text-cyan-text disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-[12px] text-ink-muted tabular-nums">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoomIndex === ZOOM_STEPS.length - 1}
                  onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
                  className="inline-flex h-8 w-8 items-center justify-center text-ink transition-colors hover:text-cyan-text disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <a
              href={pdfUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-white px-3.5 py-2 text-[12px] font-medium text-ink whitespace-nowrap shrink-0 transition-colors hover:border-cyan-accent/60 hover:text-cyan-text"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </a>

            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-crimson px-3.5 py-2 text-[12px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-crimson-hover"
            >
              <span>Open PDF</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              aria-label="Close document preview"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line-strong bg-white text-ink transition-colors hover:bg-surface cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-3 sm:p-6">
          {useImagePreview ? (
            <div className="flex justify-center">
              <div
                className={`${widthStyle} overflow-hidden rounded-lg border border-line bg-white shadow-lg shadow-slate-900/10`}
              >
                <img
                  src={previewImageUrl}
                  alt={`${title} full-page website preview`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="block h-auto w-full"
                />
              </div>
            </div>
          ) : (
            <iframe
              src={pdfUrl}
              title={`${title} PDF preview`}
              className="h-full min-h-[70vh] w-full rounded-lg border border-line bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
