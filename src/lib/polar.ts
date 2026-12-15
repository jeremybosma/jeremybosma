import { PolarError } from "@polar-sh/sdk";
import { createPolarCore } from "@polar-sh/sdk/2026-10";
import {
  createCheckoutsService,
  type Checkouts,
} from "@polar-sh/sdk/2026-10/services/checkouts";
import { SITE_URL } from "@/lib/site";

let checkouts: Checkouts | undefined;

export function getPolarCheckouts(): Checkouts {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error("POLAR_ACCESS_TOKEN is not set");
  }

  if (!checkouts) {
    const client = createPolarCore({
      accessToken,
      environment: process.env.POLAR_SERVER === "sandbox" ? "sandbox" : "production",
    });
    checkouts = createCheckoutsService(client);
  }

  return checkouts;
}

export function checkoutErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && !(error instanceof PolarError)
    ? error.message
    : fallback;
}

export function getSiteBaseUrl(): string {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.replace(/\/$/, "");
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return SITE_URL;
}
