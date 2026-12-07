import React from "react";
import { flushSync } from "react-dom";
import * as Lightbox from "@ramka/react/lightbox";
import { useLightboxContext } from "@ramka/react";
import type { GalleryHighlight, GalleryMedia } from "@/lib/gallery-highlights";
import { IconPlayFill, IconSpeakerSlashFill } from "@/lib/symbols-react";

type GalleryImage = GalleryMedia;

/** Legacy flat gallery (used until `bun run sync:instagram` populates highlights). */
const legacyImages: GalleryImage[] = [
    { src: "/gallery/rotterdam.jpeg", alt: "Rotterdam" },
    { src: "/gallery/fit2.jpeg", alt: "fitpic" },
    { src: "/gallery/boat.jpeg", alt: "Boat" },
    { src: "/gallery/france3.jpeg", alt: "Working from the car" },
    { src: "/gallery/fit.jpeg", alt: "fitflick" },
    { src: "/gallery/polaroid.jpeg", alt: "Polaroid" },
    { src: "/gallery/flowers.jpeg", alt: "Mother's day" },
    { src: "/gallery/conference.jpeg", alt: "Conference ✝" },
    { src: "/gallery/yacht.jpeg", alt: "Yacht" },
    { src: "/gallery/dusseldorf.jpeg", alt: "Düsseldorf" },
    { src: "/gallery/paper.jpeg", alt: "@jeremyssupply" },
    { src: "/gallery/france2.jpeg", alt: "Working from Céreste" },
    { src: "/gallery/goodeats.jpeg", alt: "Steak is my favorite" },
    { src: "/gallery/bag.jpeg", alt: "Bag" },
    { src: "/gallery/groningen.jpeg", alt: "Groningen Central 2025" },
    { src: "/gallery/rip200.jpeg", alt: "RIP $200" },
    { src: "/gallery/france.jpeg", alt: "Céreste" },
    { src: "/gallery/doweevernotwork.jpeg", alt: "College" },
    { src: "/gallery/kaufland.jpeg", alt: "fitpic" },
    { src: "/gallery/code.jpeg", alt: "Programming" },
    { src: "/gallery/bijenkorf.jpeg", alt: "Bijenkorf" },
    { src: "/gallery/boat2.jpeg", alt: "Boat" },
    { src: "/gallery/bottles.jpeg", alt: "Bottles" },
    { src: "/gallery/breakfast.jpeg", alt: "Breakfast" },
    { src: "/gallery/business.jpeg", alt: "Business" },
    { src: "/gallery/cafe.jpeg", alt: "Cafe" },
    { src: "/gallery/cappucino.jpeg", alt: "Cappuccino" },
    { src: "/gallery/celcius.jpeg", alt: "Celsius" },
    { src: "/gallery/diploma.jpeg", alt: "Diploma" },
    { src: "/gallery/f1.jpeg", alt: "F1" },
    { src: "/gallery/fit3.jpeg", alt: "fitpic" },
    { src: "/gallery/freshtaper.jpeg", alt: "Fresh taper" },
    { src: "/gallery/fuelingyacht.jpeg", alt: "Fueling yacht" },
    { src: "/gallery/gym.jpeg", alt: "Gym" },
    { src: "/gallery/jesussaves.jpeg", alt: "Jesus saves" },
    { src: "/gallery/mediamarkt.jpeg", alt: "MediaMarkt" },
    { src: "/gallery/taper2.jpeg", alt: "Taper" },
    { src: "/gallery/mirror.jpeg", alt: "Mirror" },
    { src: "/gallery/mirror2.jpeg", alt: "Mirror" },
    { src: "/gallery/redbullfrance.jpeg", alt: "Red Bull France" },
    { src: "/gallery/rotterdam2.jpeg", alt: "Rotterdam" },
    { src: "/gallery/setup.jpeg", alt: "Setup" },
    { src: "/gallery/student.jpeg", alt: "Student" },
    { src: "/gallery/vlog.jpeg", alt: "Vlog" },
    { src: "/gallery/wave.jpeg", alt: "Wave" },
    { src: "/gallery/yacht2.jpeg", alt: "Yacht" },
    { src: "/gallery/yacht3.jpeg", alt: "Yacht" },
];

const supportsViewTransition =
    typeof document !== "undefined" && "startViewTransition" in document;

const GALLERY_EXPAND_VT_HTML_CLASS = "gallery-expand-vt";

/** Instagram highlight videos are 9:16 stories (716–720 × 1274–1280). */
const STORY_VIDEO_WIDTH = 720;
const STORY_VIDEO_HEIGHT = 1280;

/** Slides skipped past faster than this never start a video download. */
const VIDEO_ATTACH_DELAY_MS = 150;

const PREVIEW_SLOTS = [
    {
        position:
            "left-[8%] top-1/2 -translate-y-1/2 -rotate-[10deg] group-hover/preview:-translate-x-2 group-hover/preview:-rotate-[16deg]",
    },
    {
        position:
            "right-[8%] top-1/2 -translate-y-1/2 rotate-[10deg] group-hover/preview:translate-x-2 group-hover/preview:rotate-[16deg]",
    },
    {
        position:
            "left-1/2 top-[10%] -translate-x-1/2 -rotate-[4deg] group-hover/preview:-translate-y-2 group-hover/preview:-rotate-[10deg]",
    },
] as const;

const GRID_COLS =
    "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6";

function hashString(value: string): number {
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
        hash = (hash * 31 + value.charCodeAt(i)) | 0;
    }
    return hash;
}

function pickPreviewIndices(images: GalleryMedia[], highlightId: string, count = 3): number[] {
    const indexed = images.map((img, index) => ({ img, index }));
    if (indexed.length <= count) {
        return indexed.map(({ index }) => index);
    }
    return [...indexed]
        .sort(
            (a, b) =>
                hashString(`${highlightId}:${a.img.src}`) - hashString(`${highlightId}:${b.img.src}`)
        )
        .slice(0, count)
        .map(({ index }) => index);
}

function mediaVtName(highlightId: string, index: number): string {
    const safeId = highlightId.replace(/[^a-zA-Z0-9-]/g, "") || "hl";
    return `gallery-item-${safeId}-${index}`;
}

function isVideoMedia(img: GalleryImage): boolean {
    return img.type === "video" || img.src.endsWith(".mp4");
}

function mediaPosterSrc(img: GalleryImage, fallbackCover?: string): string {
    if (img.poster) return img.poster;
    if (!isVideoMedia(img)) return img.src;
    return fallbackCover ?? img.src;
}

function mediaTransitionStyle(
    name: string | undefined
): React.CSSProperties | undefined {
    if (!name) return undefined;
    return { viewTransitionName: name };
}

function runExpandViewTransition(update: () => void) {
    if (!supportsViewTransition) {
        update();
        return;
    }

    const root = document.documentElement;
    root.classList.add(GALLERY_EXPAND_VT_HTML_CLASS);
    const transition = document.startViewTransition(() => {
        flushSync(update);
    });
    void transition.finished.finally(() => {
        root.classList.remove(GALLERY_EXPAND_VT_HTML_CLASS);
    });
}

type ViewerItem = {
    id: string;
    media: GalleryImage;
    poster: string;
};

type GalleryPageProps = {
    highlights?: GalleryHighlight[];
};

/** Static tile for collapsed fan: no playback or sound controls. */
function PreviewMedia({
    img,
    className = "",
    fallbackCover,
}: {
    img: GalleryImage;
    className?: string;
    fallbackCover?: string;
}) {
    return (
        <img
            src={mediaPosterSrc(img, fallbackCover)}
            alt=""
            className={`pointer-events-none h-full w-full object-cover ${className}`}
            loading="lazy"
            aria-hidden
        />
    );
}

function MediaCell({
    item,
    expandTransitionName,
    className = "",
}: {
    item: ViewerItem;
    expandTransitionName?: string;
    className?: string;
}) {
    const isVideo = isVideoMedia(item.media);

    return (
        <Lightbox.Trigger
            itemId={item.id}
            crossfade={isVideo ? "close" : undefined}
            className="block w-full cursor-zoom-in text-left"
            aria-label={`View ${item.media.alt} fullscreen`}
            style={mediaTransitionStyle(expandTransitionName)}
        >
            {({ imageRef, morphRef }) => (
                <div
                    ref={morphRef}
                    className={`relative w-full aspect-[9/16] overflow-hidden rounded-md bg-secondary/60 ${className}`}
                >
                    <img
                        ref={imageRef}
                        src={item.poster}
                        alt={item.media.alt}
                        className="h-full w-full object-cover"
                        draggable={false}
                    />
                </div>
            )}
        </Lightbox.Trigger>
    );
}

function CollapsedHighlightCard({
    highlight,
    isActive,
    previewIndices,
    onToggle,
}: {
    highlight: GalleryHighlight;
    isActive: boolean;
    previewIndices: number[];
    onToggle: () => void;
}) {
    const showPreviews = !isActive;

    return (
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={isActive}
            className={`group/preview relative mx-auto flex w-full max-w-[220px] flex-col items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                isActive ? "ring-2 ring-foreground/20 ring-offset-2 ring-offset-background" : ""
            }`}
        >
            <div className="relative h-[200px] w-full pointer-events-none">
                {showPreviews
                    ? previewIndices.map((imageIndex, slotIndex) => {
                          const img = highlight.images[imageIndex];
                          const slot = PREVIEW_SLOTS[slotIndex];
                          if (!img || !slot) return null;
                          return (
                              <div
                                  key={img.src}
                                  className={`absolute w-[38%] aspect-[9/16] overflow-hidden rounded-lg bg-secondary/60 shadow-md transition-transform duration-300 ease-out ${slot.position}`}
                                  style={mediaTransitionStyle(
                                      mediaVtName(highlight.id, imageIndex)
                                  )}
                              >
                                  <PreviewMedia img={img} fallbackCover={highlight.cover} />
                              </div>
                          );
                      })
                    : null}
                <div
                    className="absolute left-1/2 top-1/2 z-10 size-[88px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border-2 border-background bg-secondary shadow-lg ring-1 ring-border/40 transition-transform duration-300 group-hover/preview:scale-[1.03]"
                    style={mediaTransitionStyle(
                        `gallery-cover-${highlight.id.replace(/[^a-zA-Z0-9-]/g, "") || "hl"}`
                    )}
                >
                    <img
                        src={highlight.cover}
                        alt=""
                        className="h-full w-full object-cover"
                        width={88}
                        height={88}
                    />
                </div>
            </div>
            <span className="text-[12px] leading-tight text-muted-foreground transition-colors group-hover/preview:text-foreground">
                {highlight.title}
            </span>
        </button>
    );
}

function ExpandedHighlightGrid({
    highlight,
    items,
    previewIndices,
}: {
    highlight: GalleryHighlight;
    items: ViewerItem[];
    previewIndices: number[];
}) {
    const previewSet = new Set(previewIndices);

    return (
        <div className={`grid ${GRID_COLS} gap-2 sm:gap-3`}>
            {items.map((item, index) => {
                const isPreview = previewSet.has(index);
                return (
                    <div
                        key={item.id}
                        className={isPreview ? "contents" : "opacity-0 animate-[gallery-fade-in_0.45s_ease-out_forwards]"}
                        style={
                            isPreview ? undefined : { animationDelay: `${Math.min(index, 12) * 25}ms` }
                        }
                    >
                        <MediaCell
                            item={item}
                            expandTransitionName={
                                isPreview ? mediaVtName(highlight.id, index) : undefined
                            }
                        />
                    </div>
                );
            })}
        </div>
    );
}

function pauseVideosIn(scope: ParentNode) {
    for (const video of scope.querySelectorAll("video")) {
        video.pause();
        video.muted = true;
    }
}

function isNotAllowed(error: unknown): boolean {
    return error instanceof DOMException && error.name === "NotAllowedError";
}

function VideoFrame({ item, children }: { item: ViewerItem; children: React.ReactNode }) {
    return (
        <div className="relative h-full w-full [container-type:size]">
            <Lightbox.Media
                width={STORY_VIDEO_WIDTH}
                height={STORY_VIDEO_HEIGHT}
                className="relative m-auto bg-black bg-cover bg-center"
                style={{ backgroundImage: `url("${item.poster}")` }}
            >
                {children}
            </Lightbox.Media>
        </div>
    );
}

/** Neighbouring video slides and peeks: poster only, no media element to fetch or play. */
function ViewerPoster({ item }: { item: ViewerItem }) {
    return (
        <VideoFrame item={item}>
            <img
                src={item.poster}
                alt={item.media.alt}
                className="object-cover"
                decoding="async"
                draggable={false}
            />
        </VideoFrame>
    );
}

/**
 * Mounted only for the active slide. Plays once the open motion has settled,
 * so sound never starts ahead of the visible viewer, and releases its
 * download on unmount. Falls back to muted playback (then to a play button)
 * when the browser blocks autoplay.
 */
function ViewerVideo({
    item,
    playbackReady,
    sound,
    onSoundBlocked,
    onSoundEnabled,
}: {
    item: ViewerItem;
    playbackReady: boolean;
    sound: boolean;
    onSoundBlocked: () => void;
    onSoundEnabled: () => void;
}) {
    const { open, dialogElementRef } = useLightboxContext();
    const ref = React.useRef<HTMLVideoElement>(null);
    const [pulling, setPulling] = React.useState(false);
    const [playBlocked, setPlayBlocked] = React.useState(false);
    const [attached, setAttached] = React.useState(false);
    const shouldPlay = open && playbackReady && attached && !pulling;

    React.useEffect(() => {
        const content = dialogElementRef.current;
        if (!content) return;
        const sync = () =>
            setPulling(
                content.hasAttribute("data-pulling") ||
                    content.hasAttribute("data-pull-dismissing")
            );
        const observer = new MutationObserver(sync);
        observer.observe(content, {
            attributes: true,
            attributeFilter: ["data-pulling", "data-pull-dismissing"],
        });
        return () => observer.disconnect();
    }, [dialogElementRef]);

    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const timer = window.setTimeout(() => {
            el.src = item.media.src;
            setAttached(true);
        }, VIDEO_ATTACH_DELAY_MS);
        return () => {
            window.clearTimeout(timer);
            if (!el.hasAttribute("src")) return;
            el.pause();
            el.removeAttribute("src");
            el.load();
        };
    }, [item.media.src]);

    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;

        if (!shouldPlay) {
            el.pause();
            return;
        }

        let cancelled = false;
        el.muted = !sound;
        el.play().then(
            () => {
                if (!cancelled) setPlayBlocked(false);
            },
            (error: unknown) => {
                if (cancelled || !isNotAllowed(error)) return;
                if (!el.muted) {
                    onSoundBlocked();
                    return;
                }
                setPlayBlocked(true);
            }
        );

        return () => {
            cancelled = true;
        };
    }, [shouldPlay, sound, onSoundBlocked]);

    const playFromGesture = (withSound: boolean) => {
        const el = ref.current;
        if (!el) return;
        el.muted = !withSound;
        void el.play().then(() => setPlayBlocked(false), () => {});
        if (withSound) onSoundEnabled();
    };

    const showSoundButton = shouldPlay && !sound && !playBlocked;

    return (
        <VideoFrame item={item}>
            <video
                ref={ref}
                poster={item.poster}
                aria-label={item.media.alt}
                className="object-cover"
                playsInline
                loop
                muted
                preload="auto"
                onClick={(e) => {
                    const el = e.currentTarget;
                    if (el.paused) playFromGesture(sound);
                    else el.pause();
                }}
            />
            {playBlocked ? (
                <button
                    type="button"
                    onClick={() => playFromGesture(true)}
                    className="absolute left-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm outline-none focus-visible:ring-2 focus-visible:ring-white"
                    aria-label="Play video"
                >
                    <IconPlayFill className="size-5" fill="currentColor" aria-hidden />
                </button>
            ) : null}
            {showSoundButton ? (
                <button
                    type="button"
                    onClick={() => playFromGesture(true)}
                    className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-[13px] text-white backdrop-blur-sm outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                    <IconSpeakerSlashFill className="size-3.5" fill="currentColor" aria-hidden />
                    Tap for sound
                </button>
            ) : null}
        </VideoFrame>
    );
}

/** Scroll-linked filmstrip docked in the slides scroller, so swipes over it move the rail. */
const ViewerFilmstrip = React.memo(function ViewerFilmstrip({
    items,
    label,
}: {
    items: ViewerItem[];
    label: string;
}) {
    return (
        <div className="gallery-viewer-strip-dock">
            <Lightbox.ThumbnailStrip className="gallery-viewer-strip">
                <Lightbox.ThumbnailStripTrack
                    aria-label={`${label} thumbnails`}
                    className="gallery-viewer-strip-track"
                >
                    {items.map((item, index) => (
                        <Lightbox.Thumbnail
                            key={item.id}
                            index={index}
                            aria-label={`${isVideoMedia(item.media) ? "Video" : "Photo"} ${index + 1} of ${items.length}`}
                            className="gallery-viewer-thumb"
                        >
                            <img
                                src={item.poster}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                            />
                        </Lightbox.Thumbnail>
                    ))}
                </Lightbox.ThumbnailStripTrack>
                <span aria-hidden className="gallery-viewer-strip-ring" />
            </Lightbox.ThumbnailStrip>
        </div>
    );
});

function ViewerSlides({
    items,
    label,
    playbackReady,
    sound,
    onSoundBlocked,
    onSoundEnabled,
}: {
    items: ViewerItem[];
    label: string;
    playbackReady: boolean;
    sound: boolean;
    onSoundBlocked: () => void;
    onSoundEnabled: () => void;
}) {
    const { setOpen, navigate } = useLightboxContext();
    const rail = items.length > 1;

    return (
        <Lightbox.Slides
            aria-label={label}
            aria-roledescription="carousel"
            preload={2}
            className="gallery-viewer-slides h-full w-full"
            onClick={(e) => {
                const target = e.target as Element;
                if (target.closest("button, [data-ramka-thumbnail-strip]")) return;
                if (target.closest("[data-ramka-media]")) return;
                const peek = target
                    .closest("[data-ramka-slide]")
                    ?.querySelector<HTMLElement>("[data-ramka-item]:not([data-active])");
                const peekMedia = peek?.querySelector("[data-ramka-media]")?.getBoundingClientRect();
                if (
                    peek &&
                    peekMedia &&
                    e.clientX >= peekMedia.left &&
                    e.clientX <= peekMedia.right &&
                    e.clientY >= peekMedia.top &&
                    e.clientY <= peekMedia.bottom
                ) {
                    navigate(Number(peek.dataset.index), "button");
                    return;
                }
                setOpen(false);
            }}
        >
            {rail ? <ViewerFilmstrip items={items} label={label} /> : null}
            {items.map((item, index) => (
                <Lightbox.Slide key={item.id} className="gallery-viewer-slide">
                    <Lightbox.Item
                        index={index}
                        itemId={item.id}
                        aria-roledescription="slide"
                        aria-label={rail ? undefined : `${index + 1} of ${items.length}`}
                        className="gallery-viewer-item h-full w-full"
                    >
                        {({ active }) =>
                            !isVideoMedia(item.media) ? (
                                <Lightbox.Zoom>
                                    <Lightbox.Media className="m-auto">
                                        <img
                                            src={item.media.src}
                                            alt={item.media.alt}
                                            className="object-contain"
                                            draggable={false}
                                        />
                                    </Lightbox.Media>
                                </Lightbox.Zoom>
                            ) : active ? (
                                <ViewerVideo
                                    item={item}
                                    playbackReady={playbackReady}
                                    sound={sound}
                                    onSoundBlocked={onSoundBlocked}
                                    onSoundEnabled={onSoundEnabled}
                                />
                            ) : (
                                <ViewerPoster item={item} />
                            )
                        }
                    </Lightbox.Item>
                </Lightbox.Slide>
            ))}
        </Lightbox.Slides>
    );
}

function toggleActiveVideo(content: HTMLElement) {
    const video = content.querySelector<HTMLVideoElement>(
        "[data-ramka-item][data-active] video"
    );
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
}

export default function GalleryPage({ highlights = [] }: GalleryPageProps) {
    const useHighlights = highlights.length > 0;

    const [expandedHighlightId, setExpandedHighlightId] = React.useState<string | null>(null);
    const [playbackReady, setPlaybackReady] = React.useState(false);
    const [sound, setSound] = React.useState(true);
    const [viewer] = React.useState(() => Lightbox.createHandle());
    const viewerEngagedRef = React.useRef(false);

    const previewIndicesByHighlight = React.useMemo(() => {
        const map = new Map<string, number[]>();
        for (const highlight of highlights) {
            map.set(
                highlight.id,
                pickPreviewIndices(highlight.images, highlight.id)
            );
        }
        return map;
    }, [highlights]);

    const expandedHighlight = highlights.find((h) => h.id === expandedHighlightId) ?? null;

    const viewerItems = React.useMemo<ViewerItem[]>(() => {
        if (!useHighlights) {
            return legacyImages.map((media, index) => ({
                id: `legacy:${index}`,
                media,
                poster: media.src,
            }));
        }
        if (!expandedHighlight) return [];
        return expandedHighlight.images.map((media, index) => ({
            id: `${expandedHighlight.id}:${index}`,
            media,
            poster: mediaPosterSrc(media, expandedHighlight.cover),
        }));
    }, [useHighlights, expandedHighlight]);

    const viewerLabel = expandedHighlight?.title ?? "Gallery";

    const toggleHighlight = React.useCallback((highlightId: string) => {
        const next = expandedHighlightId === highlightId ? null : highlightId;
        runExpandViewTransition(() => setExpandedHighlightId(next));
    }, [expandedHighlightId]);

    const handleSoundBlocked = React.useCallback(() => setSound(false), []);
    const handleSoundEnabled = React.useCallback(() => setSound(true), []);

    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape" || e.defaultPrevented) return;
            if (viewerEngagedRef.current) {
                const target = e.target as Element | null;
                if (!target?.closest?.("[data-ramka-content]")) viewer.close();
                return;
            }
            if (expandedHighlightId) {
                runExpandViewTransition(() => setExpandedHighlightId(null));
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [expandedHighlightId, viewer]);

    return (
        <Lightbox.Root
            handle={viewer}
            loop={viewerItems.length > 1}
            scrollTriggerIntoView={[
                { type: "onChange", behavior: "instant" },
                { type: "onOpenComplete", behavior: "instant" },
            ]}
            onOpenChange={(open) => {
                if (open) viewerEngagedRef.current = true;
                setPlaybackReady(false);
            }}
            onOpenChangeComplete={(open) => {
                viewerEngagedRef.current = open;
                setPlaybackReady(open);
            }}
            onBeforeClose={({ destination }) => {
                pauseVideosIn(
                    destination?.closest("[data-ramka-content]") ?? document
                );
            }}
        >
            <section className="page-panel-vt text-[17px] flex flex-col gap-8">
                {useHighlights ? (
                    <>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                            {highlights.map((highlight) => (
                                <CollapsedHighlightCard
                                    key={highlight.instagramId ?? highlight.id}
                                    highlight={highlight}
                                    isActive={expandedHighlightId === highlight.id}
                                    previewIndices={
                                        previewIndicesByHighlight.get(highlight.id) ?? []
                                    }
                                    onToggle={() => toggleHighlight(highlight.id)}
                                />
                            ))}
                        </div>

                        {expandedHighlight ? (
                            <div className="w-full">
                                <ExpandedHighlightGrid
                                    highlight={expandedHighlight}
                                    items={viewerItems}
                                    previewIndices={
                                        previewIndicesByHighlight.get(expandedHighlight.id) ?? []
                                    }
                                />
                            </div>
                        ) : null}
                    </>
                ) : (
                    <div className={`grid ${GRID_COLS} gap-2 sm:gap-3`}>
                        {viewerItems.map((item) => (
                            <MediaCell key={item.id} item={item} />
                        ))}
                    </div>
                )}
            </section>

            <Lightbox.Portal>
                <Lightbox.Backdrop className="gallery-viewer-backdrop" />
                <Lightbox.Content
                    aria-label={viewerLabel}
                    className="gallery-viewer-content"
                    data-rail={viewerItems.length > 1 ? "" : undefined}
                    onKeyDown={(e) => {
                        if (e.key !== " " && e.key !== "k") return;
                        if ((e.target as Element).closest("button")) return;
                        e.preventDefault();
                        toggleActiveVideo(e.currentTarget);
                    }}
                >
                    <ViewerSlides
                        items={viewerItems}
                        label={viewerLabel}
                        playbackReady={playbackReady}
                        sound={sound}
                        onSoundBlocked={handleSoundBlocked}
                        onSoundEnabled={handleSoundEnabled}
                    />
                </Lightbox.Content>
            </Lightbox.Portal>
        </Lightbox.Root>
    );
}
