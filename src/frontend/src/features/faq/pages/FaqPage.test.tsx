import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../../../test/test-utils";
import FaqPage from "./FaqPage";

describe("FaqPage", () => {
  it("opens the first answer and filters questions by topic", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaqPage />, { route: "/faq" });

    expect(
      screen.getByRole("button", {
        name: "How do I receive my booking confirmation?",
      }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/booking confirmation and reference code/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancellations" }));

    expect(
      screen.getByRole("button", {
        name: "What is Rezerv's free cancellation policy?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "How do I receive my booking confirmation?",
      }),
    ).not.toBeInTheDocument();
  });

  it("searches question text and provides a support contact link", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaqPage />, { route: "/faq" });

    await user.type(
      screen.getByRole("textbox", {
        name: "Search frequently asked questions",
      }),
      "breakfast",
    );

    expect(
      screen.getByRole("button", {
        name: "Are taxes and breakfast included in the listed price?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "How do I receive my booking confirmation?",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Contact Support" }),
    ).toHaveAttribute("href", "/contact");
  });
});
