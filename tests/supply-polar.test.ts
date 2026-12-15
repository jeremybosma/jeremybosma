import { afterAll, beforeEach, expect, mock, test } from "bun:test";
import { createHmac } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { Readable } from "node:stream";

const variant = { id: 42, is_enabled: true, is_available: true, price: 2100 };
const product = { id: "fixture", visible: true, variants: [variant] };
mock.module("../src/lib/supply-products", () => ({
  getCachedProduct: (id: string) => id === product.id ? product : undefined,
}));

const { handleSupplyPurchase } = await import("../src/server/handlers/supply-purchase");
const { handleSupplyCheckoutComplete } = await import("../src/server/handlers/supply-checkout-complete");
const { handleSupplyPolarWebhook } = await import("../src/server/handlers/supply-polar-webhook");

const address = {
  first_name: "Test", last_name: "Shopper", email: "shopper@example.test",
  phone: "+31612345678", country: "NL", region: "", city: "Amsterdam",
  address1: "Fixture 1", address2: "Unit 2", zip: "1000 AA",
};
const metadata = {
  product_id: product.id, variant_id: "42", quantity: "2", shipping_method: "1", ...address,
};
const checkoutId = "00000000-0000-4000-8000-000000000001";
const checkout = { id: checkoutId, status: "succeeded", metadata };
const polar = "https://sandbox-api.polar.sh/v1/checkouts/";
const printify = "https://api.printify.com/v1/shops/test/orders";
const secret = "synthetic-webhook-signing-key";
const originalFetch = globalThis.fetch;
const env = {
  PRINTIFY_SHOP_ID: "test", PRINTIFY_API_TOKEN: "fixture",
  POLAR_ACCESS_TOKEN: "fixture", POLAR_SERVER: "sandbox", POLAR_WEBHOOK_SECRET: secret,
  POLAR_PRODUCT_fixture: "merch", POLAR_SHIPPING_PRODUCT_ID: "", SITE_URL: "https://shop.example.test/",
};
const previous = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
const requests: Request[] = [];
const responses: Response[] = [];

beforeEach(() => {
  Object.assign(process.env, env);
  requests.length = responses.length = 0;
  globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    const response = responses.shift();
    if (!response) throw new Error("Unexpected provider request");
    return response;
  });
});

afterAll(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function post(body: string, headers: Record<string, string> = {}) {
  return Object.assign(Readable.from([Buffer.from(body)]), { method: "POST", headers }) as IncomingMessage;
}

function signed(data: object, type = "order.paid", tamper = false, version?: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({ type, timestamp: new Date().toISOString(), api_version: version, data }, null, 2);
  const signature = createHmac("sha256", secret)
    .update(`delivery.${timestamp}.${body}`)
    .digest("base64");
  return post(tamper ? body + " " : body, {
    "webhook-id": "delivery",
    "webhook-timestamp": String(timestamp),
    "webhook-signature": `v1,${signature}`,
    ...(version && { "webhook-api-version": version }),
  });
}

const purchase = () => handleSupplyPurchase(post(JSON.stringify({
  action: "checkout", productId: product.id, variantId: variant.id, quantity: 2, address,
})));
const complete = () => handleSupplyCheckoutComplete(
  new URL(`https://shop.example.test/supply?checkout_id=${checkoutId}`)
);

for (const separate of [false, true]) {
  test(`checkout preserves ${separate ? "separate" : "combined"} shipping and return URLs`, async () => {
    if (separate) process.env.POLAR_SHIPPING_PRODUCT_ID = "shipping";
    const url = "https://sandbox.example.test/checkout";
    responses.push(Response.json({ standard: 350 }), Response.json({ ...checkout, url }));
    expect(await (await purchase()).json()).toEqual({ checkoutUrl: url });
    expect(requests.map(r => r.url)).toEqual([`${printify}/shipping.json`, polar]);
    expect(requests[1].headers.get("Polar-Version")).toBe("2026-10");
    const price = (amount: number) => [{ amount_type: "fixed", price_amount: amount, price_currency: "eur" }];
    expect(await requests[1].json()).toEqual({
      products: separate ? ["merch", "shipping"] : ["merch"],
      prices: separate ? { merch: price(4200), shipping: price(350) } : { merch: price(4550) },
      customer_email: address.email, customer_name: "Test Shopper",
      customer_billing_address: {
        country: "NL", line1: address.address1, line2: address.address2,
        city: address.city, postal_code: address.zip,
      },
      success_url: "https://shop.example.test/supply/fixture?checkout=success&checkout_id={CHECKOUT_ID}",
      return_url: "https://shop.example.test/supply/fixture?checkout=cancelled",
      metadata,
    });
  });
}

test("Polar error bodies are not exposed to shoppers", async () => {
  responses.push(Response.json({ standard: 350 }), Response.json({ detail: address.email }, { status: 422 }));
  const response = await purchase();
  expect(response.status).toBe(400);
  expect(await response.text()).not.toContain(address.email);
});

test("completion requires payment and honors a recorded order", async () => {
  responses.push(Response.json({ ...checkout, status: "open" }));
  expect((await complete()).status).toBe(400);
  responses.push(Response.json({ ...checkout, metadata: { ...metadata, printify_order_id: "existing" } }));
  expect(await (await complete()).json()).toEqual({ orderId: "existing", alreadyFulfilled: true });
  expect(requests.map(r => [r.method, r.url])).toEqual([["GET", polar + checkoutId], ["GET", polar + checkoutId]]);
});

const paid = { id: "order", status: "paid", paid: true, metadata, checkout_id: checkoutId };
for (const source of ["completion", "legacy webhook", "2026-04", "2026-10"]) {
  test(`${source} uses the checkout ID and persists the fulfillment marker`, async () => {
    if (source === "completion") responses.push(Response.json(checkout));
    responses.push(Response.json({ id: "new" }), Response.json(checkout));
    const response = source === "completion"
      ? await complete()
      : await handleSupplyPolarWebhook(signed(paid, "order.paid", false, source === "legacy webhook" ? undefined : source));
    expect(response.status).toBe(source === "completion" ? 200 : 202);
    const [order, update] = requests.slice(-2);
    expect([order.method, order.url]).toEqual(["POST", `${printify}.json`]);
    expect(await order.json()).toMatchObject({
      external_id: checkoutId, address_to: address, shipping_method: 1,
      line_items: [{ product_id: product.id, variant_id: variant.id, quantity: 2 }],
    });
    expect([update.method, update.url]).toEqual(["PATCH", polar + checkoutId]);
    expect(await update.json()).toEqual({ metadata: { ...metadata, printify_order_id: "new" } });
  });
}

test("verified unrelated or fulfilled events do not place orders", async () => {
  const marked = { ...paid, metadata: { ...metadata, printify_order_id: "existing" } };
  expect((await handleSupplyPolarWebhook(signed(marked))).status).toBe(202);
  expect((await handleSupplyPolarWebhook(signed({ ...paid, metadata: {} }))).status).toBe(202);
  expect((await handleSupplyPolarWebhook(signed(paid, "order.updated"))).status).toBe(202);
  expect(requests).toHaveLength(0);
});

test("tampered, unknown and malformed deliveries never trigger fulfillment", async () => {
  expect((await handleSupplyPolarWebhook(signed(paid, "order.paid", true))).status).toBe(403);
  expect((await handleSupplyPolarWebhook(signed(paid, "future.event"))).status).toBe(400);
  expect((await handleSupplyPolarWebhook(signed({ ...paid, paid: false }))).status).toBe(400);
  expect((await handleSupplyPolarWebhook(signed({ ...paid, checkout_id: null }))).status).toBe(400);
  expect(requests).toHaveLength(0);
});
