import { useEffect, useState } from "react";

interface UseAsyncDataOptions<T> {
    fetchData: () => Promise<T>;
    dependencies: unknown[];
    fallbackError: string;
    initialData: T;
}

export function useAsyncData<T>({
    fetchData,
    dependencies,
    fallbackError,
    initialData,
}: UseAsyncDataOptions<T>) {
    const [data, setData] = useState<T>(initialData);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isActive = true;

        async function load() {
            try {
                setLoading(true);
                setError("");

                const result = await fetchData();

                if (isActive) setData(result);
            } catch (err) {
                if (!isActive) return;

                setError(
                    err instanceof Error ? err.message : fallbackError
                );
            } finally {
                if (isActive) setLoading(false);
            }
        }

        void load();

        return () => {
            isActive = false;
        };
        // Dependencies are supplied by the caller.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, dependencies);

    return { data, setData, loading, error };
}