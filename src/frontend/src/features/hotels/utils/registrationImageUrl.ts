const uploadedHotelImagePath =
  /^\/uploads\/hotels\/[0-9a-f]{32}\.(?:jpe?g|png|webp)$/i;

export type HttpUrlValidationError = "format" | "protocol";

export function getHttpUrlValidationError(
  value: string,
): HttpUrlValidationError | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:"
      ? null
      : "protocol";
  } catch {
    return "format";
  }
}

export function isRegistrationImageUrl(value: string): boolean {
  return (
    uploadedHotelImagePath.test(value) ||
    getHttpUrlValidationError(value) === null
  );
}
