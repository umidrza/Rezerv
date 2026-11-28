import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../utils/getErrorMessage";

interface UseAsyncDataOptions<T> {
    fetchData: () => Promise<T>;
    dependencies: unknown[];
    fallbackError: string;
    initialData: T;
    enabled?: boolean;
}

export function useAsyncData<T>({
    fetchData,
    dependencies,
    fallbackError,
    initialData,
    enabled = true,
}: UseAsyncDataOptions<T>) {
    const [data, setData] = useState<T>(initialData);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const runLoad = useCallback(async (isActive: () => boolean) => {
        try {
            setLoading(true);
            setError("");

            const result = await fetchData();

            if (isActive()) setData(result);
        } catch (err) {
            if (isActive()) setError(getErrorMessage(err, fallbackError));
        } finally {
            if (isActive()) setLoading(false);
        }
    }, [fetchData, fallbackError]);

    const load = useCallback(() => runLoad(() => true), [runLoad]);

    useEffect(() => {
        let isActive = true;

        if (!enabled) {
            return () => {
                isActive = false;
            };
        }

        void Promise.resolve().then(() => {
            if (isActive) return runLoad(() => isActive);
        });

        return () => {
            isActive = false;
        };
        // Dependencies are supplied by the caller.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, dependencies);

    return { data, setData, loading: enabled && loading, error, setError, load };
}