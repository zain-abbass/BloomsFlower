import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface ImageLightboxProps {
  images: { src: string; alt: string; caption?: string | null }[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function ImageLightbox({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: ImageLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((activeIndex! + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((activeIndex! - 1 + images.length) % images.length);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, images.length, onClose, onChangeIndex]);

  if (activeIndex === null || !images[activeIndex]) return null;
  const current = images[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt || 'Image viewer'}
      className="fixed inset-0 z-[80] bg-[#10201A]/92 flex flex-col items-center justify-center p-4 sm:p-8 bf-lightbox-in"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image viewer"
        className="absolute top-4 right-4 z-10 w-11 h-11 inline-flex items-center justify-center text-[#F7F4EC] border border-[#F7F4EC]/25 hover:bg-[#F7F4EC]/15 transition-colors"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>

      <div
        className="relative max-w-5xl w-full flex items-center justify-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 && (
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
            className="shrink-0 w-11 h-11 inline-flex items-center justify-center text-[#F7F4EC] border border-[#F7F4EC]/25 bg-[#10201A]/70 hover:bg-[#F7F4EC]/20 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        <figure className="flex flex-col items-center max-h-[82vh] min-w-0">
          <img
            key={current.src}
            src={current.src}
            alt={current.alt}
            className="max-h-[74vh] max-w-full object-contain border border-[#F7F4EC]/15 bf-image-swap"
          />
          <figcaption className="mt-3 text-center text-sm text-[#DCE6D9]">
            <span>{current.caption || current.alt}</span>
            {images.length > 1 && (
              <span className="ml-3 font-mono text-xs text-[#DCE6D9]/70">
                {activeIndex + 1} / {images.length}
              </span>
            )}
          </figcaption>
        </figure>

        {images.length > 1 && (
          <button
            type="button"
            aria-label="Next image"
            onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
            className="shrink-0 w-11 h-11 inline-flex items-center justify-center text-[#F7F4EC] border border-[#F7F4EC]/25 bg-[#10201A]/70 hover:bg-[#F7F4EC]/20 transition-colors"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
