import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ErrorBoundary from "./ErrorBoundary";

function MaybeThrow({ shouldThrow }: { shouldThrow: boolean }) {
    if (shouldThrow) {
        throw new Error("render failed");
    }

    return <p>Recovered content</p>;
}

describe("ErrorBoundary", () => {
    it("shows fallback UI and resets to children when retried", () => {
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        const { rerender } = render(
            <ErrorBoundary>
                <MaybeThrow shouldThrow />
            </ErrorBoundary>,
        );

        expect(screen.getByRole("alert")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Something went wrong" }))
            .toBeInTheDocument();

        rerender(
            <ErrorBoundary>
                <MaybeThrow shouldThrow={false} />
            </ErrorBoundary>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Try Again" }));

        expect(screen.getByText("Recovered content")).toBeInTheDocument();
    });
});
