import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import { server } from "../../../test/mocks/server";
import { getCurrentUser } from "./authService";

describe("authentication API response contracts", () => {
  it("rejects a current-user response with invalid role data", async () => {
    server.use(
      http.get(`${API_BASE_URL}/auth/me`, () =>
        HttpResponse.json({
          id: "customer-1",
          email: "customer@example.com",
          name: "Jordan Lee",
          roles: "Customer",
        }),
      ),
    );

    await expect(getCurrentUser()).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      message: "The server returned an invalid response for /auth/me.",
    });
  });
});
