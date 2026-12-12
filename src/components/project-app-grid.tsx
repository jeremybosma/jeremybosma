import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { positionHoverSlideHighlight } from "@/lib/hover-slide-list-dom";
import { IconArrowUpRight, IconChevronLeft, IconChevronRight } from "@/lib/symbols-react";
import type { ProjectApp } from "@/lib/project-apps";
import { PATHNAME_SYNC_EVENT } from "@/lib/pathname-sync";

export function ProjectAppGrid({ projects, label }: { projects: ProjectApp[]; label: string }) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <ul className="project-app-grid hover-slide-list" aria-label={label}>
      <li className="hover-slide-highlight" aria-hidden="true" />
      {projects.filter((project) => !project.hidden).map((project) => (
        <li key={project.slug}>
          <ProjectAppIcon
            project={project}
            open={active === project.slug}
            onOpenChange={(open) => setActive((current) =>
              open ? project.slug : current === project.slug ? null : current
            )}
          />
        </li>
      ))}
    </ul>
  );
}

function ProjectAppIcon({ project, open, onOpenChange }: {
  project: ProjectApp;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelClose() {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      if (trigger.current?.matches(":focus-visible") || card.current?.querySelector(":focus-visible")) return;
      onOpenChange(false);
    }, 180);
  }

  useEffect(() => () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
  }, []);

  useLayoutEffect(() => {
    if (!open || !card.current || !trigger.current) return;
    const button = trigger.current;
    const grid = button.closest("ul");
    if (!grid) return;
    const popup = card.current;
    popup.showPopover?.();

    const placeCard = (event?: Event) => {
      if (event?.target instanceof Node && popup.contains(event.target)) return;
      const anchor = button.getBoundingClientRect();
      if (!anchor.width || anchor.bottom <= 0 || anchor.top >= window.innerHeight) {
        onOpenChange(false);
        return;
      }
      const above = anchor.top - 24;
      const below = window.innerHeight - anchor.bottom - 24;
      const room = Math.max(above, below);
      const left = anchor.left - 24;
      const pageWidth = document.documentElement.clientWidth;
      const right = pageWidth - anchor.right - 24;
      popup.style.setProperty("--page-width", `${pageWidth}px`);
      const width = popup.offsetWidth;
      const beside = room < 240 && Math.max(left, right) >= width;
      popup.style.setProperty("--room", `${beside ? window.innerHeight - 24 : room}px`);
      const height = popup.offsetHeight;
      let top: number;
      let center: number;
      if (beside) {
        popup.dataset.side = left > right ? "left" : "right";
        center = left > right ? anchor.left - 12 - width / 2 : anchor.right + 12 + width / 2;
        top = anchor.top + (anchor.height - height) / 2;
      } else {
        const gridRect = grid.getBoundingClientRect();
        const upperRow = anchor.top - gridRect.top <= gridRect.bottom - anchor.bottom;
        const showAbove = below < height ? above > below : upperRow && above >= height;
        popup.dataset.side = showAbove ? "above" : "below";
        center = anchor.left + anchor.width / 2;
        top = showAbove ? anchor.top - height - 12 : anchor.bottom + 12;
      }
      popup.style.top = `${Math.max(12, Math.min(top, window.innerHeight - height - 12))}px`;
      popup.style.setProperty("--anchor-x", `${center}px`);
    };

    placeCard();
    const observer = new ResizeObserver((entries) => {
      if (entries.some(({ target }) => target === grid)) positionHoverSlideHighlight(grid, button);
      placeCard();
    });
    observer.observe(popup);
    observer.observe(grid);
    observer.observe(document.documentElement);
    window.addEventListener("resize", placeCard);
    window.addEventListener("scroll", placeCard, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", placeCard);
      window.removeEventListener("scroll", placeCard, true);
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !trigger.current?.contains(event.target) && !card.current?.contains(event.target)) {
        onOpenChange(false);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      trigger.current?.focus({ preventScroll: true });
      onOpenChange(false);
    }

    function dismissOnNavigation() {
      onOpenChange(false);
    }

    if (!("showPopover" in HTMLElement.prototype)) document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    window.addEventListener(PATHNAME_SYNC_EVENT, dismissOnNavigation);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
      window.removeEventListener(PATHNAME_SYNC_EVENT, dismissOnNavigation);
    };
  }, [open, onOpenChange]);

  function handleBlur(event: React.FocusEvent) {
    const next = event.relatedTarget;
    if (next instanceof Node && (trigger.current?.contains(next) || card.current?.contains(next))) return;
    if (!next && (trigger.current?.matches(":hover") || card.current?.matches(":hover"))) return;
    onOpenChange(false);
  }

  const preview = open ? (
    <div
      ref={card}
      popover="auto"
      id={id}
      role="dialog"
      aria-modal="false"
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-description`}
      className="project-hover-card"
      onBeforeToggle={(event) => {
        if (event.newState === "closed") onOpenChange(false);
      }}
      onPointerEnter={cancelClose}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") scheduleClose();
      }}
      onFocusCapture={cancelClose}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a, button"));
        const index = stops.indexOf(event.target as HTMLElement);
        const next = event.shiftKey ? stops[index - 1] ?? trigger.current : stops[index + 1];
        if (!next) return;
        event.preventDefault();
        next.focus({ preventScroll: true });
      }}
    >
      <ProjectPreview project={project} id={id} onNavigate={() => onOpenChange(false)} />
    </div>
  ) : null;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="project-app-link hover-slide-item"
        aria-label={`Preview ${project.name}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          cancelClose();
          onOpenChange(true);
        }}
        onPointerMove={(event) => {
          if (!card.current || event.pointerType !== "mouse") return;
          const rect = event.currentTarget.getBoundingClientRect();
          card.current.style.setProperty("--follow", `${(event.clientX - rect.left - rect.width / 2) * 0.45}px`);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") scheduleClose();
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) { cancelClose(); onOpenChange(true); }
        }}
        onBlur={handleBlur}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && !(open && event.key === "Tab" && !event.shiftKey)) return;
          event.preventDefault();
          cancelClose();
          onOpenChange(true);
          requestAnimationFrame(() => card.current?.querySelector("a")?.focus({ preventScroll: true }));
        }}
        onClick={(event) => {
          cancelClose();
          onOpenChange(true);
          if (event.detail === 0) requestAnimationFrame(() => card.current?.querySelector("a")?.focus());
        }}
      >
        <span className="project-app-icon" style={{ backgroundColor: project.backgroundColor }}>
          <img
            src={project.image}
            alt=""
            width={96}
            height={96}
            loading="lazy"
            style={project.logoScale ? { transform: `scale(${project.logoScale})` } : undefined}
          />
        </span>
      </button>
      {preview && !("showPopover" in HTMLElement.prototype) ? createPortal(preview, document.body) : preview}
    </>
  );
}

function ProjectPreview({ project, id, onNavigate }: {
  project: ProjectApp;
  id: string;
  onNavigate: () => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const external = project.link.startsWith("https://");

  function scroll(direction: number) {
    const strip = viewport.current;
    if (!strip) return;
    const index = Math.round(strip.scrollLeft / strip.clientWidth);
    const count = project.previews.length;
    strip.scrollTo({
      left: ((index + direction + count) % count) * strip.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div
      className="project-hover-panel"
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        scroll(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        ref={viewport}
        className="project-carousel-viewport"
        role="region"
        aria-label={`${project.name} previews`}
        tabIndex={-1}
      >
        {project.previews.map(({ src, alt }, index) => (
          <img
            key={src}
            src={src}
            alt={alt ?? `${project.name} preview ${index + 1}`}
            className="project-preview-shot"
            width={320}
            height={200}
            draggable={false}
          />
        ))}
      </div>
      <div className="project-hover-copy">
        <div className="flex items-center justify-between gap-1">
          <a
            href={project.link}
            className="project-hover-title"
            onClick={onNavigate}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            <h3 id={`${id}-name`}>{project.name}</h3>
            <IconArrowUpRight className="size-3" aria-hidden="true" />
            {project.linkDomain ? <span className="text-sm font-normal text-muted-foreground">{project.linkDomain}</span> : null}
            {external ? <span className="sr-only">(opens in new tab)</span> : null}
          </a>
          <div className="project-carousel-controls">
            <button type="button" onClick={() => scroll(-1)} aria-label="Previous preview"><IconChevronLeft className="size-3" aria-hidden="true" /></button>
            <button type="button" onClick={() => scroll(1)} aria-label="Next preview"><IconChevronRight className="size-3" aria-hidden="true" /></button>
          </div>
        </div>
        <p id={`${id}-description`}>{project.description}</p>
      </div>
    </div>
  );
}
