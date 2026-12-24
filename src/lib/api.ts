// The single typed API client for CropWater. Every screen reads data through `api`.
//
// - VITE_API_BASE_URL set: requests go to that backend (FastAPI) and no mock code is loaded.
// - VITE_API_BASE_URL unset: the mock in ./mock is loaded on demand and serves generated data.
//
// Routes follow the contract exactly. Two additions the UI needs:
// - every route accepts an optional `season` query parameter (the season selector);
// - GET /api/canals.geojson returns the canal lines for the canal overlay.
import type {
  CanalCollection,
  FieldCollection,
  FieldDetail,
  Meta,
  PipelineStatus,
  Summary,
  SummaryParams,
  WindowState,
  ZonesSummary,
} from "./types";

export interface CropWaterApi {
  /** GET /api/meta */
  getMeta(season?: string): Promise<Meta>;
  /** GET /api/fields.geojson */
  getFields(season?: string): Promise<FieldCollection>;
  /** GET /api/canals.geojson */
  getCanals(): Promise<CanalCollection>;
  /** GET /api/windows/{w}/state */
  getWindowState(window: number, season?: string): Promise<WindowState>;
  /** GET /api/fields/{id} */
  getField(id: number, season?: string): Promise<FieldDetail>;
  /** GET /api/summary?window=&zone=&crop= */
  getSummary(params: SummaryParams, season?: string): Promise<Summary>;
  /** GET /api/zones/summary?window= */
  getZonesSummary(window: number, season?: string): Promise<ZonesSummary>;
  /** GET /api/pipeline/status */
  getPipelineStatus(): Promise<PipelineStatus>;
  /** GET /api/model-card (markdown) */
  getModelCard(): Promise<string>;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const BASE_URL = (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.replace(/\/+$/, "");
export const USING_MOCK = !BASE_URL;

function url(path: string, query: Record<string, string | number | undefined> = {}) {
  const qs = Object.entries(query)
    .filter((e): e is [string, string | number] => e[1] !== undefined && e[1] !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `${BASE_URL}${path}${qs ? `?${qs}` : ""}`;
}

async function request(input: string) {
  let res: Response;
  try {
    res = await fetch(input, { headers: { Accept: "application/json, text/markdown" } });
  } catch {
    throw new ApiError("The CropWater API could not be reached.", 0);
  }
  if (!res.ok) throw new ApiError(`The CropWater API answered ${res.status} for ${input}`, res.status);
  return res;
}
const json = async <T>(input: string) => (await (await request(input)).json()) as T;

const realApi: CropWaterApi = {
  getMeta: (season) => json(url("/api/meta", { season })),
  getFields: (season) => json(url("/api/fields.geojson", { season })),
  getCanals: () => json(url("/api/canals.geojson")),
  getWindowState: (w, season) => json(url(`/api/windows/${w}/state`, { season })),
  getField: (id, season) => json(url(`/api/fields/${id}`, { season })),
  getSummary: (p, season) => json(url("/api/summary", { window: p.window, zone: p.zone, crop: p.crop, season })),
  getZonesSummary: (w, season) => json(url("/api/zones/summary", { window: w, season })),
  getPipelineStatus: () => json(url("/api/pipeline/status")),
  getModelCard: async () => {
    const res = await request(url("/api/model-card"));
    const text = await res.text();
    try {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === "string") return parsed;
      if (parsed && typeof parsed === "object" && "markdown" in parsed) return String(parsed.markdown);
    } catch {
      // plain markdown body
    }
    return text;
  },
};

let mockPromise: Promise<CropWaterApi> | undefined;
const mock = () => (mockPromise ??= import("./mock").then((m) => m.mockApi));

const lazyMock: CropWaterApi = {
  getMeta: async (...a) => (await mock()).getMeta(...a),
  getFields: async (...a) => (await mock()).getFields(...a),
  getCanals: async (...a) => (await mock()).getCanals(...a),
  getWindowState: async (...a) => (await mock()).getWindowState(...a),
  getField: async (...a) => (await mock()).getField(...a),
  getSummary: async (...a) => (await mock()).getSummary(...a),
  getZonesSummary: async (...a) => (await mock()).getZonesSummary(...a),
  getPipelineStatus: async (...a) => (await mock()).getPipelineStatus(...a),
  getModelCard: async (...a) => (await mock()).getModelCard(...a),
};

export const api: CropWaterApi = BASE_URL ? realApi : lazyMock;
