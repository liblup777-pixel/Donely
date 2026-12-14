import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function useListingSelection<T>() {
  const [selection, setSelection] = useState<{ item: T; photo: number } | null>(null);
  return {
    selected: selection?.item ?? null,
    initialPhoto: selection?.photo ?? 0,
    openListing: (item: T, photo: number) => setSelection({ item, photo }),
    closeListing: () => {
      const url = new URL(location.href);
      if (url.searchParams.has("listing")) {
        url.searchParams.delete("listing");
        url.searchParams.delete("review");
        history.replaceState(history.state, "", url);
      }
      setSelection(null);
    },
  };
}

export function ListingOverlay({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    const card = document.activeElement?.closest(".notch-card");
    if (card) {
      const box = card.getBoundingClientRect();
      dialog.style.transformOrigin = `${box.left + box.width / 2}px ${box.top + box.height / 2}px`;
    }
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={event => {
        event.preventDefault();
        if (!event.currentTarget.querySelector('[role="dialog"]')) onClose();
      }}
      className="listing-overlay fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto overscroll-contain border-0 bg-[#f2f2ef] p-0 text-inherit"
    >
      {children}
    </dialog>
  );
}
