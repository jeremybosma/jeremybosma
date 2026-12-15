import { PATHNAME_SYNC_EVENT } from "@/lib/pathname-sync";

export type CheckoutNotice = {
  type: "success" | "error" | "cancelled";
  message: string;
};

async function confirmCheckout(checkoutId: string): Promise<CheckoutNotice> {
  try {
    const response = await fetch(
      `/api/supply/checkout-complete?checkout_id=${encodeURIComponent(checkoutId)}`
    );
    const data = (await response.json()) as { error?: string; orderId?: string };
    if (!response.ok) throw new Error(data.error ?? "Failed to confirm payment");
    return {
      type: "success",
      message: data.orderId
        ? `Payment received. Your order is being prepared (Printify #${data.orderId}).`
        : "Payment received. Your order is being prepared.",
    };
  } catch (error) {
    return {
      type: "error",
      message: error instanceof Error
        ? error.message
        : "Payment succeeded but order confirmation failed",
    };
  }
}

let checkoutReturn: Promise<CheckoutNotice> | undefined;

export function readCheckoutReturn() {
  if (checkoutReturn) return checkoutReturn;

  const url = new URL(window.location.href);
  const params = url.searchParams;
  const checkout = params.get("checkout");
  const checkoutId = params.get("checkout_id") ?? params.get("session_id");
  if (checkout === "cancelled") {
    checkoutReturn = Promise.resolve({
      type: "cancelled",
      message: "Payment was cancelled. You can try again when ready.",
    });
    params.delete("checkout_id");
  } else if (checkout === "success" && checkoutId) {
    checkoutReturn = confirmCheckout(checkoutId);
  } else {
    return;
  }

  const currentUrl = window.location.href;
  params.delete("checkout");
  params.delete("session_id");
  window.addEventListener(PATHNAME_SYNC_EVENT, () => {
    checkoutReturn = undefined;
  }, { once: true });
  void checkoutReturn.then(() => {
    if (window.location.href === currentUrl) {
      window.history.replaceState(window.history.state, "", url);
    }
  });
  return checkoutReturn;
}
