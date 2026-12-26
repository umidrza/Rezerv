import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, delay, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { server } from "../../../test/mocks/server";
import { useBookingActions } from "./useBookingActions";

describe("useBookingActions", () => {
    it.each(["approve", "reject", "cancel"] as const)(
        "executes the %s action through the booking API",
        async (action) => {
            let requestUrl = "";
            server.use(
                http.put(
                    `${API_BASE_URL}/bookings/:bookingId/${action}`,
                    ({ request }) => {
                        requestUrl = request.url;
                        return new HttpResponse(null, { status: 204 });
                    }
                )
            );
            const { result } = renderHook(() => useBookingActions());

            let succeeded = false;
            await act(async () => {
                succeeded = await result.current.executeAction("booking-1", action);
            });

            expect(succeeded).toBe(true);
            expect(requestUrl).toContain(`/bookings/booking-1/${action}`);
            expect(result.current.error).toBe("");
            expect(result.current.processingBookingId).toBeNull();
            expect(result.current.processingAction).toBeNull();
        }
    );

    it("returns an API failure without reporting the action as successful", async () => {
        server.use(
            http.put(`${API_BASE_URL}/bookings/:bookingId/approve`, () =>
                HttpResponse.json(
                    { message: "Only the assigned manager may approve." },
                    { status: 403 }
                )
            )
        );
        const { result } = renderHook(() => useBookingActions());

        let succeeded = true;
        await act(async () => {
            succeeded = await result.current.executeAction("booking-1", "approve");
        });

        expect(succeeded).toBe(false);
        expect(result.current.error)
            .toBe("Only the assigned manager may approve.");
        expect(result.current.processingBookingId).toBeNull();
    });

    it("rejects a second action while another booking action is in progress", async () => {
        let firstActionFinished = false;
        let requestCount = 0;
        server.use(
            http.put(`${API_BASE_URL}/bookings/:bookingId/approve`, async () => {
                requestCount += 1;
                await delay(80);
                firstActionFinished = true;
                return new HttpResponse(null, { status: 204 });
            }),
            http.put(`${API_BASE_URL}/bookings/:bookingId/reject`, () => {
                requestCount += 1;
                return new HttpResponse(null, { status: 204 });
            })
        );
        const { result } = renderHook(() => useBookingActions());

        let firstAction!: Promise<boolean>;
        act(() => {
            firstAction = result.current.executeAction("booking-1", "approve");
        });
        await waitFor(() => {
            expect(result.current.processingBookingId).toBe("booking-1");
        });

        let secondAction = true;
        await act(async () => {
            secondAction = await result.current.executeAction("booking-2", "reject");
        });

        expect(secondAction).toBe(false);
        expect(result.current.error).toBe("Unable to process this booking.");
        expect(requestCount).toBe(1);

        await act(async () => {
            expect(await firstAction).toBe(true);
        });
        expect(firstActionFinished).toBe(true);
        expect(result.current.processingBookingId).toBeNull();
    });
});
