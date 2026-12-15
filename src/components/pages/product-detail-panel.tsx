import React from "react";
import { supplyTitleVtName } from "@/lib/page-view-transition";
import { readCheckoutReturn, type CheckoutNotice } from "@/lib/supply-checkout-return";
import { formatPrice } from "@/lib/printify";
import { useUserCountry } from "@/lib/use-user-country";
import type { ProductDetailData } from "@/lib/use-product-detail";
import { useProductDetailStore } from "@/lib/use-product-detail";

const SupplyCheckoutModal = React.lazy(() => import("@/components/supply-checkout-modal"));

export default function ProductDetailPanel(props: ProductDetailData) {
  const userCountry = useUserCountry();
  const [checkoutOpen, setCheckoutOpen] = React.useState<boolean>();
  const [checkoutNotice, setCheckoutNotice] = React.useState<CheckoutNotice | null>(null);
  const {
    data,
    selectedColor,
    selectedSize,
    selectedVariant,
    isVariantAvailable,
    setSelectedColor,
    setSelectedSize,
  } = useProductDetailStore(props);

  const { product, colors, sizes, paymentsConfigured } = data;

  const canPurchase =
    paymentsConfigured &&
    selectedVariant != null &&
    isVariantAvailable(selectedColor, selectedSize);

  const purchasePrice = selectedVariant
    ? formatPrice(selectedVariant.price, userCountry)
    : null;

  const handlePurchase = () => {
    if (!selectedVariant || !canPurchase) return;
    setCheckoutOpen(true);
  };

  React.useEffect(() => {
    let cancelled = false;
    void readCheckoutReturn()?.then((notice) => {
      if (!cancelled) setCheckoutNotice(notice);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <div className="space-y-6">
        <div>
          <h1
            className="page-title-vt text-2xl font-semibold mb-2"
            style={
              {
                "--page-title-vt": supplyTitleVtName(product.id),
              } as React.CSSProperties
            }
          >
            {product.title}
          </h1>
        </div>

        {colors.length > 0 && (
          <div>
            <p className="text-sm font-medium">
              {"Color: "}
              <span className="text-muted-foreground font-normal">
                {colors.find((c) => c.id === selectedColor)?.title}
              </span>
            </p>
            {colors.filter((color) => isVariantAvailable(color.id, null)).length > 1 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {colors
                  .filter((color) => isVariantAvailable(color.id, null))
                  .map((color) => {
                    const isSelected = selectedColor === color.id;
                    const displayColor = color.colors.at(0) ?? "#888";

                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => setSelectedColor(color.id)}
                        className={`w-8 h-8 rounded-full border transition-all ${
                          isSelected
                            ? "border-foreground scale-110"
                            : "border-transparent hover:border-muted-foreground/50"
                        }`}
                        style={{ backgroundColor: displayColor }}
                        title={color.title}
                      />
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {sizes.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">
              {"Size: "}
              <span className="text-muted-foreground font-normal">
                {sizes.find((s) => s.id === selectedSize)?.title}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const available = isVariantAvailable(selectedColor, size.id);
                const isSelected = selectedSize === size.id;

                return (
                  <button
                    key={size.id}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(size.id)}
                    className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border hover:border-muted-foreground"
                    } ${!available ? "opacity-30 cursor-not-allowed" : ""}`}
                  >
                    {size.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {checkoutNotice ? (
          <div
            className={`rounded-md border px-4 py-3 text-sm ${
              checkoutNotice.type === "success"
                ? "border-green-600/30 bg-green-600/10 text-green-800 dark:text-green-300"
                : checkoutNotice.type === "cancelled"
                  ? "border-border bg-secondary/40 text-muted-foreground"
                  : "border-red-600/30 bg-red-600/10 text-red-700 dark:text-red-300"
            }`}
          >
            {checkoutNotice.message}
          </div>
        ) : null}

        <button
          type="button"
          disabled={!canPurchase}
          onClick={handlePurchase}
          className={`w-full px-4 py-3 text-sm font-medium rounded-md border transition-all ${
            canPurchase
              ? "border-foreground bg-foreground text-background hover:opacity-90"
              : "border-border bg-secondary text-muted-foreground cursor-not-allowed opacity-60"
          }`}
        >
          {canPurchase && purchasePrice
            ? `Purchase for ${purchasePrice}`
            : "Out of Stock"}
        </button>
      </div>

      {selectedVariant && checkoutOpen !== undefined ? (
        <React.Suspense fallback={<p role="status">Loading checkout…</p>}>
          <SupplyCheckoutModal
            open={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
            productId={product.id}
            productTitle={product.title}
            variant={selectedVariant}
            countryCode={userCountry}
          />
        </React.Suspense>
      ) : null}
    </>
  );
}
