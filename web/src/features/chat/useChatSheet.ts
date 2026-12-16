import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";

export function useChatSheet(open: boolean, close: () => void) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [expanded, expand] = useState(false);
  const dragged = useRef(false);
  const drag = useRef<{ y: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const layer = dialog.current!;
    if (!open) return;
    // Mobile keyboards can pan the visual viewport without resizing the page.
    const view = window.visualViewport;
    function fit() {
      layer.style.top = (view?.offsetTop ?? 0) + "px";
      layer.style.left = (view?.offsetLeft ?? 0) + "px";
      layer.style.width = (view?.width ?? window.innerWidth) + "px";
      layer.style.height = (view?.height ?? window.innerHeight) + "px";
      layer.classList.toggle("compact", layer.clientHeight < 510);
      layer.classList.toggle("short", layer.clientHeight < 270);
    }
    // Suppress the browser's fling gesture only on the drag handle.
    const handle = sheet.current!.querySelector(".sheetHandle")!;
    function dragging(event: Event) {
      if (event.cancelable) event.preventDefault();
    }
    handle.addEventListener("touchmove", dragging, { passive: false });
    layer.showModal();
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    window.addEventListener("resize", fit);
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
      handle.removeEventListener("touchmove", dragging);
      layer.close();
    };
  }, [open]);

  function finish(e: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    const delta = e.clientY - drag.current.y;
    drag.current = null;
    const panel = sheet.current!;
    const resized = panel.offsetHeight;
    panel.style.removeProperty("height");
    if (e.type === "pointercancel" || Math.abs(delta) < 5) return;
    dragged.current = true;
    if (matchMedia("(min-width: 701px) and (pointer: fine)").matches) {
      expand(false);
      panel.style.setProperty("--desktop-height", resized + "px");
    } else if (delta > 55) {
      if (expanded && delta < 145) expand(false);
      else close();
    } else if (delta < -35) expand(true);
  }
  const handle = {
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      if (!e.isPrimary || e.button !== 0) return;
      dragged.current = false;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { y: e.clientY, height: sheet.current!.offsetHeight };
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      if (!drag.current || !e.isPrimary) return;
      sheet.current!.style.height =
        Math.max(120, drag.current.height + drag.current.y - e.clientY) + "px";
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onClick(e: React.MouseEvent) {
      // Resize on click, after touch hit testing has finished.
      if (!e.detail || !dragged.current) expand(!expanded);
    },
  };
  return { dialog, sheet, expanded, expand, handle };
}
