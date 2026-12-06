import React from "react";
import type {
  PrintifyImage,
  PrintifyProduct,
  PrintifyVariant,
} from "@/lib/printify";
import { getEnabledVariants } from "@/lib/printify";

export type ProductDetailData = {
  product: PrintifyProduct;
  enabledVariants: PrintifyVariant[];
  colors: Array<{ id: number; title: string; colors: string[] }>;
  sizes: Array<{ id: number; title: string }>;
  defaultImage: string | null;
  lowestPrice: number;
  highestPrice: number;
  cleanDescription: string;
  safetyInformation: string | null;
  paymentsConfigured: boolean;
};

type ProductDetailState = {
  selectedColor: number | null;
  selectedSize: number | null;
  selectedImageIndex: number;
  sizeUnit: "cm" | "in";
};

type Store = {
  data: ProductDetailData;
  state: ProductDetailState;
  listeners: Set<() => void>;
};

const stores = new Map<string, Store>();

function findVariant(
  data: ProductDetailData,
  selectedColor: number | null,
  selectedSize: number | null
) {
  const { enabledVariants } = data;

  if (!selectedColor && !selectedSize) return enabledVariants.at(0);

  return enabledVariants.find((v) => {
    const hasColor = selectedColor ? v.options.includes(selectedColor) : true;
    const hasSize = selectedSize ? v.options.includes(selectedSize) : true;
    return hasColor && hasSize;
  });
}

function imagesForVariant(
  product: PrintifyProduct,
  variant: PrintifyVariant | undefined
) {
  if (!variant) return product.images;

  const images = product.images.filter((img) =>
    img.variant_ids.includes(variant.id)
  );

  return images.length > 0 ? images : product.images;
}

function preferredImageIndex(images: PrintifyImage[]) {
  const defaultIndex = images.findIndex((img) => img.is_default);
  if (defaultIndex >= 0) return defaultIndex;
  const frontIndex = images.findIndex((img) => img.position === "front");
  return frontIndex >= 0 ? frontIndex : 0;
}

function selectionState(
  data: ProductDetailData,
  selectedColor: number | null,
  selectedSize: number | null
) {
  const variant = findVariant(data, selectedColor, selectedSize);
  return {
    selectedColor,
    selectedSize,
    selectedImageIndex: preferredImageIndex(
      imagesForVariant(data.product, variant)
    ),
  };
}

function createInitialState(data: ProductDetailData): ProductDetailState {
  return {
    ...selectionState(
      data,
      data.colors.at(0)?.id ?? null,
      data.sizes.at(0)?.id ?? null
    ),
    sizeUnit: "cm",
  };
}

function getStore(productId: string, data?: ProductDetailData): Store {
  const existing = stores.get(productId);
  if (existing) return existing;

  if (!data) {
    throw new Error(`Product detail store missing for ${productId}`);
  }

  const store: Store = {
    data,
    state: createInitialState(data),
    listeners: new Set(),
  };
  stores.set(productId, store);
  return store;
}

function emit(store: Store) {
  for (const listener of store.listeners) listener();
}

function patchState(store: Store, patch: Partial<ProductDetailState>) {
  store.state = { ...store.state, ...patch };
  emit(store);
}

function selectOptions(
  store: Store,
  selectedColor: number | null,
  selectedSize: number | null
) {
  const { state, data } = store;
  const previous = findVariant(data, state.selectedColor, state.selectedSize);
  const next = findVariant(data, selectedColor, selectedSize);

  if (previous?.id === next?.id) {
    patchState(store, { selectedColor, selectedSize });
    return;
  }

  patchState(store, selectionState(data, selectedColor, selectedSize));
}

export function useProductDetailStore(data: ProductDetailData) {
  const store = getStore(data.product.id, data);

  const snapshot = React.useSyncExternalStore(
    (listener) => {
      store.listeners.add(listener);
      return () => store.listeners.delete(listener);
    },
    () => store.state,
    () => store.state
  );

  const selectedVariant = React.useMemo(
    () => findVariant(store.data, snapshot.selectedColor, snapshot.selectedSize),
    [snapshot.selectedColor, snapshot.selectedSize, store.data]
  );

  const variantImages = React.useMemo(
    () => imagesForVariant(store.data.product, selectedVariant),
    [selectedVariant, store.data]
  );

  const currentImage =
    variantImages.at(snapshot.selectedImageIndex) ?? variantImages.at(0);

  const isVariantAvailable = React.useCallback(
    (colorId: number | null, sizeId: number | null) => {
      return store.data.enabledVariants.some((v) => {
        const hasColor = colorId ? v.options.includes(colorId) : true;
        const hasSize = sizeId ? v.options.includes(sizeId) : true;
        return hasColor && hasSize;
      });
    },
    [store]
  );

  return {
    data: store.data,
    ...snapshot,
    selectedVariant,
    variantImages,
    currentImage,
    isVariantAvailable,
    setSelectedColor: (selectedColor: number | null) =>
      selectOptions(store, selectedColor, store.state.selectedSize),
    setSelectedSize: (selectedSize: number | null) =>
      selectOptions(store, store.state.selectedColor, selectedSize),
    setSelectedImageIndex: (selectedImageIndex: number) =>
      patchState(store, { selectedImageIndex }),
    setSizeUnit: (sizeUnit: "cm" | "in") => patchState(store, { sizeUnit }),
  };
}

export function isVariantEnabled(product: PrintifyProduct) {
  return getEnabledVariants(product).length > 0;
}
