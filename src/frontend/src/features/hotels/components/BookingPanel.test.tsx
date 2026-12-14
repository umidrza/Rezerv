import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addDays, format, startOfDay } from "date-fns";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { useState } from "react";
import BookingPanel from "./BookingPanel";

describe("BookingPanel", () => {
    it("renders date, guest, availability, and booking controls", () => {
        render(<BookingPanelHarness />);

        expect(screen.getByRole("heading", { name: "Request a booking" }))
            .toBeInTheDocument();
        expect(screen.getByRole("button", {
            name: "Select check-in date",
        })).toBeInTheDocument();
        expect(screen.getByRole("button", {
            name: "Select check-out date",
        })).toBeInTheDocument();
        expect(screen.getByRole("spinbutton")).toHaveValue(1);
        expect(screen.getByRole("button", { name: "Check availability" }))
            .toBeEnabled();
        expect(screen.getByRole("button", { name: "Request booking" }))
            .toBeEnabled();
    });

    it("selects check-in and check-out dates using the date pickers", async () => {
        const user = userEvent.setup();
        const checkIn = startOfDay(new Date());
        const checkOut = addDays(checkIn, 2);

        render(<BookingPanelHarness />);

        await selectDate(user, "Select check-in date", checkIn);
        await selectDate(user, "Select check-out date", checkOut);

        expect(screen.getByLabelText("Selected dates"))
            .toHaveTextContent(
                `${format(checkIn, "yyyy-MM-dd")} / ${format(checkOut, "yyyy-MM-dd")}`
            );
        expect(screen.getByRole("button", {
            name: format(checkIn, "dd MMM yyyy"),
        })).toBeInTheDocument();
        expect(screen.getByRole("button", {
            name: format(checkOut, "dd MMM yyyy"),
        })).toBeInTheDocument();
    });

    it("disables past dates and clears checkout when a later check-in is selected", async () => {
        const user = userEvent.setup();
        const today = startOfDay(new Date());
        const tomorrow = addDays(today, 1);
        const laterCheckIn = addDays(today, 3);

        render(
            <BookingPanelHarness
                initialCheckIn={format(today, "yyyy-MM-dd")}
                initialCheckOut={format(tomorrow, "yyyy-MM-dd")}
            />
        );

        await user.click(screen.getByRole("button", {
            name: format(today, "dd MMM yyyy"),
        }));
        const yesterdayButton = getCalendarDayButton(addDays(today, -1));
        expect(yesterdayButton).toBeDisabled();

        await user.click(getCalendarDayButton(laterCheckIn));

        expect(screen.getByLabelText("Selected dates"))
            .toHaveTextContent(`${format(laterCheckIn, "yyyy-MM-dd")} /`);
        expect(screen.getByRole("button", {
            name: "Select check-out date",
        })).toBeInTheDocument();
    });

    it("keeps the guest count at least one", async () => {
        render(<BookingPanelHarness />);

        const guests = screen.getByRole("spinbutton");
        fireEvent.change(guests, { target: { value: "0" } });

        expect(guests).toHaveValue(1);
    });

    it("shows availability status and booking errors", () => {
        const onCheckAvailability = vi.fn();
        const onRequestBooking = vi.fn();

        render(
            <BookingPanel
                checkIn=""
                setCheckIn={vi.fn()}
                checkOut=""
                setCheckOut={vi.fn()}
                numberOfGuests={1}
                setNumberOfGuests={vi.fn()}
                availabilityLoading={false}
                availabilityConfirmed
                availabilityMessage="This room is available for your selected dates."
                bookingLoading={false}
                error="The booking request failed."
                onCheckAvailability={onCheckAvailability}
                onRequestBooking={onRequestBooking}
            />
        );

        expect(screen.getByText(
            "This room is available for your selected dates."
        )).toBeInTheDocument();
        expect(screen.getByRole("alert"))
            .toHaveTextContent("The booking request failed.");
    });

    it("invokes availability and booking actions", async () => {
        const user = userEvent.setup();
        const onCheckAvailability = vi.fn();
        const onRequestBooking = vi.fn();

        render(
            <BookingPanel
                checkIn=""
                setCheckIn={vi.fn()}
                checkOut=""
                setCheckOut={vi.fn()}
                numberOfGuests={1}
                setNumberOfGuests={vi.fn()}
                availabilityLoading={false}
                availabilityConfirmed={false}
                availabilityMessage=""
                bookingLoading={false}
                error=""
                onCheckAvailability={onCheckAvailability}
                onRequestBooking={onRequestBooking}
            />
        );

        await user.click(screen.getByRole("button", {
            name: "Check availability",
        }));
        await user.click(screen.getByRole("button", {
            name: "Request booking",
        }));

        expect(onCheckAvailability).toHaveBeenCalledOnce();
        expect(onRequestBooking).toHaveBeenCalledOnce();
    });
});

async function selectDate(
    user: ReturnType<typeof userEvent.setup>,
    triggerName: string,
    date: Date
) {
    await user.click(screen.getByRole("button", { name: triggerName }));
    await user.click(getCalendarDayButton(date));
}

function getCalendarDayButton(date: Date) {
    const calendarDay = document.querySelector<HTMLButtonElement>(
        `[data-day="${date.toLocaleDateString()}"]`
    );
    if (!calendarDay) {
        throw new Error(`Could not find calendar day ${date.toLocaleDateString()}.`);
    }

    return calendarDay;
}

function BookingPanelHarness({
    initialCheckIn = "",
    initialCheckOut = "",
}: {
    initialCheckIn?: string;
    initialCheckOut?: string;
}) {
    const [checkIn, setCheckIn] = useState(initialCheckIn);
    const [checkOut, setCheckOut] = useState(initialCheckOut);
    const [numberOfGuests, setNumberOfGuests] = useState(1);

    return (
        <>
            <BookingPanel
                checkIn={checkIn}
                setCheckIn={setCheckIn}
                checkOut={checkOut}
                setCheckOut={setCheckOut}
                numberOfGuests={numberOfGuests}
                setNumberOfGuests={setNumberOfGuests}
                availabilityLoading={false}
                availabilityConfirmed={false}
                availabilityMessage=""
                bookingLoading={false}
                error=""
                onCheckAvailability={vi.fn()}
                onRequestBooking={vi.fn()}
            />
            <output aria-label="Selected dates">
                {checkIn} / {checkOut}
            </output>
        </>
    );
}
