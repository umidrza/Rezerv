interface EmptyStateProps {
    message: string;
    title?: string;
    className?: string;
    messageClassName?: string;
}

export default function EmptyState({
    message,
    title,
    className = "rounded-xl border border-border bg-card p-8 text-center text-muted-foreground shadow-sm",
    messageClassName,
}: EmptyStateProps) {
    return (
        <div className={className}>
            {title && <h2 className="font-semibold text-foreground">{title}</h2>}
            <p className={messageClassName || (title ? "mt-1 text-sm text-muted-foreground" : undefined)}>{message}</p>
        </div>
    );
}
