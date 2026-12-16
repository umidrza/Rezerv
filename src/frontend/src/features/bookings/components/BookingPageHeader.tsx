
interface BookingPageHeaderProps {
  title: string;
  description?: string;
}

export default function BookingPageHeader({
  title,
  description,
}: BookingPageHeaderProps) {
  return (
    <div className="mb-7">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Reservations</p>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
        {title}
      </h1>

      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
