export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function validateImageFiles(files: File[]): string | null {
  const invalid = files.find(
    (file) =>
      !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type) ||
      file.size > MAX_IMAGE_SIZE_BYTES,
  );

  if (!invalid) return null;
  return "Use JPG, PNG, or WebP images smaller than 5 MB.";
}
