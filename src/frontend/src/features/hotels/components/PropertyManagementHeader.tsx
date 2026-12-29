import type { ReactNode } from "react";

interface PropertyManagementHeaderProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export default function PropertyManagementHeader({
  title,
  description,
  action,
}: PropertyManagementHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent-text">
          Property management
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
