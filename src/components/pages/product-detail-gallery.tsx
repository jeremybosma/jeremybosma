import type React from "react";
import { useLightboxContext } from "@ramka/react";
import * as Lightbox from "@ramka/react/lightbox";
import { supplyImageVtName } from "@/lib/page-view-transition";
import type { PrintifyImage } from "@/lib/printify";
import type { ProductDetailData } from "@/lib/use-product-detail";
import { useProductDetailStore } from "@/lib/use-product-detail";

const POSITION_LABELS: Record<string, string> = {
  front: "front view",
  back: "back view",
  neck: "neck print",
};

const SLIDES_GEOMETRY = {
  "--slide-size":
    "min(calc(100cqw - 2 * var(--viewer-inline)), calc(100cqh - var(--viewer-top) - var(--viewer-bottom)))",
  "--slide-spacer": "calc((100cqw - var(--slide-size)) / 2 - var(--viewer-gap))",
} as React.CSSProperties;

function imageLabels(title: string, images: PrintifyImage[]) {
  if (images.length === 1 && !POSITION_LABELS[images[0].position]) {
    return [`${title} product image`];
  }

  return images.map((img, index) => {
    const label = POSITION_LABELS[img.position];
    const unique =
      label && images.filter((other) => other.position === img.position).length === 1;
    return unique ? `${title}, ${label}` : `${title}, view ${index + 1}`;
  });
}

export default function ProductDetailGallery(props: ProductDetailData) {
  const { data, variantImages, currentImage, setSelectedImageIndex } =
    useProductDetailStore(props);
  const { product } = data;

  if (!currentImage) {
    return (
      <div className="aspect-square flex w-full items-center justify-center bg-secondary/30 text-sm text-muted-foreground">
        No image
      </div>
    );
  }

  const labels = imageLabels(product.title, variantImages);
  const currentIndex = Math.max(variantImages.indexOf(currentImage), 0);
  const hasMultiple = variantImages.length > 1;

  return (
    <Lightbox.Root
      value={currentImage.src}
      onValueChange={(_, { index }) => setSelectedImageIndex(index)}
    >
      <Lightbox.Trigger
        itemId={currentImage.src}
        className="aspect-square relative bg-secondary/30 overflow-hidden w-full cursor-zoom-in"
        aria-label={`View ${product.title} images in fullscreen`}
      >
        {({ imageRef }) => (
          <img
            ref={imageRef}
            src={currentImage.src}
            alt={labels[currentIndex]}
            className="page-image-vt absolute inset-0 w-full h-full object-contain"
            style={
              {
                "--page-image-vt": supplyImageVtName(product.id),
              } as React.CSSProperties
            }
            fetchPriority="high"
          />
        )}
      </Lightbox.Trigger>

      {hasMultiple ? (
        <div className="flex overflow-x-auto pb-2">
          {variantImages.map((img, index) => (
            <button
              key={img.src}
              type="button"
              onClick={() => setSelectedImageIndex(index)}
              aria-label={`Show ${labels[index]}`}
              aria-pressed={img.src === currentImage.src}
              className={`relative w-[72px] h-[72px] shrink-0 overflow-hidden border transition-colors ${
                img.src === currentImage.src
                  ? "border-border"
                  : "border-transparent hover:border-muted-foreground/50"
              }`}
            >
              <img
                src={img.src}
                alt=""
                className="absolute inset-0 w-full h-full object-contain bg-secondary/30"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ) : null}

      <Lightbox.Portal>
        <Lightbox.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md opacity-0 transition-opacity duration-[var(--lightbox-pull-snap-duration,var(--lightbox-vt-duration,360ms))] ease-out data-[open]:opacity-[calc(1_-_var(--lightbox-pull-progress,0)_*_0.6)] starting:data-[open]:opacity-0 data-[pulling]:transition-none" />
        <Lightbox.Content
          aria-label={`${product.title} images`}
          className={`group fixed inset-0 z-50 flex flex-col overscroll-contain opacity-0 outline-none transition-opacity duration-[var(--lightbox-vt-duration,360ms)] ease-out data-[open]:opacity-100 starting:data-[open]:opacity-0 [--viewer-gap:0.75rem] [--viewer-inline:2rem] [--viewer-thumb:3.5rem] [--viewer-top:1.5rem] md:[--viewer-gap:1.25rem] md:[--viewer-thumb:4rem] md:[--viewer-top:3rem] ${
            hasMultiple
              ? "[--viewer-bottom:calc(var(--viewer-thumb)_+_2.5rem_+_env(safe-area-inset-bottom,0px))]"
              : "[--viewer-bottom:var(--viewer-top)]"
          }`}
        >
          <Lightbox.Close
            aria-label="Close"
            className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-black/60 px-3 py-1.5 text-[13px] text-white opacity-0 outline-none backdrop-blur-sm focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white"
          >
            Close
          </Lightbox.Close>

          <ViewerSlides images={variantImages} labels={labels} />

          {hasMultiple ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[calc(1rem_+_env(safe-area-inset-bottom,0px))] transition-opacity duration-200 group-data-[zoomed]:opacity-0">
              <Lightbox.ThumbnailStrip className="pointer-events-auto relative w-full max-w-[36rem] py-[0.3125rem] [mask-image:linear-gradient(to_right,transparent,#000_2rem,#000_calc(100%_-_2rem),transparent)] group-data-[zoomed]:pointer-events-none">
                <Lightbox.ThumbnailStripTrack
                  aria-label="Product image thumbnails"
                  className="flex w-max items-center gap-2"
                >
                  {variantImages.map((img, index) => (
                    <Lightbox.Thumbnail
                      key={img.src}
                      index={index}
                      aria-label={`Show ${labels[index]}`}
                      className="relative block size-(--viewer-thumb) shrink-0 cursor-pointer overflow-hidden rounded-md bg-secondary outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <img
                        src={img.src}
                        alt=""
                        className="pointer-events-none size-full object-cover"
                        draggable={false}
                      />
                    </Lightbox.Thumbnail>
                  ))}
                </Lightbox.ThumbnailStripTrack>
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-1/2 size-[calc(var(--viewer-thumb)_+_10px)] -translate-x-1/2 -translate-y-1/2 rounded-[0.625rem] border-2 border-white"
                />
              </Lightbox.ThumbnailStrip>
            </div>
          ) : null}
        </Lightbox.Content>
      </Lightbox.Portal>
    </Lightbox.Root>
  );
}

function ViewerSlides({
  images,
  labels,
}: {
  images: PrintifyImage[];
  labels: string[];
}) {
  const { activeIndex, setOpen, navigate } = useLightboxContext();

  return (
    <Lightbox.Slides
      aria-label="Product images"
      aria-roledescription="carousel"
      className="min-h-0 flex-1 gap-(--viewer-gap) [scrollbar-width:none] before:flex-[0_0_var(--slide-spacer)] before:content-[''] after:flex-[0_0_var(--slide-spacer)] after:content-[''] [&::-webkit-scrollbar]:hidden"
      style={SLIDES_GEOMETRY}
      onClick={(e) => {
        const target = e.target as Element;
        const slide = target.closest("[data-ramka-slide]");
        const index = slide
          ? Array.from(e.currentTarget.children).indexOf(slide)
          : -1;
        if (slide && index >= 0 && index !== activeIndex) {
          const media = slide.querySelector("[data-ramka-media]");
          const box = media?.getBoundingClientRect();
          if (
            !box ||
            (e.clientX >= box.left &&
              e.clientX <= box.right &&
              e.clientY >= box.top &&
              e.clientY <= box.bottom)
          ) {
            navigate(index, "button");
            return;
          }
        }
        if (!target.closest("[data-ramka-media], button")) {
          setOpen(false);
        }
      }}
    >
      {images.map((img, index) => (
        <Lightbox.Slide
          key={img.src}
          className="h-full min-w-0 flex-[0_0_var(--slide-size)] pt-(--viewer-top) pb-(--viewer-bottom)"
        >
          <Lightbox.Item
            index={index}
            itemId={img.src}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${images.length}`}
            className="h-full w-full cursor-pointer data-[active]:cursor-default"
          >
            <Lightbox.Zoom>
              <Lightbox.Media className="m-auto">
                <img
                  src={img.src}
                  alt={labels[index]}
                  className="object-contain"
                  draggable={false}
                />
              </Lightbox.Media>
            </Lightbox.Zoom>
          </Lightbox.Item>
        </Lightbox.Slide>
      ))}
    </Lightbox.Slides>
  );
}
