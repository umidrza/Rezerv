import { describe, expect, it } from "vitest";
import { formatCurrency } from "./formatCurrency";

describe("formatCurrency", () => {
    it("formats amounts using the configured currency", () => {
        expect(formatCurrency(120, "USD")).toBe("$120.00");
        expect(formatCurrency(120, "EUR")).toBe("€120.00");
    });
});
