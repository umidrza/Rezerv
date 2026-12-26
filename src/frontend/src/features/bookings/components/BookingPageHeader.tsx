
import PageHeader from "../../../shared/components/layout/PageHeader";

interface BookingPageHeaderProps {
  title: string;
  description?: string;
}

export default function BookingPageHeader({
  title,
  description,
}: BookingPageHeaderProps) {
  return <PageHeader title={title} description={description} eyebrow="Reservations" />;
}
