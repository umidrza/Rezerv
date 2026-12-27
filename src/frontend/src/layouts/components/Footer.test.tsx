import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import Footer from "./Footer";

describe("Footer", () => {
  it("uses configured internal and contact link destinations", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: "Rezerv home" }),
    ).toHaveAttribute("href", "/");

    const explore = screen.getByRole("navigation", { name: "Explore" });
    expect(
      within(explore).getByRole("link", { name: "About Us" }),
    ).toHaveAttribute("href", "/about");

    const account = screen.getByRole("navigation", { name: "Account" });
    expect(
      within(account).getByRole("link", { name: "Privacy & Terms" }),
    ).toHaveAttribute("href", "/legal");

    expect(
      screen.getByRole("link", { name: "support@rezerv.travel" }),
    ).toHaveAttribute("href", "mailto:support@rezerv.travel");
    expect(
      screen.getByRole("link", { name: "+1 (800) 555-0194" }),
    ).toHaveAttribute("href", "tel:+18005550194");
  });
});
