export function toggleFacility(
  facilities: readonly string[],
  facility: string,
): string[] {
  return facilities.includes(facility)
    ? facilities.filter((item) => item !== facility)
    : [...facilities, facility];
}
