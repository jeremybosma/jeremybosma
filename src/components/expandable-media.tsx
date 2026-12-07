import * as Lightbox from "@ramka/react/lightbox";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PATHNAME_SYNC_EVENT } from "@/lib/pathname-sync";

const ITEM_ID = "media";
const ITEM_IDS = [ITEM_ID];
const expandedClassName = "block max-h-[85dvh] w-auto max-w-[90vw] object-contain";

type VideoSource = { src: string; type: string };

type ExpandableMediaBase = {
  src: string;
  className?: string;
  thumbnailClassName?: string;
};

type ExpandableImageProps = ExpandableMediaBase & {
  type?: "image";
  alt: string;
  width?: number;
  height?: number;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
};

type ExpandableVideoProps = ExpandableMediaBase & {
  type: "video";
  alt?: string;
  poster?: string;
  sources?: VideoSource[];
  autoPlayThumbnail?: boolean;
};

export type ExpandableMediaProps = ExpandableImageProps | ExpandableVideoProps;

function VideoSources({ src, sources }: { src: string; sources?: VideoSource[] }) {
  return (
    <>
      {sources?.map((source) => (
        <source key={source.src} src={source.src} type={source.type || undefined} />
      ))}
      {!sources?.some((source) => source.src === src) ? <source src={src} /> : null}
    </>
  );
}

function stopVideo(video: HTMLVideoElement | null) {
  if (!video) return;
  video.pause();
  video.muted = true;
}

function ThumbnailVideo({
  src,
  sources,
  poster,
  paused,
}: Pick<ExpandableVideoProps, "src" | "sources" | "poster"> & { paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;

    if (paused) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [paused, src, sources]);

  return (
    <video
      ref={ref}
      className="absolute inset-0 size-full object-cover"
      poster={poster}
      playsInline
      loop
      muted
      preload="metadata"
      tabIndex={-1}
      aria-hidden
    >
      <VideoSources src={src} sources={sources} />
    </video>
  );
}

export function ExpandableMedia(props: ExpandableMediaProps) {
  const { src, className = "", thumbnailClassName = "" } = props;
  const videoProps = props.type === "video" ? props : undefined;
  const imageProps = props.type !== "video" ? props : undefined;
  const isVideo = videoProps !== undefined || /\.(mp4|webm|mov)(\?|$)/i.test(src);
  const label = props.alt || (isVideo ? "Video" : "Image");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [detached, setDetached] = useState(false);

  useEffect(() => {
    function disposeAfterPageSwap() {
      if (triggerRef.current?.isConnected) return;
      window.removeEventListener(PATHNAME_SYNC_EVENT, disposeAfterPageSwap);
      stopVideo(videoRef.current);
      flushSync(() => setDetached(true));
    }

    window.addEventListener(PATHNAME_SYNC_EVENT, disposeAfterPageSwap);
    return () => window.removeEventListener(PATHNAME_SYNC_EVENT, disposeAfterPageSwap);
  }, []);

  if (detached) return null;

  return (
    <Lightbox.Root
      itemIds={ITEM_IDS}
      onOpenChangeComplete={isVideo ? (open) => {
        const video = videoRef.current;
        if (!open || !video) return;
        video.muted = false;
        void video.play().catch(() => {
          if (!video.isConnected || video.muted) return;
          video.muted = true;
          void video.play().catch(() => {});
        });
      } : undefined}
      onBeforeClose={isVideo ? () => stopVideo(videoRef.current) : undefined}
    >
      <Lightbox.Trigger
        ref={triggerRef}
        itemId={ITEM_ID}
        className={`expandable-media-trigger block cursor-zoom-in border-0 bg-transparent p-0 text-left ${className}`}
        aria-label={`View ${label} fullscreen`}
      >
        {({ imageRef, morphRef, open }) => isVideo ? (
          <span ref={morphRef} className={`relative block overflow-hidden rounded-lg ${thumbnailClassName}`}>
            {videoProps?.autoPlayThumbnail ? (
              <ThumbnailVideo src={src} sources={videoProps.sources} poster={videoProps.poster} paused={open} />
            ) : videoProps?.poster ? (
              <img ref={imageRef} src={videoProps.poster} alt="" className="w-full rounded-lg" draggable={false} />
            ) : (
              <video className="w-full rounded-lg" playsInline muted preload="metadata" tabIndex={-1} aria-hidden>
                <VideoSources src={src} sources={videoProps?.sources} />
              </video>
            )}
          </span>
        ) : (
          <img
            ref={(image) => {
              imageRef(image);
              morphRef(image);
            }}
            loading={imageProps?.loading}
            src={src}
            alt={props.alt}
            className={thumbnailClassName}
            width={imageProps?.width}
            height={imageProps?.height}
            fetchPriority={imageProps?.fetchPriority}
            draggable={false}
          />
        )}
      </Lightbox.Trigger>
      <Lightbox.Portal>
        <Lightbox.Backdrop className="fixed inset-0 z-50 bg-black/75" />
        <Lightbox.Content
          aria-label={label}
          className="expandable-media-viewer fixed inset-0 z-50 grid cursor-zoom-out place-items-center outline-none"
          pullToClose={false}
        >
          <Lightbox.Item index={0} itemId={ITEM_ID} aria-label={label} style={{ width: "auto", height: "auto" }}>
            {({ imageRef, morphRef }) => isVideo ? (
              <video
                ref={(video) => {
                  videoRef.current = video;
                  morphRef(video);
                }}
                className={expandedClassName}
                aria-label={label}
                poster={videoProps?.poster}
                playsInline
                loop
                muted
              >
                <VideoSources src={src} sources={videoProps?.sources} />
              </video>
            ) : (
              <img ref={imageRef} src={src} alt={props.alt} className={expandedClassName} draggable={false} />
            )}
          </Lightbox.Item>
        </Lightbox.Content>
      </Lightbox.Portal>
    </Lightbox.Root>
  );
}
