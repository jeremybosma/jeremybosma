import type React from "react";
import { useLightboxContext } from "@ramka/react";
import * as Lightbox from "@ramka/react/lightbox";
import { supplyImageVtName } from "@/lib/page-view-transition";
import type { PrintifyImage } from "@/lib/printify";
import { IconChevronLeft, IconChevronRight, IconXmark } from "@/lib/symbols-react";
import type { ProductDetailData } from "@/lib/use-product-detail";
import { useProductDetailStore } from "@/lib/use-product-detail";

const POSITION_LABELS: Record<string, string> = {
  front: "front view",
  back: "back view",
  neck: "neck print",
};

const VIEWER_BUTTON_CLASS =
  "flex size-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-opacity outline-none hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-white disabled:pointer-events-none disabled:opacity-30";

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
          className="fixed inset-0 z-50 flex cursor-zoom-out overscroll-contain opacity-0 outline-none transition-opacity duration-[var(--lightbox-vt-duration,360ms)] ease-out data-[open]:opacity-100 starting:data-[open]:opacity-0"
        >
          <ViewerSlides images={variantImages} labels={labels} />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
            {hasMultiple ? (
              <Lightbox.Counter className="rounded-full bg-black/60 px-3 py-1.5 text-[13px] tabular-nums text-white backdrop-blur-sm" />
            ) : (
              <span />
            )}
            <Lightbox.Close
              aria-label="Close"
              className={`pointer-events-auto cursor-pointer ${VIEWER_BUTTON_CLASS}`}
            >
              <IconXmark className="size-3.5" fill="currentColor" aria-hidden />
            </Lightbox.Close>
          </div>

          {hasMultiple ? (
            <>
              <Lightbox.Previous
                aria-label="Previous image"
                className={`absolute left-4 top-1/2 hidden -translate-y-1/2 cursor-pointer sm:flex ${VIEWER_BUTTON_CLASS}`}
              >
                <IconChevronLeft className="size-4" fill="currentColor" aria-hidden />
              </Lightbox.Previous>
              <Lightbox.Next
                aria-label="Next image"
                className={`absolute right-4 top-1/2 hidden -translate-y-1/2 cursor-pointer sm:flex ${VIEWER_BUTTON_CLASS}`}
              >
                <IconChevronRight className="size-4" fill="currentColor" aria-hidden />
              </Lightbox.Next>
            </>
          ) : null}

          <Lightbox.Caption className="pointer-events-none absolute inset-x-0 bottom-0 p-4 text-center text-[13px] text-white/80" />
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
  const { setOpen } = useLightboxContext();

  return (
    <Lightbox.Slides
      aria-label="Product images"
      aria-roledescription="carousel"
      className="h-full w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onClick={(e) => {
        if (!(e.target as Element).closest("[data-ramka-media], button")) {
          setOpen(false);
        }
      }}
    >
      {images.map((img, index) => (
        <Lightbox.Slide
          key={img.src}
          className="h-full min-w-full flex-[0_0_100%] px-4 py-16 sm:px-[8vw] sm:py-[8dvh]"
        >
          <Lightbox.Item
            index={index}
            itemId={img.src}
            caption={labels[index]}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${images.length}`}
            className="h-full w-full"
          >
            <Lightbox.Zoom>
              <Lightbox.Media className="m-auto cursor-default">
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
