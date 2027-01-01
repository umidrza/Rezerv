import { describe, expect, it } from "vitest";
import {
  getHttpUrlValidationError,
  isRegistrationImageUrl,
} from "./registrationImageUrl";

describe("registration image URLs", () => {
  it("accepts HTTP URLs and uploaded hotel image paths", () => {
    expect(getHttpUrlValidationError("https://images.example/hotel.jpg"))
      .toBeNull();
    expect(
      isRegistrationImageUrl(
        "/uploads/hotels/0123456789abcdef0123456789abcdef.webp",
      ),
    ).toBe(true);
  });

  it("distinguishes malformed URLs from unsupported protocols", () => {
    expect(getHttpUrlValidationError("not a URL")).toBe("format");
    expect(getHttpUrlValidationError("ftp://images.example/hotel.jpg"))
      .toBe("protocol");
    expect(isRegistrationImageUrl("ftp://images.example/hotel.jpg"))
      .toBe(false);
  });
});
