import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import DatePicker from "./DatePicker";
import ErrorMessage from "./ErrorMessage";
import LoadingState from "./LoadingState";
import BookingActions from "../features/bookings/components/BookingActions";
import BookingPriceSummary from "../features/bookings/components/BookingPriceSummary";
import BookingStatusBadge from "../features/bookings/components/BookingStatusBadge";

describe("shared components", () => {
    it("renders no error alert for an empty message", () => {
        const { container } = render(<ErrorMessage message="" />);
        expect(container).toBeEmptyDOMElement();
    });

    it("renders errors as an accessible alert", () => {
        render(<ErrorMessage message="Unable to save." ariaLive="assertive" />);
        expect(screen.getByRole("alert")).toHaveTextContent("Unable to save.");
        expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
    });

    it("renders a status message with its default and custom label", () => {
        const { rerender } = render(<LoadingState />);
        expect(screen.getByRole("status")).toHaveTextContent("Loading...");

        rerender(<LoadingState message="Loading hotels..." />);
        expect(screen.getByRole("status")).toHaveTextContent("Loading hotels...");
    });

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

    it("uses the supplied date placeholder until a date is selected", () => {
        render(
            <DatePicker
                value=""
                onChange={vi.fn()}
                placeholder="Choose check-in"
            />
        );
        expect(screen.getByRole("button", { name: "Choose check-in" }))
            .toBeInTheDocument();
    });

    it("selects an available date and emits a date-only value", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(
            <DatePicker
                value=""
                onChange={onChange}
                placeholder="Choose check-in"
            />
        );
        await user.click(screen.getByRole("button", { name: "Choose check-in" }));

        const calendar = await screen.findByRole("grid");
        const availableDays = within(calendar)
            .getAllByRole("button")
            .filter((button) => !button.hasAttribute("disabled"));
        expect(availableDays.length).toBeGreaterThan(0);
        await user.click(availableDays[0]);

        expect(onChange).toHaveBeenCalledWith(
            expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
        );
        expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    });
});
