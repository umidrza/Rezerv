import { getJson } from "../../../shared/api/client";
import type { Dashboard } from "../types/dashboard";

export function getAdminDashboard(signal?: AbortSignal): Promise<Dashboard> {
    return getJson<Dashboard>("/dashboard/admin", { signal });
}

export function getManagerDashboard(signal?: AbortSignal): Promise<Dashboard> {
    return getJson<Dashboard>("/dashboard/manager", { signal });
}

export function getCustomerDashboard(signal?: AbortSignal): Promise<Dashboard> {
    return getJson<Dashboard>("/dashboard/customer", { signal });
}