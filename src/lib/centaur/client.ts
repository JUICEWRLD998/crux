import type {
  AssetClass,
  CentaurAsset,
  CentaurAssetThesesResponse,
  CentaurEnvelope,
  CentaurOpenPosition,
  CentaurPositionRow,
  CentaurSourceMessage,
  CentaurThesisDetail,
  CentaurThesisSummary,
  CentaurTradeView,
  CrowdFadeRow,
  Direction,
  EarlyOpportunityRow,
  LeadersBookResponse,
  SmartMoneyRow,
  SpecialistIdeaRow,
  ThesisFeedbackRequest,
  ThesisSide,
  TraderPerformanceQueryResponse,
  TrendingSignalRow,
} from "./types";

export class CentaurApiError extends Error {
  status: number;
  code: string;
  requestId?: string;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code: string,
    requestId?: string,
    details?: unknown
  ) {
    super(message);
    this.name = "CentaurApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  staleUntil: number;
}

const DEFAULT_BASE_URL = "https://api.centaur.io";

class TtlCache {
  private map = new Map<string, CacheEntry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();

  async getOrFetch<T>(
    key: string,
    ttlMs: number,
    fetcher: () => Promise<T>
  ): Promise<T> {
    const now = Date.now();
    const existing = this.map.get(key) as CacheEntry<T> | undefined;

    if (existing && now < existing.expiresAt) {
      return existing.value;
    }

    // Stale-while-revalidate: serve slightly stale entry immediately while refreshing
    if (existing && now < existing.staleUntil) {
      if (!this.inflight.has(key)) {
        const refresh = fetcher()
          .then((val) => {
            this.set(key, val, ttlMs);
            return val;
          })
          .catch(() => existing.value)
          .finally(() => {
            this.inflight.delete(key);
          });
        this.inflight.set(key, refresh);
      }
      return existing.value;
    }

    const pending = this.inflight.get(key) as Promise<T> | undefined;
    if (pending) return pending;

    const promise = fetcher()
      .then((val) => {
        this.set(key, val, ttlMs);
        return val;
      })
      .finally(() => {
        this.inflight.delete(key);
      });

    this.inflight.set(key, promise);
    return promise;
  }

  set<T>(key: string, value: T, ttlMs: number) {
    const now = Date.now();
    this.map.set(key, {
      value,
      expiresAt: now + ttlMs,
      staleUntil: now + ttlMs * 3,
    });
  }

  clear() {
    this.map.clear();
    this.inflight.clear();
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export class CentaurClient {
  private baseUrl: string;
  private apiKeyOverride?: string;
  private cache = new TtlCache();

  constructor(opts?: { baseUrl?: string; apiKey?: string }) {
    this.baseUrl = (
      opts?.baseUrl ||
      process.env.CENTAUR_API_BASE_URL ||
      DEFAULT_BASE_URL
    ).replace(/\/+$/, "");
    this.apiKeyOverride = opts?.apiKey;
  }

  private getApiKey(): string {
    const key = (this.apiKeyOverride || process.env.CENTAUR_API_KEY || "").trim();
    if (!key) {
      throw new CentaurApiError(
        "CENTAUR_API_KEY is not configured. Add it to .env.local to query live Centaur data.",
        401,
        "MISSING_API_KEY"
      );
    }
    return key;
  }

  clearCache() {
    this.cache.clear();
  }

  private async request<T>(
    method: "GET" | "POST",
    path: string,
    opts?: {
      query?: Record<string, string | number | boolean | undefined | null>;
      body?: unknown;
      ttlMs?: number;
      skipAuth?: boolean;
      retries?: number;
    }
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (opts?.query) {
      const entries = Object.entries(opts.query).sort(([a], [b]) =>
        a.localeCompare(b)
      );
      for (const [k, v] of entries) {
        if (v !== undefined && v !== null && v !== "") {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const cacheKey =
      opts?.ttlMs && opts.ttlMs > 0
        ? `${method}:${url.toString()}:${opts.body ? JSON.stringify(opts.body) : ""}`
        : null;

    const execute = async (): Promise<T> => {
      const maxRetries = opts?.retries ?? 2;
      let attempt = 0;

      while (true) {
        const headers: Record<string, string> = {
          accept: "application/json",
        };
        if (!opts?.skipAuth) {
          headers["x-api-key"] = this.getApiKey();
        }
        if (method === "POST") {
          headers["content-type"] = "application/json";
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 18_000);

        let res: Response;
        try {
          res = await fetch(url.toString(), {
            method,
            headers,
            body: method === "POST" ? JSON.stringify(opts?.body ?? {}) : undefined,
            signal: controller.signal,
            cache: "no-store",
          });
        } catch (err) {
          clearTimeout(timer);
          if (attempt < maxRetries) {
            attempt++;
            await sleep(400 * attempt);
            continue;
          }
          throw new CentaurApiError(
            `Centaur network error on ${path}: ${err instanceof Error ? err.message : String(err)}`,
            503,
            "NETWORK_ERROR"
          );
        } finally {
          clearTimeout(timer);
        }

        const rawText = await res.text();
        let json: CentaurEnvelope<T> | null = null;
        try {
          json = rawText ? (JSON.parse(rawText) as CentaurEnvelope<T>) : null;
        } catch {
          json = null;
        }

        if ((res.status === 429 || res.status === 503 || res.status === 504) && attempt < maxRetries) {
          const retryAfter = Number(res.headers.get("retry-after") || "0");
          const waitMs =
            retryAfter > 0 && retryAfter < 10
              ? retryAfter * 1000
              : 500 * Math.pow(2, attempt);
          attempt++;
          await sleep(waitMs);
          continue;
        }

        if (!res.ok || !json || json.success === false) {
          const code = json?.error?.code || `HTTP_${res.status}`;
          const message =
            json?.error?.message || `Centaur API ${path} failed with HTTP ${res.status}`;
          throw new CentaurApiError(
            message,
            res.status,
            code,
            json?.requestId,
            json?.error?.details
          );
        }

        return json.data as T;
      }
    };

    if (cacheKey && opts?.ttlMs) {
      return this.cache.getOrFetch(cacheKey, opts.ttlMs, execute);
    }
    return execute();
  }

  // --------------------------------------------------------------------------
  // System & Discovery
  // --------------------------------------------------------------------------
  async healthz(): Promise<{ status: string }> {
    return this.request("GET", "/healthz", { skipAuth: true, ttlMs: 30_000 });
  }

  async listAssets(params?: {
    search?: string;
    assetIds?: number[];
    assetClass?: AssetClass;
    limit?: number;
    cursor?: string;
  }): Promise<{ results: CentaurAsset[]; meta: { hasMore: boolean; nextCursor: string | null } }> {
    return this.request("GET", "/v2/assets", {
      query: {
        search: params?.search,
        assetIds: params?.assetIds?.length ? params.assetIds.join(",") : undefined,
        assetClass: params?.assetClass,
        limit: params?.limit ?? 100,
        cursor: params?.cursor,
      },
      ttlMs: 10 * 60_000,
    });
  }

  // --------------------------------------------------------------------------
  // Theses & Feedback
  // --------------------------------------------------------------------------
  async listTheses(params?: {
    assetClass?: AssetClass | string;
    side?: ThesisSide | string;
    status?: string;
    state?: "live" | "ended";
    limit?: number;
  }): Promise<{ theses: CentaurThesisSummary[] }> {
    return this.request("GET", "/v2/theses", {
      query: {
        assetClass: params?.assetClass,
        side: params?.side,
        status: params?.status,
        state: params?.state === "ended" ? "ended" : undefined,
        limit: Math.min(params?.limit ?? 25, 50),
      },
      ttlMs: 3 * 60_000,
    });
  }

  async getAssetTheses(
    assetId: number,
    params?: { state?: "live" | "ended"; limit?: number }
  ): Promise<CentaurAssetThesesResponse> {
    return this.request("GET", `/v2/assets/${assetId}/theses`, {
      query: {
        state: params?.state === "ended" ? "ended" : undefined,
        limit: Math.min(params?.limit ?? 20, 50),
      },
      ttlMs: 3 * 60_000,
    });
  }

  async getThesis(
    thesisId: number,
    params?: { backerLimit?: number; limit?: number; cursor?: string }
  ): Promise<CentaurThesisDetail> {
    return this.request("GET", `/v2/theses/${thesisId}`, {
      query: {
        backerLimit: Math.min(params?.backerLimit ?? 30, 50),
        limit: Math.min(params?.limit ?? 30, 100),
        cursor: params?.cursor,
      },
      ttlMs: 3 * 60_000,
    });
  }

  async giveThesisFeedback(
    payload: ThesisFeedbackRequest
  ): Promise<{ recorded: boolean; thesisId?: number; assetId?: number }> {
    return this.request("POST", "/v2/thesis-feedback", {
      body: payload,
      retries: 1,
    });
  }

  // --------------------------------------------------------------------------
  // Trader Performance (batch up to 200 per call)
  // --------------------------------------------------------------------------
  async queryTraderPerformance(params: {
    traderIds: number[];
    assetIds?: number[];
    direction?: Direction;
    horizons?: Array<"1D" | "7D" | "30D">;
    metrics?: Array<
      | "win_rate_pct"
      | "mean_return_pct"
      | "median_return_pct"
      | "return_mean_over_sample_sd"
    >;
    minimumScoredPositions?: number;
  }): Promise<TraderPerformanceQueryResponse> {
    const uniqueIds = Array.from(new Set(params.traderIds)).filter((n) => n > 0);
    if (uniqueIds.length === 0) {
      return {
        context: {
          completeness: {
            complete: true,
            requestedTraders: 0,
            availableTraders: 0,
            unavailableTraderIds: [],
          },
        },
        rows: [],
      };
    }

    const batches = chunkArray(uniqueIds, 200);
    const mergedRows: TraderPerformanceQueryResponse["rows"] = [];
    const unavailableIds: number[] = [];

    for (const batch of batches) {
      const res = await this.request<TraderPerformanceQueryResponse>(
        "POST",
        "/v2/trader-performance/query",
        {
          body: {
            traderIds: batch,
            sample:
              params.assetIds?.length || params.direction
                ? {
                    ...(params.assetIds?.length
                      ? { assetIds: params.assetIds }
                      : {}),
                    ...(params.direction ? { direction: params.direction } : {}),
                  }
                : undefined,
            horizons: params.horizons ?? ["30D", "7D"],
            metrics: params.metrics ?? [
              "win_rate_pct",
              "mean_return_pct",
              "median_return_pct",
              "return_mean_over_sample_sd",
            ],
            minimumScoredPositions: params.minimumScoredPositions ?? 3,
          },
          ttlMs: 10 * 60_000,
        }
      );
      mergedRows.push(...(res.rows ?? []));
      unavailableIds.push(
        ...(res.context?.completeness?.unavailableTraderIds ?? [])
      );
    }

    return {
      context: {
        completeness: {
          complete: true,
          requestedTraders: uniqueIds.length,
          availableTraders: uniqueIds.length - unavailableIds.length,
          unavailableTraderIds: unavailableIds,
        },
      },
      rows: mergedRows,
    };
  }

  // --------------------------------------------------------------------------
  // Position Intelligence (All 6 Views)
  // --------------------------------------------------------------------------
  async getSmartMoney(limit = 50): Promise<{ results: SmartMoneyRow[] }> {
    return this.request("GET", "/v2/signals/smart-money", {
      query: { limit: Math.min(limit, 50) },
      ttlMs: 2 * 60_000,
    });
  }

  async getCrowdFade(limit = 50): Promise<{ results: CrowdFadeRow[] }> {
    return this.request("GET", "/v2/signals/crowd-fade", {
      query: { limit: Math.min(limit, 50) },
      ttlMs: 2 * 60_000,
    });
  }

  async getSpecialistIdeas(
    limit = 50
  ): Promise<{ results: SpecialistIdeaRow[] }> {
    return this.request("GET", "/v2/signals/specialist-ideas", {
      query: { limit: Math.min(limit, 50) },
      ttlMs: 2 * 60_000,
    });
  }

  async getEarlyOpportunities(
    limit = 50
  ): Promise<{ results: EarlyOpportunityRow[] }> {
    return this.request("GET", "/v2/signals/early-opportunities", {
      query: { limit: Math.min(limit, 50) },
      ttlMs: 2 * 60_000,
    });
  }

  async getTrending(
    windowDays: 1 | 7 | 30 = 7,
    limit = 50
  ): Promise<{ results: TrendingSignalRow[] }> {
    return this.request("GET", "/v2/signals/trending", {
      query: { windowDays, limit: Math.min(limit, 50) },
      ttlMs: 2 * 60_000,
    });
  }

  async getLeadersBook(): Promise<LeadersBookResponse> {
    // Note: leaders-book rejects `limit` query param (422 VALIDATION_ERROR)
    return this.request("GET", "/v2/signals/leaders-book", {
      ttlMs: 2 * 60_000,
    });
  }

  // --------------------------------------------------------------------------
  // Positions, Trade Views & Source Messages
  // --------------------------------------------------------------------------
  async listOpenPositions(params?: {
    assetIds?: number[];
    traderIds?: number[];
    directions?: Direction[];
    limit?: number;
  }): Promise<{ results: CentaurOpenPosition[]; meta: { hasMore: boolean; nextCursor: string | null } }> {
    return this.request("GET", "/v2/positions/open", {
      query: {
        assetIds: params?.assetIds?.length ? params.assetIds.join(",") : undefined,
        traderIds: params?.traderIds?.length ? params.traderIds.join(",") : undefined,
        directions: params?.directions?.length
          ? params.directions.join(",")
          : undefined,
        limit: Math.min(params?.limit ?? 200, 200),
      },
      ttlMs: 2 * 60_000,
    });
  }

  async queryPositions(params: {
    assetIds?: number[];
    traderIds?: number[];
    state: "open" | "closed" | "any";
    direction?: Direction;
    limit?: number;
  }): Promise<{ rows: CentaurPositionRow[] }> {
    return this.request("POST", "/v2/positions/query", {
      body: {
        positions: {
          ...(params.assetIds?.length ? { assetIds: params.assetIds } : {}),
          ...(params.traderIds?.length ? { traderIds: params.traderIds } : {}),
          ...(params.direction ? { direction: params.direction } : {}),
          state: params.state,
        },
        result: {
          kind: "page",
          limit: Math.min(params.limit ?? 100, 200),
        },
      },
      ttlMs: 2 * 60_000,
    });
  }

  async listTradeViews(params?: {
    assetIds?: number[];
    traderIds?: number[];
    directions?: Direction[];
    limit?: number;
  }): Promise<{ results: CentaurTradeView[]; meta: { hasMore: boolean; nextCursor: string | null } }> {
    return this.request("GET", "/v2/views", {
      query: {
        assetIds: params?.assetIds?.length ? params.assetIds.join(",") : undefined,
        traderIds: params?.traderIds?.length ? params.traderIds.join(",") : undefined,
        directions: params?.directions?.length
          ? params.directions.join(",")
          : undefined,
        limit: Math.min(params?.limit ?? 100, 200),
      },
      ttlMs: 2 * 60_000,
    });
  }

  async getMessagesByIds(ids: string[]): Promise<CentaurSourceMessage[]> {
    const unique = Array.from(new Set(ids.filter(Boolean)));
    if (unique.length === 0) return [];
    const chunks = chunkArray(unique, 50);
    const out: CentaurSourceMessage[] = [];
    for (const chunk of chunks) {
      const res = await this.request<{ results: CentaurSourceMessage[] }>(
        "GET",
        "/v2/messages",
        {
          query: {
            ids: chunk.join(","),
            limit: chunk.length,
          },
          ttlMs: 15 * 60_000,
        }
      );
      out.push(...(res.results ?? []));
    }
    return out;
  }
}

// Singleton shared across Next.js routes, Telegram Bot, and MCP server
let sharedClient: CentaurClient | null = null;
export function getCentaurClient(): CentaurClient {
  if (!sharedClient) {
    sharedClient = new CentaurClient();
  }
  return sharedClient;
}
