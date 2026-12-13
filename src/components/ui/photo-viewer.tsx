import { useLayoutEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { usePhotoSwipe } from "./use-photo-swipe";

export function PhotoViewer({
  photos,
  index,
  title,
  select,
  close,
}: {
  photos: string[];
  index: number;
  title: string;
  select: (index: number) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const step = (delta: number) =>
    select((index + delta + photos.length) % photos.length);
  const swipe = usePhotoSwipe(photos.length, step);
  useLayoutEffect(() => {
    const viewer = ref.current!;
    viewer.showModal();
    return () => viewer.close();
  }, []);
  const control =
    "absolute z-10 grid size-12 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/30 hover:bg-black/80";
  return (
    <dialog
      ref={ref}
      aria-label="Просмотр фотографий"
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-black/95 p-0 text-white overscroll-none backdrop:bg-black/50"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          step(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div
        {...swipe}
        className="absolute inset-0 flex items-center justify-center [touch-action:pan-y_pinch-zoom]"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <img
          src={photos[index]}
          draggable={false}
          alt={title + " — фото " + (index + 1)}
          className="max-h-full max-w-full select-none object-contain"
        />
      </div>
      <button
        type="button"
        aria-label="Закрыть фото"
        onClick={close}
        className={
          control +
          " right-[calc(var(--edge-right)+12px)] top-[calc(var(--edge-top)+12px)]"
        }
      >
        <X aria-hidden size={25} />
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Предыдущее фото"
            onClick={() => step(-1)}
            className={
              control +
              " left-[calc(var(--edge-left)+8px)] top-1/2 -translate-y-1/2"
            }
          >
            <ChevronLeft aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Следующее фото"
            onClick={() => step(1)}
            className={
              control +
              " right-[calc(var(--edge-right)+8px)] top-1/2 -translate-y-1/2"
            }
          >
            <ChevronRight aria-hidden />
          </button>
          <span
            aria-live="polite"
            className="pointer-events-none absolute bottom-[calc(var(--edge-bottom)+16px)] left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm"
          >
            {index + 1} / {photos.length}
          </span>
        </>
      )}
    </dialog>
  );
}
