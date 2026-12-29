
interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({
  message = "Loading...",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="py-12 text-center text-muted-foreground"
    >
      {message}
    </div>
  );
}
