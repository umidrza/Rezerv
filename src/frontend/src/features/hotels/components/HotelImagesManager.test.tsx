import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import API_BASE_URL from "../../../services/api";
import { createTestHotelImage } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelImagesManager from "./HotelImagesManager";

const existingImages = [
    createTestHotelImage({
        id: "image-1",
        imageUrl: "/one.jpg",
    }),
    createTestHotelImage({
        id: "image-2",
        imageUrl: "/two.jpg",
    }),
];

describe("HotelImagesManager", () => {
    it("uploads an image through the API and adds it to the gallery", async () => {
        let uploadContentType = "";
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json(existingImages)
            ),
            http.post(`${API_BASE_URL}/hotel-images`, ({ request }) => {
                uploadContentType = request.headers.get("content-type") ?? "";
                return HttpResponse.json(createTestHotelImage({
                    id: "image-3",
                    imageUrl: "/three.jpg",
                }));
            })
        );
        const user = userEvent.setup();

        renderManager();

        expect(await screen.findAllByRole("img", { name: "Hotel gallery image" }))
            .toHaveLength(2);
        const file = new File(["image bytes"], "hotel.png", {
            type: "image/png",
        });
        await user.upload(screen.getByLabelText("Upload Image"), file);

        expect(await screen.findByText("Image uploaded successfully."))
            .toBeInTheDocument();
        expect(screen.getAllByRole("img", { name: "Hotel gallery image" })).toHaveLength(3);
        expect(uploadContentType).toContain("multipart/form-data");
    });

    it("sets a selected image as primary and reflects the update", async () => {
        let primaryRequestUrl = "";
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json(existingImages)
            ),
            http.put(
                `${API_BASE_URL}/hotel-images/:hotelId/:imageId/primary`,
                ({ request }) => {
                    primaryRequestUrl = request.url;
                    return new HttpResponse(null, { status: 204 });
                }
            )
        );
        const user = userEvent.setup();

        renderManager();
        await screen.findAllByRole("img", { name: "Hotel gallery image" });
        await user.click(screen.getByRole("button", { name: "Set as Primary" }));

        expect(await screen.findByText("Primary image updated successfully."))
            .toBeInTheDocument();
        expect(primaryRequestUrl).toContain("/hotel-1/image-2/primary");
        expect(screen.getByText("Primary Image")).toBeInTheDocument();
    });

    it("asks for confirmation before deleting an image", async () => {
        let deletedUrl = "";
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json(existingImages)
            ),
            http.delete(
                `${API_BASE_URL}/hotel-images/:hotelId/:imageId`,
                ({ request }) => {
                    deletedUrl = request.url;
                    return new HttpResponse(null, { status: 204 });
                }
            )
        );
        vi.spyOn(window, "confirm").mockReturnValue(true);
        const user = userEvent.setup();

        renderManager();
        expect(await screen.findAllByRole("img", { name: "Hotel gallery image" }))
            .toHaveLength(2);
        await user.click(screen.getAllByRole("button", {
            name: "Delete Image",
        })[0]);

        expect(window.confirm).toHaveBeenCalledWith(
            "Are you sure you want to delete this image?"
        );
        expect(deletedUrl).toContain("/hotel-1/image-1");
        expect(await screen.findByText("Image deleted successfully."))
            .toBeInTheDocument();
        expect(screen.getAllByRole("img", { name: "Hotel gallery image" })).toHaveLength(1);
    });

    it("shows authorization errors returned by the image API", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json([])
            ),
            http.post(`${API_BASE_URL}/hotel-images`, () =>
                HttpResponse.json(
                    { message: "You cannot manage this hotel's images." },
                    { status: 403 }
                )
            )
        );
        const user = userEvent.setup();

        renderManager();
        await screen.findByText("No images uploaded yet.");
        await user.upload(
            screen.getByLabelText("Upload Image"),
            new File(["bytes"], "hotel.png", { type: "image/png" })
        );

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("You cannot manage this hotel's images.");
    });

    it("rejects images larger than five megabytes before sending them", async () => {
        let uploadRequestCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json([])
            ),
            http.post(`${API_BASE_URL}/hotel-images`, () => {
                uploadRequestCount += 1;
                return HttpResponse.json(createTestHotelImage());
            })
        );
        vi.spyOn(window, "alert").mockImplementation(() => {});

        renderManager();
        await screen.findByText("No images uploaded yet.");

        const file = new File(
            [new Uint8Array(5 * 1024 * 1024 + 1)],
            "large.png",
            { type: "image/png" }
        );
        await userEvent.upload(screen.getByLabelText("Upload Image"), file);

        expect(window.alert).toHaveBeenCalledWith(
            "Image size cannot exceed 5 MB."
        );
        expect(uploadRequestCount).toBe(0);
    });
});

function renderManager() {
    return renderWithProviders(
        <HotelImagesManager
            hotelId="hotel-1"
            hotelName="Hotel"
            primaryImageId="image-1"
        />
    );
}
