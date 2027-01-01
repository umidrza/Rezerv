import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import {
    createTestDashboard,
    createTestHotel,
    createTestUser,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import type { HotelRegistration } from "../types/hotelRegistration";
import MyHotelsPage from "./MyHotelsPage";

describe("MyHotelsPage", () => {
    it("loads the manager's hotels and saves edited hotel information", async () => {
        const hotel = createTestHotel({ name: "Original Hotel" });
        let updatedData: Record<string, unknown> | undefined;
        server.use(
            http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
                HttpResponse.json([hotel])
            ),
            http.get(`${API_BASE_URL}/dashboard/manager`, () =>
                HttpResponse.json(createTestDashboard())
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
        await user.click(screen.getByRole("button", {
            name: "Actions for Original Hotel",
        }));
        await user.click(screen.getByRole("button", { name: "Edit" }));

        const name = screen.getByDisplayValue("Original Hotel");
        await user.clear(name);
        await user.type(name, "Renamed Hotel");
        const generalTab = screen.getByRole("tab", {
            name: "General Information",
        });
        generalTab.focus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Location" }))
            .toHaveFocus();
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
            http.get(`${API_BASE_URL}/dashboard/manager`, () =>
                HttpResponse.json(createTestDashboard())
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

        await user.click(await screen.findByRole("button", {
            name: "Actions for Test Hotel",
        }));
        await user.click(screen.getByRole("button", { name: "Edit" }));
        const name = screen.getByDisplayValue("Test Hotel");
        await user.clear(name);
        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        expect(name).toBeInvalid();
        expect(updateCount).toBe(0);
    });

    it("filters properties and displays returned per-hotel analytics", async () => {
        const activeHotel = createTestHotel({
            id: "baku-hotel",
            name: "Baku City Hotel",
            city: "Baku",
            isActive: true,
            averageRating: 4.7,
            reviewCount: 12,
        });
        const inactiveHotel = createTestHotel({
            id: "mountain-hotel",
            name: "Mountain Retreat",
            city: "Quba",
            isActive: false,
        });
        const dashboard = createTestDashboard();
        dashboard.managerAnalytics!.propertyMetrics = [
            {
                hotelId: activeHotel.id,
                totalBookings: 18,
                totalRoomTypes: 3,
                totalRooms: 7,
                activeRooms: 7,
                occupiedRooms: 6,
                monthlyRevenue: 3250,
            },
        ];
        server.use(
            http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
                HttpResponse.json([inactiveHotel, activeHotel])
            ),
            http.get(`${API_BASE_URL}/dashboard/manager`, () =>
                HttpResponse.json(dashboard)
            ),
        );
        const user = userEvent.setup();

        renderWithProviders(<MyHotelsPage />, {
            user: createTestUser({ roles: ["HotelManager"] }),
        });

        expect(await screen.findByText("$3,250.00")).toBeInTheDocument();
        expect(screen.getByText("86%")).toBeInTheDocument();
        expect(screen.getByText("4.7 ★")).toBeInTheDocument();
        expect(screen.getByText("18")).toBeInTheDocument();
        expect(screen.getByText("Showing 2 of 2 properties")).toBeInTheDocument();

        await user.type(screen.getByRole("searchbox", { name: "Search hotels" }), "Mountain");

        expect(screen.getByRole("heading", { name: "Mountain Retreat" }))
            .toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Baku City Hotel" }))
            .not.toBeInTheDocument();
        expect(screen.getByText("Showing 1 of 2 properties")).toBeInTheDocument();
    });

    it("links managers to start and resume hotel registrations", async () => {
        const draft: HotelRegistration = {
            id: "registration-draft",
            managerId: "manager-1",
            hotelId: null,
            status: "Draft",
            adminNotes: null,
            createdAt: "2036-01-01T12:00:00Z",
            updatedAt: "2036-01-01T12:00:00Z",
            data: {
                name: "Caspian View",
                description: null,
                hotelType: null,
                starRating: null,
                contactEmail: null,
                contactPhone: null,
                address: null,
                city: null,
                country: null,
                facilities: [],
                checkInTime: null,
                checkOutTime: null,
                cancellationPolicy: null,
                houseRules: null,
                imageUrls: [],
            },
        };
        server.use(
            http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
                HttpResponse.json([])
            ),
            http.get(`${API_BASE_URL}/dashboard/manager`, () =>
                HttpResponse.json(createTestDashboard())
            ),
            http.get(`${API_BASE_URL}/hotel-registrations/mine`, () =>
                HttpResponse.json([draft])
            ),
        );

        renderWithProviders(<MyHotelsPage />, {
            user: createTestUser({ roles: ["HotelManager"] }),
        });

        expect(await screen.findByText("Caspian View")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Add New Hotel" }))
            .toHaveAttribute("href", "/my-hotels/new");
        expect(screen.getByRole("link", { name: "Continue Registration" }))
            .toHaveAttribute("href", "/my-hotels/new?draftId=registration-draft");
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
