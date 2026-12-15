import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { PATHNAME_SYNC_EVENT } from "../src/lib/pathname-sync";
import { readCheckoutReturn } from "../src/lib/supply-checkout-return";

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const location = { href: "" };
const events = new EventTarget();
const history = {
  state: {},
  replaceState: (_state: object, _title: string, url: URL) => {
    location.href = url.href;
  },
};

beforeEach(() => {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: Object.assign(events, { location, history }),
  });
  globalThis.fetch = mock(async () => Response.json({ orderId: "synthetic" }));
});

afterEach(() => {
  events.dispatchEvent(new Event(PATHNAME_SYNC_EVENT));
  globalThis.fetch = originalFetch;
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else Reflect.deleteProperty(globalThis, "window");
});

test("responsive panels share one confirmation and discard it on navigation", async () => {
  location.href = "https://example.test/supply/item?checkout=success&session_id=demo&color=blue";
  const first = readCheckoutReturn();
  expect(readCheckoutReturn()).toBe(first);
  expect((await first)?.type).toBe("success");
  expect(readCheckoutReturn()).toBe(first);
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  expect(globalThis.fetch).toHaveBeenCalledWith("/api/supply/checkout-complete?checkout_id=demo");
  expect(location.href).toBe("https://example.test/supply/item?color=blue");
  events.dispatchEvent(new Event(PATHNAME_SYNC_EVENT));
  expect(readCheckoutReturn()).toBeUndefined();
});

test("late-hydrating panel sees cancellation after URL cleanup", async () => {
  location.href = "https://example.test/supply/item?checkout=cancelled&checkout_id=demo";
  expect((await readCheckoutReturn())?.type).toBe("cancelled");
  expect(location.href).toBe("https://example.test/supply/item");
  expect((await readCheckoutReturn())?.type).toBe("cancelled");
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
