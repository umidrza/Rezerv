import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import DatePicker from "./DatePicker";
import ErrorMessage from "./ErrorMessage";
import LoadingState from "./LoadingState";
import BookingActions from "../features/bookings/components/BookingActions";
import BookingPriceSummary from "../features/bookings/components/BookingPriceSummary";
import BookingStatusBadge from "../features/bookings/components/BookingStatusBadge";
import FormField from "./FormField";
import ModalShell from "./ModalShell";
import { useState } from "react";
import axe from "axe-core";

describe("shared components", () => {
    it("has no detectable accessibility violations in labeled form and modal patterns", async () => {
        function Example() {
            return (
                <div>
                    <FormField label="Email" htmlFor="axe-email">
                        <input id="axe-email" type="email" />
                    </FormField>
                    <ModalShell
                        aria-labelledby="axe-modal-title"
                        onEscapeKeyDown={() => undefined}
                    >
                        <section>
                            <h2 id="axe-modal-title">Accessible dialog</h2>
                            <button type="button">Close</button>
                        </section>
                    </ModalShell>
                </div>
            );
        }

        const { container } = render(<Example />);
        const results = await axe.run(container);

        expect(results.violations).toEqual([]);
    });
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
                id="check-in"
                ariaLabelledBy="check-in-label"
            />
        );
        expect(screen.getByRole("button", { name: "Choose check-in" }))
            .toBeInTheDocument();
    });

    it("associates a date picker trigger with a visible field label", () => {
        render(
            <FormField
                label="Check-in"
                htmlFor="check-in"
            >
                <DatePicker
                    id="check-in"
                    ariaLabelledBy="check-in-label"
                    value=""
                    onChange={vi.fn()}
                    placeholder="Select check-in"
                />
            </FormField>
        );

        expect(document.querySelector("label")?.getAttribute("for"))
            .toBe("check-in");
        expect(screen.getByRole("button", { name: "Check-in" }))
            .toHaveAttribute("aria-labelledby", "check-in-label");
    });

    it("restores focus to the trigger after a modal closes", async () => {
        const user = userEvent.setup();

        function ModalExample() {
            const [open, setOpen] = useState(false);

            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>
                        Open dialog
                    </button>
                    {open && (
                        <ModalShell
                            aria-labelledby="modal-title"
                            onEscapeKeyDown={() => setOpen(false)}
                        >
                            <div>
                                <h2 id="modal-title">Example dialog</h2>
                                <button type="button" onClick={() => setOpen(false)}>
                                    Close
                                </button>
                            </div>
                        </ModalShell>
                    )}
                </>
            );
        }

        render(<ModalExample />);
        const trigger = screen.getByRole("button", { name: "Open dialog" });
        await user.click(trigger);
        expect(screen.getByRole("dialog", { name: "Example dialog" }))
            .toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Close" }));
        expect(trigger).toHaveFocus();
    });

    it("traps keyboard focus, closes on Escape, and prevents outside interaction", async () => {
        const user = userEvent.setup();
        function ModalExample() {
            const [open, setOpen] = useState(false);
            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>Open dialog</button>
                    {open && (
                        <ModalShell aria-labelledby="keyboard-dialog-title" onEscapeKeyDown={() => setOpen(false)}>
                            <section>
                                <h2 id="keyboard-dialog-title">Keyboard dialog</h2>
                                <button type="button">First action</button>
                                <button type="button">Last action</button>
                            </section>
                        </ModalShell>
                    )}
                </>
            );
        }

        render(<ModalExample />);
        const trigger = screen.getByRole("button", { name: "Open dialog" });
        await user.click(trigger);
        screen.getByRole("dialog", { name: "Keyboard dialog" });
        const first = screen.getByRole("button", { name: "First action" });
        const last = screen.getByRole("button", { name: "Last action" });
        expect(first).toHaveFocus();

        await user.tab({ shift: true });
        expect(last).toHaveFocus();
        await user.tab();
        expect(first).toHaveFocus();
        expect(document.body).toHaveStyle({ pointerEvents: "none" });
        expect(screen.getByRole("dialog", { name: "Keyboard dialog" })).toBeInTheDocument();

        await user.keyboard("{Escape}");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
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
