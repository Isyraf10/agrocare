import type {
  CropCycle,
  CycleCreateInput,
  DistrictQuota,
  MilestoneCreateInput,
  MilestoneRecord,
  Plot,
  PlotCreateInput
} from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiHttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(new URL(path, API_BASE_URL), {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers }
  });

  if (!response.ok) {
    throw new ApiHttpError(response.status, `API request failed (${response.status}): ${await response.text()}`);
  }

  return response.json() as Promise<T>;
}

export function fetchPlots(): Promise<Plot[]> {
  return apiRequest<Plot[]>("/api/v1/plots");
}

export function createPlot(payload: PlotCreateInput): Promise<Plot> {
  return apiRequest<Plot>("/api/v1/plots", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchCycles(): Promise<CropCycle[]> {
  return apiRequest<CropCycle[]>("/api/v1/cycles");
}

export function createCycle(payload: CycleCreateInput): Promise<CropCycle> {
  return apiRequest<CropCycle>("/api/v1/cycles", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchMilestones(): Promise<MilestoneRecord[]> {
  return apiRequest<MilestoneRecord[]>("/api/v1/milestones");
}

export function createMilestone(payload: MilestoneCreateInput): Promise<MilestoneRecord> {
  return apiRequest<MilestoneRecord>("/api/v1/milestones", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchQuotas(): Promise<DistrictQuota[]> {
  return apiRequest<DistrictQuota[]>("/api/v1/quotas");
}
