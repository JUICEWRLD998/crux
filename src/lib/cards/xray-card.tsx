import React from "react";
import type { BookXrayPayload, PositionRiskStatus } from "@/lib/crux/xray";

function gradePalette(grade: BookXrayPayload["resilienceGrade"]) {
  if (grade === "A" || grade === "B") {
    return {
      fg: "#34d399",
      bg: "rgba(16, 185, 129, 0.14)",
      border: "rgba(16, 185, 129, 0.42)",
      label: "RESILIENT BOOK",
    };
  }
  if (grade === "C") {
    return {
      fg: "#fbbf24",
      bg: "rgba(245, 158, 11, 0.14)",
      border: "rgba(245, 158, 11, 0.42)",
      label: "FRAGILE CONCENTRATION",
    };
  }
  return {
    fg: "#fb7185",
    bg: "rgba(244, 63, 94, 0.15)",
    border: "rgba(244, 63, 94, 0.45)",
    label: "HIGH RISK CONCENTRATION",
  };
}

function statusDotColor(status: PositionRiskStatus): string {
  switch (status) {
    case "aligned_smart_money":
      return "#34d399";
    case "crowd_fade_trap":
    case "thesis_invalidated":
      return "#fb7185";
    case "smart_money_opposed":
      return "#fbbf24";
    default:
      return "#60a5fa";
  }
}

function formatUsdCompact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function shortAddress(address: string | null, fallbackLabel: string): string {
  if (address && address.length >= 12) {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }
  return fallbackLabel.slice(0, 34);
}

/**
 * Pure JSX Satori/ImageResponse card (1200x630) for X/Twitter, Discord,
 * and Telegram Book X-Ray PNG unfurls.
 */
export function renderXrayOgCard(xray: BookXrayPayload, snapshotId?: string) {
  const palette = gradePalette(xray.resilienceGrade);
  const topRisk =
    xray.urgentRisks[0] ??
    "No acute crowd-fade or thesis-invalidation flags detected across analyzed positions.";
  const topWrongIf =
    xray.positions.find((p) => p.supportingThesis?.wrongIf)?.supportingThesis
      ?.wrongIf ??
    "Monitor live Centaur specialist positioning and open-book shifts.";
  const topOverlap = xray.overlapPairs[0] ?? null;
  const topPositions = xray.positions.slice(0, 6);

  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#070a10",
        backgroundImage:
          "radial-gradient(circle at 20% 0%, rgba(37, 99, 235, 0.22), transparent 52%), radial-gradient(circle at 85% 100%, rgba(244, 63, 94, 0.12), transparent 48%)",
        color: "#f8fafc",
        padding: "42px 48px",
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
      }}
    >
      {/* Top Brand & Identity Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              backgroundColor: "#0f172a",
              border: "1px solid rgba(96, 165, 250, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
              fontWeight: 800,
              color: "#60a5fa",
            }}
          >
            C
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#ffffff",
              }}
            >
              Crux Book X-Ray
            </span>
            <span style={{ fontSize: "14px", color: "#94a3b8" }}>
              Evidence-weighted portfolio stress test powered by Centaur API v2
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: "#0d121d",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              fontSize: "15px",
              color: "#e2e8f0",
              fontWeight: 600,
            }}
          >
            {xray.kind === "hyperliquid" ? "Hyperliquid: " : "Book: "}
            {shortAddress(xray.address, xray.label)}
          </div>
          {snapshotId && (
            <div
              style={{
                display: "flex",
                padding: "8px 14px",
                borderRadius: "999px",
                backgroundColor: "rgba(37, 99, 235, 0.16)",
                border: "1px solid rgba(59, 130, 246, 0.35)",
                fontSize: "14px",
                color: "#93c5fd",
                fontWeight: 600,
              }}
            >
              #{snapshotId}
            </div>
          )}
        </div>
      </div>

      {/* Main Middle Section */}
      <div
        style={{
          display: "flex",
          gap: "24px",
          flex: 1,
          marginTop: "26px",
          marginBottom: "24px",
        }}
      >
        {/* Left Grade & Effective Independent Bets Hero Panel */}
        <div
          style={{
            width: "430px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0d121d",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "18px",
            padding: "26px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <span style={{ fontSize: "15px", color: "#94a3b8", fontWeight: 600 }}>
                Resilience grade
              </span>
              <span
                style={{
                  fontSize: "13px",
                  color: palette.fg,
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                }}
              >
                {palette.label}
              </span>
              <span style={{ fontSize: "15px", color: "#cbd5e1", marginTop: "4px" }}>
                Score: {xray.resilienceScore} / 100
              </span>
            </div>

            <div
              style={{
                width: "98px",
                height: "98px",
                borderRadius: "18px",
                backgroundColor: palette.bg,
                border: `2px solid ${palette.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "58px",
                fontWeight: 800,
                color: palette.fg,
              }}
            >
              {xray.resilienceGrade}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#080c14",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: "12px",
              padding: "16px 18px",
              gap: "6px",
            }}
          >
            <span style={{ fontSize: "14px", color: "#94a3b8" }}>
              Effective independent bets
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
              <span
                style={{
                  fontSize: "38px",
                  fontWeight: 800,
                  color: "#ffffff",
                }}
              >
                {xray.effectiveIndependentBets}
              </span>
              <span style={{ fontSize: "16px", color: "#94a3b8" }}>
                from {xray.analyzedPositionsCount} analyzed positions (
                {xray.diversificationRatioPct}%)
              </span>
            </div>
            {topOverlap && (
              <span style={{ fontSize: "13px", color: "#fb7185", marginTop: "2px" }}>
                Top overlap: {topOverlap.symbolA} / {topOverlap.symbolB} (
                {topOverlap.similarityPct}% shared cohort)
              </span>
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "14px",
              color: "#94a3b8",
            }}
          >
            <span>Notional: {formatUsdCompact(xray.totalNotionalUsd)}</span>
            <span>
              Coverage: {xray.coveredPositionsCount}/{xray.analyzedPositionsCount}
            </span>
          </div>
        </div>

        {/* Right Telemetry + Urgent Risks + Active Wrong-If */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          {/* 3 Metric Boxes */}
          <div style={{ display: "flex", gap: "14px" }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#0d121d",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "14px",
                padding: "16px 18px",
              }}
            >
              <span style={{ fontSize: "13px", color: "#94a3b8" }}>
                Crowd fade traps
              </span>
              <span
                style={{
                  fontSize: "32px",
                  fontWeight: 800,
                  color: xray.crowdFadeTrapCount > 0 ? "#fb7185" : "#34d399",
                  marginTop: "4px",
                }}
              >
                {xray.crowdFadeTrapCount}
              </span>
            </div>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#0d121d",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "14px",
                padding: "16px 18px",
              }}
            >
              <span style={{ fontSize: "13px", color: "#94a3b8" }}>
                Smart money aligned
              </span>
              <span
                style={{
                  fontSize: "32px",
                  fontWeight: 800,
                  color: "#34d399",
                  marginTop: "4px",
                }}
              >
                {xray.smartMoneyAlignedCount}
              </span>
            </div>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#0d121d",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "14px",
                padding: "16px 18px",
              }}
            >
              <span style={{ fontSize: "13px", color: "#94a3b8" }}>
                Invalidated theses
              </span>
              <span
                style={{
                  fontSize: "32px",
                  fontWeight: 800,
                  color:
                    xray.invalidatedThesisCount > 0 ? "#fbbf24" : "#e2e8f0",
                  marginTop: "4px",
                }}
              >
                {xray.invalidatedThesisCount}
              </span>
            </div>
          </div>

          {/* Primary Risk Callout */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              backgroundColor: "rgba(244, 63, 94, 0.08)",
              border: "1px solid rgba(244, 63, 94, 0.3)",
              borderRadius: "14px",
              padding: "16px 20px",
              gap: "6px",
            }}
          >
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "#fda4af",
              }}
            >
              Biggest book vulnerability
            </span>
            <span
              style={{
                fontSize: "16px",
                color: "#f8fafc",
                lineHeight: 1.4,
              }}
            >
              {topRisk.length > 140 ? `${topRisk.slice(0, 137)}...` : topRisk}
            </span>
          </div>

          {/* Falsifiable Wrong-If Callout */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              backgroundColor: "rgba(245, 158, 11, 0.08)",
              border: "1px solid rgba(245, 158, 11, 0.28)",
              borderRadius: "14px",
              padding: "16px 20px",
              gap: "6px",
            }}
          >
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "#fcd34d",
              }}
            >
              Active wrong-if tripwire
            </span>
            <span
              style={{
                fontSize: "15px",
                color: "#e2e8f0",
                lineHeight: 1.4,
              }}
            >
              {topWrongIf.length > 140
                ? `${topWrongIf.slice(0, 137)}...`
                : topWrongIf}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Positions Strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid rgba(255, 255, 255, 0.08)",
          paddingTop: "18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {topPositions.map((p) => (
            <div
              key={`${p.symbol}-${p.direction}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 12px",
                borderRadius: "8px",
                backgroundColor: "#0d121d",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                fontSize: "13px",
                fontWeight: 700,
                color: "#f8fafc",
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  backgroundColor: statusDotColor(p.riskStatus),
                }}
              />
              <span>
                {p.symbol} {p.direction.toUpperCase()}
              </span>
              <span style={{ color: "#94a3b8", fontWeight: 500 }}>
                {p.weightPct}%
              </span>
            </div>
          ))}
        </div>

        <span style={{ fontSize: "14px", color: "#94a3b8", fontWeight: 600 }}>
          crux · centaur.io
        </span>
      </div>
    </div>
  );
}
