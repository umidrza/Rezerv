interface SupportEmailDetails {
  name: string;
  email: string;
  topic: string;
  message: string;
  bookingReference?: string;
}

export function buildSupportEmailUrl({
  name,
  email,
  topic,
  message,
  bookingReference,
}: SupportEmailDetails): string {
  const subject = encodeURIComponent(`[Rezerv Support] ${topic}`);
  const body = encodeURIComponent(
    [
      `Name: ${name}`,
      `Email: ${email}`,
      `Topic: ${topic}`,
      bookingReference ? `Booking reference: ${bookingReference}` : "",
      "",
      message,
    ]
      .filter((line) => line !== "")
      .join("\n"),
  );

  return `mailto:support@rezerv.travel?subject=${subject}&body=${body}`;
}
