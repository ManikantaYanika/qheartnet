import type {
  Architecture, DatasetStats, FeatureMeta, Health, HistoryItem, Metrics, PatientInput, Prediction,
} from "./types";
import { accessToken } from "./supabase";

// Empty in development: Vite proxies /api to the local FastAPI server.
const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function describe(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => (d && typeof d === "object" && "msg" in d ? String(d.msg) : String(d))).join("; ");
  }
  return "Unexpected server response";
}

async function request<T>(path: string, init?: RequestInit, auth = false): Promise<T> {
  let res: Response;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = await accessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Cannot reach the QHeartNet server. It may be starting up, so please retry in a moment.");
  }
  if (res.status === 401) throw new ApiError(401, "Your session has expired. Please sign in again.");
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      message = describe((await res.json()).detail);
    } catch {
      /* keep the generic message */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return null as T;
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<Health>("/api/health"),
  features: () => request<FeatureMeta[]>("/api/features"),
  datasetStats: () => request<DatasetStats>("/api/dataset/stats"),
  metrics: () => request<Metrics>("/api/model/metrics"),
  architecture: () => request<Architecture>("/api/model/architecture"),
  circuitImageUrl: `${BASE}/api/model/circuit.png`,
  predict: (input: PatientInput, save = true, label?: string) => {
    const q = new URLSearchParams();
    if (!save) q.set("save", "false");
    if (save && label?.trim()) q.set("label", label.trim());
    const qs = q.toString();
    return request<Prediction>(`/api/predict${qs ? `?${qs}` : ""}`, { method: "POST", body: JSON.stringify(input) }, true);
  },
  history: (limit = 10) => request<HistoryItem[]>(`/api/predictions?limit=${limit}`, undefined, true),
  deletePrediction: (id: string) => request<null>(`/api/predictions/${id}`, { method: "DELETE" }, true),
};
