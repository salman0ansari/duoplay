import { useRef, useLayoutEffect, type ReactNode } from "react";
export function Sheet({
  children,
  close,
  className,
}: {
  children: ReactNode;
  close: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    y = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={className}
      ref={ref}
      onCancel={close}
      onTouchStart={(e) =>
        (y.current = e.currentTarget.scrollTop
          ? Infinity
          : e.touches[0].clientY)
      }
      onTouchEnd={(e) => {
        if (e.changedTouches[0].clientY - y.current > 100) close();
      }}
    >
      <button id="close" aria-label="Close" onClick={close}>
        ×
      </button>
      <section>{children}</section>
    </dialog>
  );
}
