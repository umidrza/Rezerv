import { getJson } from "../../../shared/api/client";
import type { Dashboard } from "../types/dashboard";

export function getAdminDashboard(): Promise<Dashboard> {
    return getJson<Dashboard>("/dashboard/admin");
}

export function getManagerDashboard(signal?: AbortSignal): Promise<Dashboard> {
    return getJson<Dashboard>("/dashboard/manager", { signal });
}

export function getCustomerDashboard(): Promise<Dashboard> {
    return getJson<Dashboard>("/dashboard/customer");
}