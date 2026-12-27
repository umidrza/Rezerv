import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../../../test/test-utils";
import AboutPage from "./AboutPage";

describe("AboutPage", () => {
  it("shows the company story, trust principles, and calls to action", () => {
    renderWithProviders(<AboutPage />, { route: "/about" });

    expect(
      screen.getByRole("heading", {
        name: "Hospitality Built on Trust & Clarity",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "A seaside resort with a pool at sunset",
      }),
    ).toHaveAttribute("src", "/images/hotel-exterior.png");
    expect(screen.getByText("4,800+")).toBeInTheDocument();
    expect(screen.getByText("98.4%")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What Guides Every Stay" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Explore Hotels" }),
    ).toHaveAttribute("href", "/hotels");
    expect(screen.getByRole("link", { name: "Contact Us" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });
});
