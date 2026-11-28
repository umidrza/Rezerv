
interface ErrorMessageProps {
    message: string;
    className?: string;
    ariaLive?: "off" | "polite" | "assertive";
}

const defaultClassName =
    "rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600";

export default function ErrorMessage({
    message,
    className = defaultClassName,
    ariaLive,
}: ErrorMessageProps) {
    if (!message) return null;

    return (
        <div
            role="alert"
            aria-live={ariaLive}
            className={className}
        >
            {message}
        </div>
    );
}
