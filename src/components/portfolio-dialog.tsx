import { useEffectEvent, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { PATHNAME_SYNC_EVENT } from "@/lib/pathname-sync";

type PortfolioDialogProps = {
  trigger: RefObject<HTMLElement | null>;
  labelledBy: string;
  onClosed: () => void;
  pill?: ReactNode;
  children: (dismiss: () => boolean) => ReactNode;
};

export function PortfolioDialog({ trigger, labelledBy, onClosed, pill, children }: PortfolioDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const closeOnNavigation = useEffectEvent(onClosed);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    let source = trigger.current;
    const viewport = window.visualViewport;

    function place() {
      if (source && !source.offsetWidth) {
        const selector = pill ? ".message-trigger" : `button[aria-label="${CSS.escape(source.getAttribute("aria-label") ?? "")}"]`;
        source = Array.from(document.querySelectorAll<HTMLElement>(selector)).find((item) => item.offsetWidth) ?? source;
      }
      const top = viewport?.offsetTop ?? 0;
      const height = viewport?.height ?? window.innerHeight;
      const rect = pill && source?.getBoundingClientRect();
      const width = modal.clientWidth;
      modal.style.setProperty("--visible-height", `${height}px`);
      modal.style.setProperty("--center-y", `${top + height / 2}px`);
      if (!rect) return;

      modal.style.setProperty("--pill-x", `${rect.left + rect.width / 2 - width / 2}px`);
      modal.style.setProperty("--pill-y", `${rect.top + rect.height / 2 - top - height / 2}px`);
      modal.style.setProperty("--pill-width", `${rect.width}px`);
      modal.style.setProperty("--pill-height", `${rect.height}px`);
    }

    function handleNavigation() {
      closeOnNavigation();
    }

    modal.showModal();
    place();
    void surface.current!.offsetWidth;
    modal.dataset.ready = "";
    modal.dataset.visible = "";
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    window.addEventListener(PATHNAME_SYNC_EVENT, handleNavigation);
    return () => {
      window.removeEventListener(PATHNAME_SYNC_EVENT, handleNavigation);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
      modal.close();
      if (source?.isConnected) source.focus({ preventScroll: true });
    };
  }, [trigger, pill]);

  function dismiss() {
    const modal = dialog.current;
    if (!modal?.hasAttribute("data-visible")) return false;
    delete modal.dataset.visible;
    const animations = modal.getAnimations({ subtree: true });
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(onClosed);
    return true;
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="portfolio-dialog"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onPointerDown={(event) => { pressedOutside.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) dismiss();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
        if (event.key !== "Tab") return;
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
          "a[href], button:enabled, input:enabled, textarea:enabled"
        ));
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = index + (event.shiftKey ? -1 : 1);
        event.preventDefault();
        items[(next + items.length) % items.length].focus();
      }}
    >
      <div ref={surface} className={`dialog-surface ${pill ? "message-surface" : "music-surface"}`}>
        {pill ? <span aria-hidden="true" className="message-origin">{pill}</span> : null}
        <div className="dialog-body">{children(dismiss)}</div>
      </div>
    </dialog>,
    document.body
  );
}
