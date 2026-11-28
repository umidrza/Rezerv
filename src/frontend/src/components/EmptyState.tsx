interface EmptyStateProps {
    message: string;
    className?: string;
    messageClassName?: string;
}

export default function EmptyState({
    message,
    className = "rounded-xl bg-white p-8 text-center text-slate-500 shadow",
    messageClassName,
}: EmptyStateProps) {
    return (
        <div className={className}>
            <p className={messageClassName}>{message}</p>
        </div>
    );
}
