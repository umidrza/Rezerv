
const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5218/api";
const ASSET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, "");

export function getAssetUrl(assetUrl: string): string {
    if (
        assetUrl.startsWith("http://") ||
        assetUrl.startsWith("https://")
    ) {
        return assetUrl;
    }

    return `${ASSET_BASE_URL}${assetUrl}`;
}

export class ApiError extends Error {
    public readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

type ApiRequestOptions = Omit<RequestInit, "body" | "method">;
type QueryParamValue = string | number | boolean | null | undefined;
interface ApiErrorPayload {
    message?: string;
    detail?: string;
    errors?: Record<string, string[] | string>;
}

export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    signal?: AbortSignal
): Promise<T> {
    const headers = new Headers(options.headers);

    if (
        typeof options.body === "string" &&
        !headers.has("Content-Type")
    ) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers,
        signal: signal ?? options.signal,
    });

    if (response.status === 401) {
        if (
            endpoint !== "/auth/login" &&
            !endpoint.startsWith("/auth/two-factor/") &&
            endpoint !== "/auth/register" &&
            endpoint !== "/auth/me"
        ) {
            window.dispatchEvent(new Event("auth:unauthorized"));
        }

        const error = await response.json().catch(() => null) as ApiErrorPayload | null;
        throw new ApiError(
            error?.message || "Your session has expired. Please log in again.",
            response.status
        );
    }

    if (!response.ok) {
        const error = await response.json().catch(() => null) as ApiErrorPayload | null;
        const validationMessage = error?.errors
            ? Object.values(error.errors).flat()[0]
            : undefined;

        throw new ApiError(
            error?.message ||
                error?.detail ||
                validationMessage ||
                `Request failed with status ${response.status}.`,
            response.status
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json();
}

export function getJson<T>(
    endpoint: string,
    options: ApiRequestOptions = {}
): Promise<T> {
    return apiRequest<T>(endpoint, { ...options, method: "GET" });
}

function requestWithJsonBody<T>(
    method: "POST" | "PUT" | "PATCH" | "DELETE",
    endpoint: string,
    body?: unknown,
    options: ApiRequestOptions = {}
): Promise<T> {
    return apiRequest<T>(endpoint, {
        ...options,
        method,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
}

export function postJson<T>(
    endpoint: string,
    body?: unknown,
    options: ApiRequestOptions = {}
): Promise<T> {
    return requestWithJsonBody<T>("POST", endpoint, body, options);
}

export function putJson<T>(
    endpoint: string,
    body?: unknown,
    options: ApiRequestOptions = {}
): Promise<T> {
    return requestWithJsonBody<T>("PUT", endpoint, body, options);
}

export function patchJson<T>(
    endpoint: string,
    body?: unknown,
    options: ApiRequestOptions = {}
): Promise<T> {
    return requestWithJsonBody<T>("PATCH", endpoint, body, options);
}

export function deleteJson<T>(
    endpoint: string,
    body?: unknown,
    options: ApiRequestOptions = {}
): Promise<T> {
    return requestWithJsonBody<T>("DELETE", endpoint, body, options);
}

export function buildQueryString(
    params: Record<string, QueryParamValue>,
    options: { omitEmptyStrings?: boolean } = {}
): string {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (
            value !== undefined &&
            value !== null &&
            !(options.omitEmptyStrings && value === "")
        ) {
            queryParams.append(key, String(value));
        }
    });

    const query = queryParams.toString();
    return query ? `?${query}` : "";
}

export default API_BASE_URL;
