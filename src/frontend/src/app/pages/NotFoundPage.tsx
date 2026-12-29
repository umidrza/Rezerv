import { Link } from "react-router";

import { routes } from "../../shared/routing/routes";

export default function NotFoundPage() {
    return (
        <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
            <h1 className="text-8xl font-bold text-brand-primary">
                404
            </h1>

            <h2 className="mt-4 text-2xl font-bold text-foreground">
                Page not found
            </h2>

            <p className="mt-3 max-w-md text-muted-foreground">
                Sorry, the page you're looking for doesn't exist or may have
                been moved.
            </p>

            <Link
                to={routes.home}
                className="mt-8 rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-6 py-3 font-semibold text-white transition hover:bg-brand-primary-dark"
            >
                Back to home
            </Link>
        </div>
    );
}
