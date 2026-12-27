import { HttpResponse, http } from "msw";
import API_BASE_URL from "../../shared/api/client";

export const handlers = [
    http.get(`${API_BASE_URL}/auth/me`, () =>
        HttpResponse.json(
            { message: "Unauthenticated." },
            { status: 401 }
        )
    ),
    http.post(`${API_BASE_URL}/auth/logout`, () =>
        new HttpResponse(null, { status: 204 })
    ),
    http.get(`${API_BASE_URL}/account-settings`, () =>
        HttpResponse.json({
            language: "en",
            currency: "USD",
            twoFactorEnabled: false,
            email: "guest@example.test",
            emailConfirmed: true,
            phoneNumber: null,
            phoneNumberConfirmed: false,
        })
    ),
    http.get(`${API_BASE_URL}/hotels`, () => HttpResponse.json([])),
    http.get(`${API_BASE_URL}/hotels/search`, () =>
        HttpResponse.json({
            items: [],
            page: 1,
            pageSize: 12,
            totalCount: 0,
            totalPages: 0,
        })
    ),
    http.get(`${API_BASE_URL}/hotel-registrations/mine`, () =>
        HttpResponse.json([])
    ),
    http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json({
            items: [],
            totalCount: 0,
            unreadCount: 0,
            bookingCount: 0,
            priceAlertCount: 0,
            securityCount: 0,
        })
    ),
    http.get(`${API_BASE_URL}/notifications/unread-count`, () =>
        HttpResponse.json({ unreadCount: 0 })
    ),
    http.get(`${API_BASE_URL}/notifications/preferences`, () =>
        HttpResponse.json({
            bookingNotificationsEnabled: true,
            priceAlertsEnabled: true,
            seasonalOffersEnabled: false,
            securityNotificationsEnabled: true,
        })
    ),
    http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
        HttpResponse.json([])
    ),
];
