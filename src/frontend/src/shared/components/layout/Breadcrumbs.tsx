import { Link } from "react-router";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[12px] font-semibold tracking-[0.2px]">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1">
          {index > 0 && <span className="text-muted-foreground">/</span>}
          {item.to ? (
            <Link to={item.to} className={index === items.length - 1 ? "truncate text-foreground" : "text-muted-foreground hover:text-foreground"}>
              {item.label}
            </Link>
          ) : (
            <span className={index === items.length - 1 ? "truncate text-foreground" : "text-muted-foreground"}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
