import { describe, expect, it } from "vitest";

import { buildSupportEmailUrl } from "./buildSupportEmailUrl";

describe("buildSupportEmailUrl", () => {
  it("encodes support details and an optional booking reference", () => {
    const url = new URL(
      buildSupportEmailUrl({
        name: "Alex & Morgan",
        email: "alex@example.com",
        topic: "Reservation Support",
        bookingReference: "RZ-584920 (Harbor Hotel)",
        message: "Please help with my stay.",
      }),
    );

    expect(url.protocol).toBe("mailto:");
    expect(url.pathname).toBe("support@rezerv.travel");
    expect(url.searchParams.get("subject")).toBe(
      "[Rezerv Support] Reservation Support",
    );
    expect(url.searchParams.get("body")).toBe(
      [
        "Name: Alex & Morgan",
        "Email: alex@example.com",
        "Topic: Reservation Support",
        "Booking reference: RZ-584920 (Harbor Hotel)",
        "Please help with my stay.",
      ].join("\n"),
    );
  });

  it("omits an empty booking reference", () => {
    const url = new URL(
      buildSupportEmailUrl({
        name: "Alex Morgan",
        email: "alex@example.com",
        topic: "General Inquiry",
        message: "A question.",
      }),
    );

    expect(url.searchParams.get("body")).toBe(
      [
        "Name: Alex Morgan",
        "Email: alex@example.com",
        "Topic: General Inquiry",
        "A question.",
      ].join("\n"),
    );
  });
});
