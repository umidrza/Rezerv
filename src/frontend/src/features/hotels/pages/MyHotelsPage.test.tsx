import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../services/api";
import { createTestHotel, createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import MyHotelsPage from "./MyHotelsPage";

describe("MyHotelsPage", () => {
    it("loads the manager's hotels and saves edited hotel information", async () => {
        const hotel = createTestHotel({ name: "Original Hotel" });
        let updatedData: Record<string, unknown> | undefined;
        server.use(
            http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
                HttpResponse.json([hotel])
            ),
            http.put(`${API_BASE_URL}/hotels/:hotelId`, async ({ request }) => {
                updatedData = await request.json() as Record<string, unknown>;
                return HttpResponse.json({
                    ...hotel,
                    name: "Renamed Hotel",
                    city: "Updated City",
                });
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<MyHotelsPage />, {
            user: createTestUser({ roles: ["HotelManager"] }),
        });

        expect(await screen.findByRole("heading", { name: "My Hotels" }))
            .toBeInTheDocument();
        expect(screen.getByText("Original Hotel")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Edit Hotel" }));

        const name = screen.getByDisplayValue("Original Hotel");
        await user.clear(name);
        await user.type(name, "Renamed Hotel");
        const city = screen.getByDisplayValue("Test City");
        await user.clear(city);
        await user.type(city, "Updated City");
        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        expect(await screen.findByText("Hotel updated successfully."))
            .toBeInTheDocument();
        expect(screen.getByText("Renamed Hotel")).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Edit Hotel" }))
            .not.toBeInTheDocument();
        expect(updatedData).toMatchObject({
            name: "Renamed Hotel",
            city: "Updated City",
            country: hotel.country,
            starRating: hotel.starRating,
        });
    });

    it("enforces required edit fields before sending an update", async () => {
        let updateCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
                HttpResponse.json([createTestHotel()])
            ),
            http.put(`${API_BASE_URL}/hotels/:hotelId`, () => {
                updateCount += 1;
                return HttpResponse.json(createTestHotel());
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<MyHotelsPage />, {
            user: createTestUser({ roles: ["HotelManager"] }),
        });

        await user.click(await screen.findByRole("button", { name: "Edit Hotel" }));
        const name = screen.getByDisplayValue("Test Hotel");
        await user.clear(name);
        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        expect(name).toBeInvalid();
        expect(updateCount).toBe(0);
    });

    it("displays authorization errors when the manager cannot load hotels", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
                HttpResponse.json(
                    { message: "You are not authorized to manage hotels." },
                    { status: 403 }
                )
            )
        );

        renderWithProviders(<MyHotelsPage />, {
            user: createTestUser({ roles: ["Customer"] }),
        });

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("You are not authorized to manage hotels.");
    });
});
