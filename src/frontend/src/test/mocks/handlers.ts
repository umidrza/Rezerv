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
    http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
        HttpResponse.json([])
    ),
];
