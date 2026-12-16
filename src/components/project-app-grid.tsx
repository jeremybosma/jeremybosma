import { useLightboxContext } from "@ramka/react";
import * as Lightbox from "@ramka/react/lightbox";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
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
  const viewerSettling = useRef(false);

  function cancelClose() {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function scheduleClose() {
    cancelClose();
    const viewing = () => viewerSettling.current || !!card.current?.querySelector("[data-ramka-portal]");
    if (viewing()) return;
    closeTimer.current = setTimeout(() => {
      if (viewing() || trigger.current?.matches(":focus-visible") || card.current?.querySelector(":focus-visible")) return;
      onOpenChange(false);
    }, 180);
  }

  useEffect(() => () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
  }, []);

  function settleAfterViewer() {
    viewerSettling.current = true;
    document.addEventListener("pointermove", (event) => {
      viewerSettling.current = false;
      if (event.pointerType === "mouse" && !trigger.current?.matches(":hover") && !card.current?.matches(":hover")) scheduleClose();
    }, { once: true });
  }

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
      if (event.key !== "Escape" || event.defaultPrevented) return;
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
    if (event.target instanceof Element && event.target.closest("[data-ramka-portal]")) return;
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
        if (event.key !== "Tab" || (event.target as Element).closest("[data-ramka-portal]")) return;
        const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a, button:not([tabindex='-1'])"));
        const index = stops.indexOf(event.target as HTMLElement);
        const next = event.shiftKey ? stops[index - 1] ?? trigger.current : stops[index + 1];
        if (!next) return;
        event.preventDefault();
        next.focus({ preventScroll: true });
      }}
    >
      <ProjectPreview project={project} id={id} onNavigate={() => onOpenChange(false)} onViewerClose={settleAfterViewer} />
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

const VIEWER_GEOMETRY = {
  "--slide-size": "min(calc(100cqw - 2 * var(--viewer-inline)), calc((100cqh - var(--viewer-top) - var(--viewer-bottom)) * 1.6))",
  "--slide-spacer": "calc((100cqw - var(--slide-size)) / 2 - var(--viewer-gap))",
} as React.CSSProperties;

function ProjectPreview({ project, id, onNavigate, onViewerClose }: {
  project: ProjectApp;
  id: string;
  onNavigate: () => void;
  onViewerClose: () => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const external = project.link.startsWith("https://");
  const shots = project.previews.map(({ src, alt }, index) => ({ src, alt: alt ?? `${project.name} preview ${index + 1}` }));

  const showHost = useCallback((node: HTMLDivElement | null) => {
    if (!node || !host?.showPopover) return;
    if (!host.matches(":popover-open")) host.showPopover();
    return () => host.hidePopover();
  }, [host]);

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
    <Lightbox.Root
      itemIds={shots.map(({ src }) => src)}
      onOpenChange={(open) => {
        if (!open) onViewerClose();
      }}
      scrollTriggerIntoView={[
        { type: "onChange", behavior: "instant", inline: "center" },
        { type: "onOpenComplete", behavior: "instant", inline: "center" },
      ]}
    >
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
          onScroll={(event) => setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
        >
          {shots.map(({ src, alt }, index) => (
            <Lightbox.Trigger
              key={src}
              itemId={src}
              className="project-preview-shot"
              tabIndex={index === current ? 0 : -1}
              aria-label={`View ${alt} fullscreen`}
            >
              {({ imageRef }) => (
                <img ref={imageRef} src={src} alt={alt} width={320} height={200} draggable={false} />
              )}
            </Lightbox.Trigger>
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
      <div ref={setHost} popover="manual" className="project-lightbox-host" />
      {host ? (
        <Lightbox.Portal ref={showHost} container={host}>
          <Lightbox.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md opacity-0 transition-opacity duration-[var(--lightbox-pull-snap-duration,var(--lightbox-vt-duration,360ms))] ease-out data-[open]:opacity-[calc(1_-_var(--lightbox-pull-progress,0)_*_0.6)] starting:data-[open]:opacity-0 data-[pulling]:transition-none" />
          <Lightbox.Content
            aria-label={`${project.name} screenshots`}
            className="group fixed inset-0 z-50 flex flex-col overscroll-contain opacity-0 outline-none transition-opacity duration-[var(--lightbox-vt-duration,360ms)] ease-out data-[open]:opacity-100 starting:data-[open]:opacity-0 [--viewer-bottom:calc(var(--viewer-thumb)_+_2.5rem_+_env(safe-area-inset-bottom,0px))] [--viewer-gap:0.75rem] [--viewer-inline:2rem] [--viewer-thumb:3.5rem] [--viewer-top:1.5rem] md:[--viewer-gap:1.25rem] md:[--viewer-thumb:4rem] md:[--viewer-top:3rem]"
          >
            <Lightbox.Close
              aria-label="Close"
              className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-black/60 px-3 py-1.5 text-[13px] text-white opacity-0 outline-none backdrop-blur-sm focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white"
            >
              Close
            </Lightbox.Close>
            <ViewerSlides shots={shots} name={project.name} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[calc(1rem_+_env(safe-area-inset-bottom,0px))] transition-opacity duration-200 group-data-[zoomed]:opacity-0">
              <Lightbox.ThumbnailStrip className="pointer-events-auto relative w-full max-w-[36rem] py-[0.3125rem] [mask-image:linear-gradient(to_right,transparent,#000_2rem,#000_calc(100%_-_2rem),transparent)] group-data-[zoomed]:pointer-events-none">
                <Lightbox.ThumbnailStripTrack aria-label={`${project.name} screenshot thumbnails`} className="flex w-max items-center gap-2">
                  {shots.map(({ src, alt }, index) => (
                    <Lightbox.Thumbnail
                      key={src}
                      index={index}
                      aria-label={`Show ${alt}`}
                      className="relative block size-(--viewer-thumb) shrink-0 cursor-pointer overflow-hidden rounded-md bg-secondary outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <img src={src} alt="" className="pointer-events-none size-full object-cover" draggable={false} />
                    </Lightbox.Thumbnail>
                  ))}
                </Lightbox.ThumbnailStripTrack>
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-1/2 size-[calc(var(--viewer-thumb)_+_10px)] -translate-x-1/2 -translate-y-1/2 rounded-[0.625rem] border-2 border-white"
                />
              </Lightbox.ThumbnailStrip>
            </div>
          </Lightbox.Content>
        </Lightbox.Portal>
      ) : null}
    </Lightbox.Root>
  );
}

function ViewerSlides({ shots, name }: { shots: { src: string; alt: string }[]; name: string }) {
  const { activeIndex, setOpen, navigate } = useLightboxContext();

  return (
    <Lightbox.Slides
      aria-label={`${name} screenshots`}
      aria-roledescription="carousel"
      className="min-h-0 flex-1 gap-(--viewer-gap) [scrollbar-width:none] before:flex-[0_0_var(--slide-spacer)] before:content-[''] after:flex-[0_0_var(--slide-spacer)] after:content-[''] [&::-webkit-scrollbar]:hidden"
      style={VIEWER_GEOMETRY}
      onClick={(event) => {
        const target = event.target as Element;
        const slide = target.closest("[data-ramka-slide]");
        const index = slide ? Array.from(event.currentTarget.children).indexOf(slide) : -1;
        if (slide && index >= 0 && index !== activeIndex) {
          const box = slide.querySelector("[data-ramka-media]")?.getBoundingClientRect();
          if (!box || (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom)) {
            navigate(index, "button");
            return;
          }
        }
        if (!target.closest("[data-ramka-media], button")) setOpen(false);
      }}
    >
      {shots.map(({ src, alt }, index) => (
        <Lightbox.Slide key={src} className="h-full min-w-0 flex-[0_0_var(--slide-size)] pt-(--viewer-top) pb-(--viewer-bottom)">
          <Lightbox.Item
            index={index}
            itemId={src}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${shots.length}`}
            className="h-full w-full cursor-pointer data-[active]:cursor-default"
          >
            <Lightbox.Zoom>
              <Lightbox.Media className="m-auto">
                <img src={src} alt={alt} className="object-contain" draggable={false} />
              </Lightbox.Media>
            </Lightbox.Zoom>
          </Lightbox.Item>
        </Lightbox.Slide>
      ))}
    </Lightbox.Slides>
  );
}
