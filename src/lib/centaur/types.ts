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
    details?: unknown;
  };
  requestId?: string;
}

export interface CentaurInstrument {
  id: number;
  assetId: number;
  ticker: string;
  name?: string | null;
  assetClass?: string | null;
  isMain?: boolean;
  compositeFigi?: string | null;
  shareClassFigi?: string | null;
}

export interface CentaurAsset {
  id: number;
  symbol: string;
  name?: string | null;
  slug?: string | null;
  assetClass?: string | null;
  resolvedAssetClass?: AssetClass | string | null;
  logoUrl?: string | null;
  instruments?: CentaurInstrument[];
}

export interface CentaurTrader {
  id: number;
  name: string;
  slug?: string | null;
  avatarUrl?: string | null;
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

export interface CentaurBackerHolding {
  positionId?: number;
  id?: number;
  direction?: Direction;
  openPrice?: number | null;
  openAt?: string | null;
  openedAt?: string | null;
  currentPrice?: number | null;
  openReturnPercent?: number | null;
  currentReturnPercentage?: number | null;
  quoteSymbol?: string | null;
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
  holding: CentaurBackerHolding | null;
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

export interface CentaurAssetThesesResponse {
  assetId: number;
  generation: {
    id: number;
    activatedAt?: string;
    finalizedAt?: string;
    asOfDay?: string;
    dirty?: boolean;
  } | null;
  theses: CentaurThesisSummary[];
}

export interface TraderPerformanceRow {
  traderId: number;
  horizon: "1D" | "7D" | "30D";
  sampled: number;
  scored: number;
  coverage: number;
  qualified: boolean | null;
  values: {
    mean_return_pct?: number | null;
    median_return_pct?: number | null;
    return_mean_over_sample_sd?: number | null;
    win_rate_pct?: number | null;
  };
  unavailableMetrics?: Record<string, string>;
}

export interface TraderPerformanceQueryResponse {
  context: {
    completeness: {
      complete: boolean;
      requestedTraders: number;
      availableTraders: number;
      unavailableTraderIds: number[];
    };
  };
  rows: TraderPerformanceRow[];
}

export interface SmartMoneyRow {
  assetId: number;
  gap: number;
  smart: {
    direction: Direction;
    longs: number;
    shorts: number;
    net: number;
    eligibleCount: number;
    netPercent: number;
    averageEntry: number | null;
    currentPrice: number | null;
    currentQuoteAt: string | null;
    priceStatus: string;
    openReturnPercent: number | null;
  };
  crowd: {
    direction: Direction;
    longs: number;
    shorts: number;
    net: number;
    eligibleCount: number;
    netPercent: number;
    averageEntry: number | null;
    currentPrice: number | null;
    currentQuoteAt: string | null;
    priceStatus: string;
    openReturnPercent: number | null;
  };
}

export interface CrowdFadeRow {
  assetId: number;
  direction: Direction;
  traderCount: number;
  positionCount: number;
  pricedEntries: number;
  averageEntry: number | null;
  currentPrice: number | null;
  currentQuoteAt: string | null;
  priceStatus: string;
  openReturnPercent: number | null;
  net: number;
  fadeDirection: Direction;
}

export interface SpecialistIdeaRow {
  assetId: number;
  direction: Direction;
  traderCount: number;
  positionCount: number;
  pricedEntries: number;
  averageEntry: number | null;
  currentPrice: number | null;
  currentQuoteAt: string | null;
  priceStatus: string;
  openReturnPercent: number | null;
  specialists: Array<{
    traderId: number;
    evaluatedCount: number;
    winRatePercent: number;
  }>;
}

export interface EarlyOpportunityRow {
  assetId: number;
  direction: Direction;
  traderCount: number;
  positionCount: number;
  pricedEntries: number;
  averageEntry: number | null;
  currentPrice: number | null;
  currentQuoteAt: string | null;
  priceStatus: string;
  openReturnPercent: number | null;
  historicalPrice: number | null;
  historicalQuoteAt: string | null;
  movementPercent: number | null;
}

export interface TrendingSignalRow {
  assetId: number;
  direction: Direction;
  traderCount: number;
  positionCount: number;
  averageEntry: number | null;
  currentPrice: number | null;
  openReturnPercent: number | null;
  countBefore: number;
  netNow: number;
  netBefore: number;
  delta: number;
}

export interface LeadersBookResponse {
  calculationAt: string;
  portfolios: Array<{
    traderId: number;
    rank: number;
    medianReturnPercent: number | null;
    evaluatedCount: number;
    positions: Array<{
      positionId: number;
      assetId: number;
      direction: Direction;
      openPrice: number | null;
      openedAt: string;
      currentPrice: number | null;
      openReturnPercent: number | null;
    }>;
  }>;
  confluence: Array<{
    assetId: number;
    direction: Direction;
    traderCount: number;
    positionCount: number;
    averageEntry: number | null;
    currentPrice: number | null;
    openReturnPercent: number | null;
    netCount: number;
  }>;
}

export interface CentaurTradeView {
  id: number;
  direction: Direction;
  traderId: number;
  assetId: number;
  messageId: string;
  writtenAt: string;
}

export interface CentaurOpenPosition {
  id: number;
  direction: Direction;
  openAt: string;
  openPrice: number | null;
  openPriceStatus?: string | null;
  quoteSymbol?: string | null;
  currentPrice: number | null;
  currentReturnPercentage: number | null;
  traderId: number;
  assetId: number;
}

export interface CentaurPositionRow {
  id: number;
  traderId: number;
  assetId: number;
  direction: Direction;
  state?: "open" | "closed" | string;
  openAt?: string;
  openedAt?: string;
  closedAt?: string | null;
  closeAt?: string | null;
  openPrice?: number | null;
  currentPrice?: number | null;
  currentReturnPercentage?: number | null;
  quoteSymbol?: string | null;
}

export interface CentaurSourceMessage {
  id: string;
  traderId: number;
  source: {
    platform: string;
    identity?: {
      platform?: string;
      displayName?: string | null;
      handle?: string | null;
      avatarUrl?: string | null;
      profileUrl?: string | null;
      audienceCount?: number | null;
    } | null;
    preview?: {
      platform?: string;
      writtenAt?: string | null;
      url?: string | null;
      text?: string | null;
    } | null;
  };
}

export interface ThesisFeedbackRequest {
  thesisId?: number;
  assetId?: number;
  rating: "up" | "down";
  category?:
    | "wrong_side"
    | "wrong_merge"
    | "off_topic"
    | "stale"
    | "missing_thesis"
    | "other";
  comment?: string;
}
