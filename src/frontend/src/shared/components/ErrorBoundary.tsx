import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

export default class ErrorBoundary extends Component<
    ErrorBoundaryProps,
    ErrorBoundaryState
> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("An unexpected application error occurred.", error, errorInfo);
    }

    private reset = () => {
        this.setState({ hasError: false });
    };

    render() {
        if (this.state.hasError) {
            return (
                <section className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
                    <section
                        role="alert"
                        aria-live="assertive"
                        className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center text-card-foreground shadow-sm"
                    >
                        <h1 className="text-2xl font-bold text-foreground">
                            Something went wrong
                        </h1>
                        <p className="mt-3 text-muted-foreground">
                            An unexpected error occurred. You can try again or return home.
                        </p>
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
                            <button
                                type="button"
                                onClick={this.reset}
                                className="rounded-lg bg-brand-primary px-5 py-3 font-semibold text-brand-primary-foreground hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                Try Again
                            </button>
                            <a
                                href="/"
                                className="rounded-lg border border-input px-5 py-3 font-semibold text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                Back to Home
                            </a>
                        </div>
                    </section>
                </section>
            );
        }

        return this.props.children;
    }
}
