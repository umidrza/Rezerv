interface SuccessMessageProps {
    message: string;
    className?: string;
}

const defaultClassName =
    "rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700";

export default function SuccessMessage({
    message,
    className = defaultClassName,
}: SuccessMessageProps) {
    if (!message) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className={className}
        >
            {message}
        </div>
    );
}
