import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { RegistrationForm } from "../types/hotelRegistration";
import HotelRegistrationImagesStep from "./HotelRegistrationImagesStep";

function createForm(imageUrls: string[] = []): RegistrationForm {
  return {
    name: "",
    description: "",
    hotelType: "",
    starRating: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    city: "",
    country: "",
    facilities: [],
    checkInTime: "",
    checkOutTime: "",
    cancellationPolicy: "",
    houseRules: "",
    imageUrls,
  };
}

function renderImageStep({
  imageUrls = [],
  saving = false,
  uploadingImages = false,
}: {
  imageUrls?: string[];
  saving?: boolean;
  uploadingImages?: boolean;
} = {}) {
  return render(
    <HotelRegistrationImagesStep
      form={createForm(imageUrls)}
      newImageUrl=""
      saving={saving}
      uploadingImages={uploadingImages}
      onImageFilesChange={vi.fn()}
      onImageUrlChange={vi.fn()}
      onAddImage={vi.fn()}
      onRemoveImage={vi.fn()}
    />,
  );
}

describe("HotelRegistrationImagesStep", () => {
  it("disables image edits while uploading", () => {
    renderImageStep({ imageUrls: ["https://example.com/image.jpg"], uploadingImages: true });

    expect(screen.getByLabelText("Upload from device")).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Or add an image URL" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Image" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove image 1" })).toBeDisabled();
  });

  it("prevents adding images after reaching the ten-image limit", () => {
    renderImageStep({
      imageUrls: Array.from({ length: 10 }, (_, index) =>
        `https://example.com/image-${index + 1}.jpg`,
      ),
    });

    expect(screen.getByText(/Maximum of 10 images reached/)).toBeInTheDocument();
    expect(screen.getByLabelText("Upload from device")).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Or add an image URL" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Image" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove image 1" })).toBeEnabled();
  });

  it("shows how many image slots remain", () => {
    renderImageStep({
      imageUrls: Array.from({ length: 9 }, (_, index) =>
        `https://example.com/image-${index + 1}.jpg`,
      ),
    });

    expect(screen.getByText(/1 of 10 image slots remaining/)).toBeInTheDocument();
  });
});
