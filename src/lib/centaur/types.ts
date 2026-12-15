export type AssetClass =
  | "crypto"
  | "stocks"
  | "indices"
  | "commodities"
  | "fx"
  | "other";

export type Direction = "long" | "short";
export type ThesisSide = "long" | "short" | "both";
export type ThesisStatus =
  | "emerging"
  | "active"
  | "stale"
  | "invalidated"
  | "target_hit"
  | "expired"
  | "played_out";

export interface CentaurEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  requestId?: string;
}

export interface CentaurAsset {
  id: number;
  symbol: string;
  name?: string | null;
  slug?: string | null;
  assetClass?: AssetClass | null;
  logoUrl?: string | null;
}

export interface CentaurCitation {
  title: string;
  url: string;
  publishedOn: string | null;
}

export interface CentaurThesisEnd {
  at: string;
  reason: "invalidated" | "target_hit" | "expired" | "played_out" | string;
  reasonId?: number | null;
  silenceDays?: number | null;
  check?: {
    citations?: CentaurCitation[];
  } | null;
}

export interface CentaurThesisDebate {
  id: number;
  crux: string;
  counterpartIds: number[];
}

export interface CentaurThesisSummary {
  id: number;
  assetId?: number;
  kind: "standard" | "technical" | string;
  side: ThesisSide;
  title: string;
  statement: string;
  category: string | null;
  horizon: "tactical" | "swing" | "structural" | string | null;
  mustBeTrue: string | null;
  wrongIf: string | null;
  status: ThesisStatus;
  importance: number;
  backerCount: number;
  firstVoicedAt: string | null;
  lastSupportAt: string | null;
  end: CentaurThesisEnd | null;
  debate: CentaurThesisDebate | null;
  supportCounts: {
    voices: number;
    tradeEvents: number;
    tradeViews: number;
  };
  latestSupport?: Array<{
    kind: "voice" | "trade_event" | "trade_view" | string;
    id: number;
    traderId: number;
    at: string;
  }>;
}

export interface CentaurThesisReason {
  id: number;
  side: Direction;
  category: string | null;
  horizon: string | null;
  wrongIfLevel: number | null;
  wrongIfClose: "daily" | "weekly" | string | null;
  targetLevel: number | null;
  expiresAt: string | null;
  messageWrittenAt: string;
  hasQualifyingRow: boolean;
  attachedThesisId: number;
  end: CentaurThesisEnd | null;
  source: {
    messageId: string;
    title: string | null;
    statement: string | null;
    mustBeTrue: string | null;
    wrongIf: string | null;
    target: string | null;
    truncated: boolean;
  } | null;
}

export interface CentaurThesisBacker {
  traderId: number;
  traderName: string;
  muted: boolean;
  counts: boolean;
  reachWeight: number;
  boost: number;
  decay: number;
  weight: number;
  firstVoicedAt: string | null;
  lastVoicedAt: string | null;
  lastSupportAt: string | null;
  holding: {
    positionId?: number;
    direction?: Direction;
    openPrice?: number | null;
    openedAt?: string | null;
    currentPrice?: number | null;
    openReturnPercent?: number | null;
  } | null;
  reasons: CentaurThesisReason[];
  reasonsTotal: number;
}

export interface CentaurThesisDetail {
  requestedId: number;
  thesisId: number;
  mergedFromId: number | null;
  generation: {
    id: number;
    state?: string;
    dirty?: boolean;
  } | null;
  thesis: CentaurThesisSummary | null;
  contextNote?: {
    text: string;
    checkedAt: string;
    citations: CentaurCitation[];
  } | null;
  backers: {
    items: CentaurThesisBacker[];
    total: number;
    returned: number;
  } | null;
  links: {
    items: Array<{
      kind: "trade_event" | "trade_view" | string;
      id: number;
      traderId: number;
      supportAt: string;
      direction: Direction;
      eventType: string | null;
      messageId: string | null;
    }>;
    total: number;
    nextCursor: string | null;
  };
}
