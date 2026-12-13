import { DetailBackLink } from "@/components/detail-back-link";
import ProductDetailGallery from "@/components/pages/product-detail-gallery";
import ProductDetailPanel from "@/components/pages/product-detail-panel";
import type { SupplyProductPageData } from "@/lib/supply-product-page";

export default function SupplyProductPage(props: SupplyProductPageData) {
  const { product, defaultImage, ...detailProps } = props;

  return (
    <article className="page-panel-vt text-[17px] md:flex md:gap-4">
      <DetailBackLink href="/supply" placement="article" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 min-w-0 flex-1">
        <div>
          <ProductDetailGallery
            client:load
            product={product}
            defaultImage={defaultImage}
            {...detailProps}
          />
        </div>
        <ProductDetailPanel
          client:load
          product={product}
          defaultImage={defaultImage}
          {...detailProps}
        />
      </div>
    </article>
  );
}
