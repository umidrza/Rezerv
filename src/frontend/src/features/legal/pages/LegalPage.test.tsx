import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../../../test/test-utils";
import LegalPage from "./LegalPage";

describe("LegalPage", () => {
  it("shows privacy information and switches between legal sections", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LegalPage />, { route: "/legal" });

    expect(
      screen.getByRole("heading", { name: "1. Information We Collect" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Payments are processed through Stripe Checkout/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Terms of Service" }));

    expect(
      screen.getByRole("heading", { name: "3. Booking & Cancellations" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "1. Information We Collect" }),
    ).not.toBeInTheDocument();
  });

  it("opens the related section from quick links and explains cookie controls", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LegalPage />, { route: "/legal" });

    await user.click(
      screen.getByRole("button", { name: "3. Booking & Cancellations" }),
    );
    expect(
      screen.getByRole("heading", { name: "3. Booking & Cancellations" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Cookie Preferences" }));
    expect(
      screen.getByText(/Optional advertising and analytics cookies are not currently enabled/),
    ).toBeInTheDocument();
  });
});
