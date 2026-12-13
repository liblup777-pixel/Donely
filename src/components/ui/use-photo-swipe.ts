import { useRef, type MouseEvent, type PointerEvent } from "react";

export function usePhotoSwipe(count: number, onStep: (direction: number) => void) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  if (count < 2) return {};

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      suppressClick.current = false;
      start.current = null;
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    onPointerCancel() {
      start.current = null;
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const origin = start.current;
      if (!origin || origin.id !== event.pointerId) return;
      start.current = null;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (Math.abs(dx) < 24 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      suppressClick.current = true;
      onStep(dx < 0 ? 1 : -1);
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      // A touch release can dispatch a click even after a horizontal swipe.
      if (!suppressClick.current || event.detail === 0) return;
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
