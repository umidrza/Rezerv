import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BookingActions from "./BookingActions";
import BookingPriceSummary from "./BookingPriceSummary";
import BookingStatusBadge from "./BookingStatusBadge";

describe("booking components", () => {
    it("formats booking totals to two decimal places", () => {
        render(<BookingPriceSummary pricePerNight={99} totalPrice={198.5} />);
        expect(screen.getByText("$99.00")).toBeInTheDocument();
        expect(screen.getByText("$198.50")).toBeInTheDocument();
    });

    it("calls the matching approval action", async () => {
        const user = userEvent.setup();
        const onApprove = vi.fn();
        const onReject = vi.fn();
        render(
            <BookingActions
                showApproveReject
                onApprove={onApprove}
                onReject={onReject}
            />
        );

        await user.click(screen.getByRole("button", { name: "Approve" }));

        expect(onApprove).toHaveBeenCalledOnce();
        expect(onReject).not.toHaveBeenCalled();
    });

    it("invokes rejection and cancellation actions when shown", async () => {
        const user = userEvent.setup();
        const onReject = vi.fn();
        const onCancel = vi.fn();
        render(
            <BookingActions
                showApproveReject
                showCancel
                onReject={onReject}
                onCancel={onCancel}
            />
        );

        await user.click(screen.getByRole("button", { name: "Reject" }));
        await user.click(screen.getByRole("button", { name: "Cancel Booking" }));

        expect(onReject).toHaveBeenCalledOnce();
        expect(onCancel).toHaveBeenCalledOnce();
    });

    it("renders a human-readable booking status", () => {
        render(<BookingStatusBadge status={1} />);
        expect(screen.getByText("Submitted")).toBeInTheDocument();
    });
});
