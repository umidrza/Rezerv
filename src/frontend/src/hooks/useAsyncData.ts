import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../utils/getErrorMessage";

interface UseAsyncDataOptions<T> {
    fetchData: (signal: AbortSignal) => Promise<T>;
    fallbackError: string;
    initialData: T;
    enabled?: boolean;
}

export function useAsyncData<T>({
    fetchData,
    fallbackError,
    initialData,
    enabled = true,
}: UseAsyncDataOptions<T>) {
    const [data, setData] = useState<T>(initialData);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const activeControllerRef = useRef<AbortController | null>(null);
    const generationRef = useRef(0);

    const runLoad = useCallback(async (
        controller: AbortController,
        generation: number,
    ) => {
        try {
            setLoading(true);
            setError("");

            const result = await fetchData(controller.signal);

            if (
                !controller.signal.aborted &&
                generation === generationRef.current
            ) {
                setData(result);
            }
        } catch (err) {
            if (
                !controller.signal.aborted &&
                generation === generationRef.current
            ) {
                setError(getErrorMessage(err, fallbackError));
            }
        } finally {
            if (
                !controller.signal.aborted &&
                generation === generationRef.current
            ) {
                setLoading(false);
            }
        }
    }, [fetchData, fallbackError]);

    const load = useCallback(() => {
        activeControllerRef.current?.abort();

        const controller = new AbortController();
        const generation = ++generationRef.current;
        activeControllerRef.current = controller;

        return runLoad(controller, generation).finally(() => {
            if (activeControllerRef.current === controller) {
                activeControllerRef.current = null;
            }
        });
    }, [runLoad]);

    useEffect(() => {
        if (!enabled) {
            activeControllerRef.current?.abort();
            setLoading(false);
            setError("");
            return;
        }

        activeControllerRef.current?.abort();
        const controller = new AbortController();
        const generation = ++generationRef.current;
        activeControllerRef.current = controller;
        void runLoad(controller, generation);

        return () => {
            controller.abort();
            generationRef.current += 1;
            if (activeControllerRef.current === controller) {
                activeControllerRef.current = null;
            }
        };
    }, [enabled, runLoad]);

    return { data, setData, loading: enabled && loading, error, setError, load };
}