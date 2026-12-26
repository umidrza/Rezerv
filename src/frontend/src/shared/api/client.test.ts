import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpResponse, http } from "msw";
import API_BASE_URL, {
    buildQueryString,
    deleteJson,
    getJson,
    getAssetUrl,
    postJson,
} from "./client";
import { server } from "../../test/mocks/server";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("API helpers", () => {
    it("sends typed JSON requests through the shared request handler", async () => {
        const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
            new Response(JSON.stringify({ id: "created" }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            postJson<{ id: string }>("/items", { name: "Example" })
        ).resolves.toEqual({ id: "created" });

        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toContain("/items");
        expect(options).toMatchObject({
            method: "POST",
            credentials: "include",
            body: JSON.stringify({ name: "Example" }),
        });
        expect(new Headers(options?.headers).get("Content-Type"))
            .toBe("application/json");
    });

    it("builds query strings with optional empty-value filtering", () => {
        expect(
            buildQueryString({
                search: "a hotel",
                page: 2,
                includeInactive: false,
                empty: "",
                omitted: undefined,
            })
        ).toBe("?search=a+hotel&page=2&includeInactive=false&empty=");

        expect(
            buildQueryString(
                { empty: "", omitted: undefined },
                { omitEmptyStrings: true }
            )
        ).toBe("");
    });

    it("resolves relative assets and leaves absolute asset URLs unchanged", () => {
        const assetBaseUrl = API_BASE_URL.replace(/\/api\/?$/, "");

        expect(getAssetUrl("/uploads/hotel.jpg"))
            .toBe(`${assetBaseUrl}/uploads/hotel.jpg`);
        expect(getAssetUrl("https://cdn.example.com/hotel.jpg"))
            .toBe("https://cdn.example.com/hotel.jpg");
    });

    it("preserves empty 204 responses for no-body JSON methods", async () => {
        const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
            new Response(null, { status: 204 })
        );
        vi.stubGlobal("fetch", fetchMock);

        await expect(deleteJson<void>("/items/created")).resolves.toBeUndefined();
        expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
    });

    it("converts API error responses into ApiError with the server message", async () => {
        server.use(
            http.get(`${API_BASE_URL}/failure`, () =>
                HttpResponse.json(
                    { detail: "Service temporarily unavailable." },
                    { status: 503 }
                )
            )
        );

        await expect(getJson("/failure")).rejects.toMatchObject({
            name: "ApiError",
            message: "Service temporarily unavailable.",
            status: 503,
        });
    });
});
