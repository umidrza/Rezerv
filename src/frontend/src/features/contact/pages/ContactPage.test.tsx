import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../../../test/test-utils";
import ContactPage from "./ContactPage";

describe("ContactPage", () => {
  it("renders the message form and direct support channels", () => {
    renderWithProviders(<ContactPage />, { route: "/contact" });

    expect(
      screen.getByRole("heading", { name: "Get in Touch With Rezerv" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Full Name")).toBeRequired();
    expect(screen.getByLabelText("Email Address")).toHaveAttribute(
      "type",
      "email",
    );
    expect(screen.getByLabelText("Topic")).toHaveValue("Reservation Support");
    expect(
      screen.getByLabelText("Booking Reference (Optional)"),
    ).not.toBeRequired();
    expect(screen.getByLabelText("Message")).toBeRequired();
    expect(screen.getByRole("link", { name: "support@rezerv.travel" }))
      .toHaveAttribute("href", "mailto:support@rezerv.travel");
    expect(screen.getByRole("link", { name: "+1 (800) 555-0194" }))
      .toHaveAttribute("href", "tel:+18005550194");
  });
});
