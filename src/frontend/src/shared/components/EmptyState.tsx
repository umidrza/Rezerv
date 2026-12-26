interface EmptyStateProps {
    message: string;
    title?: string;
    className?: string;
    messageClassName?: string;
}

export default function EmptyState({
    message,
    title,
    className = "rounded-xl bg-white p-8 text-center text-slate-500 shadow",
    messageClassName,
}: EmptyStateProps) {
    return (
        <div className={className}>
            {title && <h2 className="font-semibold text-slate-800">{title}</h2>}
            <p className={messageClassName || (title ? "mt-1 text-sm text-slate-500" : undefined)}>{message}</p>
        </div>
    );
}
