"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  Info,
  MapPin,
  ArrowUpRight,
} from "lucide-react";
import { IndicatorBundle, CountryMeta } from "@/lib/types";
import { formatValue, getDirectionBadge } from "@/lib/format";

interface GeoFeature {
  type: string;
  id: string;
  properties: {
    iso3: string;
    name_en: string;
    name_ko: string;
    flag: string;
    continent: string;
    oecd: boolean;
    g20: boolean;
  };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: any;
  };
}

interface WorldChoroplethMapProps {
  indicator: IndicatorBundle;
  countries: Record<string, CountryMeta>;
  selectedCountryCode: string;
  onSelectCountry: (code: string) => void;
}

// Equirectangular / Robinson-like clean SVG projection helper for [lon, lat] -> [x, y]
const MAP_WIDTH = 960;
const MAP_HEIGHT = 480;

function projectPoint(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * MAP_WIDTH;
  // Clamp latitude between -62 (exclude Antarctica distortion) and 84
  const clampedLat = Math.max(-62, Math.min(84, lat));
  const y = ((84 - clampedLat) / (84 - -62)) * MAP_HEIGHT;
  return [x, y];
}

function ringsToSvgPath(rings: number[][][]): string {
  let d = "";
  for (const ring of rings) {
    if (!ring || ring.length === 0) continue;
    for (let i = 0; i < ring.length; i++) {
      const pt = ring[i];
      if (!Array.isArray(pt) || pt.length < 2) continue;
      const [x, y] = projectPoint(pt[0], pt[1]);
      d += (i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : `L${x.toFixed(1)},${y.toFixed(1)}`);
    }
    d += "Z ";
  }
  return d.trim();
}

function geometryToSvgPath(geometry: GeoFeature["geometry"]): string {
  if (!geometry) return "";
  if (geometry.type === "Polygon") {
    return ringsToSvgPath(geometry.coordinates);
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.map((poly: number[][][]) => ringsToSvgPath(poly)).join(" ");
  }
  return "";
}

export default function WorldChoroplethMap({
  indicator,
  countries,
  selectedCountryCode,
  onSelectCountry,
}: WorldChoroplethMapProps) {
  const [features, setFeatures] = useState<GeoFeature[]>([]);
  const [loadingGeo, setLoadingGeo] = useState(true);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    let mounted = true;
    fetch("/data/world-countries.geo.json")
      .then((res) => res.json())
      .then((data) => {
        if (mounted && data && Array.isArray(data.features)) {
          setFeatures(
            data.features.filter((f: GeoFeature) => f.id !== "ATA" && f.properties?.iso3 !== "ATA")
          );
        }
      })
      .catch((err) => console.error("Failed to load world geojson:", err))
      .finally(() => {
        if (mounted) setLoadingGeo(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const rankMap = useMemo(() => {
    const map: Record<string, { rank: number; value: number; total: number }> = {};
    const list = indicator.rankings.WORLD || [];
    for (const r of list) {
      map[r.country_code] = {
        rank: r.rank,
        value: r.value,
        total: r.total_countries,
      };
    }
    return map;
  }, [indicator]);

  // Compute quintile color thresholds based on observed values
  const colorScale = useMemo(() => {
    const vals = Object.values(indicator.latest_values).filter(
      (v): v is number => typeof v === "number" && !Number.isNaN(v)
    );
    if (vals.length === 0) {
      return {
        min: 0,
        max: 100,
        q20: 20,
        q40: 40,
        q60: 60,
        q80: 80,
        palettes: ["#dbeafe", "#93c5fd", "#60a5fa", "#2563eb", "#1e3a8a"],
      };
    }
    const sorted = [...vals].sort((a, b) => a - b);
    const pickQ = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];

    const isCaution = indicator.direction === "desc_caution";
    const palettes = isCaution
      ? ["#fef3c7", "#fcd34d", "#f59e0b", "#d97706", "#92400e"]
      : ["#dbeafe", "#93c5fd", "#3b82f6", "#1d4ed8", "#172554"];

    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      q20: pickQ(0.2),
      q40: pickQ(0.4),
      q60: pickQ(0.6),
      q80: pickQ(0.8),
      palettes,
    };
  }, [indicator]);

  const getFillColor = (iso3: string): string => {
    const entry = rankMap[iso3];
    if (!entry) return "#cbd5e1"; // Missing data = gray (Section 11 rule)
    const v = entry.value;
    const { q20, q40, q60, q80, palettes } = colorScale;
    if (v <= q20) return palettes[0];
    if (v <= q40) return palettes[1];
    if (v <= q60) return palettes[2];
    if (v <= q80) return palettes[3];
    return palettes[4];
  };

  // Korea coordinates in SVG projection for permanent marker
  const [korX, korY] = projectPoint(127.8, 36.3);

  const activeCode = hoveredCode || selectedCountryCode || "KOR";
  const activeCountryMeta = countries[activeCode];
  const activeRankInfo = rankMap[activeCode];
  const korRankInfo = rankMap["KOR"];
  const dirBadge = getDirectionBadge(indicator.direction);

  const focusKorea = () => {
    setZoom(2.8);
    setPan({ x: -korX * 1.8 + MAP_WIDTH * 0.22, y: -korY * 1.8 + MAP_HEIGHT * 0.22 });
    onSelectCountry("KOR");
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] shadow-sm overflow-hidden">
      {/* Top Map Status Bar */}
      <div className="px-5 py-4 border-b border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-subtle)]/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-extrabold bg-[#0A1428] text-white">
            <MapPin className="w-3.5 h-3.5 text-rose-400" />
            {indicator.category_ko} · {indicator.indicator_name_ko}
          </span>
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            기준연도: <strong className="text-[var(--text-main)]">{indicator.reference_year}년</strong> · 비교 대상:{" "}
            <strong className="text-[var(--text-main)]">{indicator.korea_summary.world_total}개국</strong> · 단위:{" "}
            <strong className="text-[var(--text-main)]">{indicator.unit}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={focusKorea}
            className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white transition flex items-center gap-1 cursor-pointer shadow-xs"
          >
            🇰🇷 대한민국 확대
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(1)))}
            className="p-1.5 rounded-lg border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            title="지도 확대"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom((z) => {
                const next = Math.max(1, +(z - 0.5).toFixed(1));
                if (next === 1) setPan({ x: 0, y: 0 });
                return next;
              });
            }}
            className="p-1.5 rounded-lg border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            title="지도 축소"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs font-bold flex items-center gap-1 cursor-pointer"
            title="전체 세계지도 보기"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            전체보기
          </button>
        </div>
      </div>

      {/* Main Map Grid: Left SVG Map + Right Live Country Briefing */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* SVG Map Canvas */}
        <div className="lg:col-span-8 relative bg-[#f0f4f9] dark:bg-[#081121] min-h-[340px] sm:min-h-[430px] flex items-center justify-center overflow-hidden border-b lg:border-b-0 lg:border-r border-[var(--border-line)]">
          {loadingGeo ? (
            <div className="text-sm font-bold text-[var(--text-muted)] animate-pulse">
              실제 국가 경계 지도(Natural Earth 110m GeoJSON)를 불러오는 중...
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              className="w-full h-full max-h-[480px] select-none"
              role="img"
              aria-label={`${indicator.indicator_name_ko} 세계 단계구분도`}
            >
              <g
                transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
                style={{ transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)" }}
              >
                {/* Graticule Equator & Tropics */}
                <line
                  x1={0}
                  y1={projectPoint(0, 0)[1]}
                  x2={MAP_WIDTH}
                  y2={projectPoint(0, 0)[1]}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  strokeWidth={0.5 / zoom}
                  opacity={0.45}
                />

                {features.map((feat, idx) => {
                  const iso3 = feat.properties?.iso3 || feat.id;
                  const pathD = geometryToSvgPath(feat.geometry);
                  if (!pathD) return null;
                  const isKorea = iso3 === "KOR";
                  const isSelected = iso3 === selectedCountryCode;
                  const isHovered = iso3 === hoveredCode;
                  const fill = isKorea ? "#e11d48" : getFillColor(iso3);

                  return (
                    <path
                      key={`${iso3}-${idx}`}
                      d={pathD}
                      fill={fill}
                      stroke={
                        isKorea
                          ? "#ffffff"
                          : isSelected || isHovered
                          ? "#0f172a"
                          : "#64748b"
                      }
                      strokeWidth={
                        isKorea
                          ? 1.6 / zoom
                          : isSelected || isHovered
                          ? 1.3 / zoom
                          : 0.45 / zoom
                      }
                      className="cursor-pointer transition-opacity duration-150 hover:opacity-90"
                      onMouseEnter={() => setHoveredCode(iso3)}
                      onMouseLeave={() => setHoveredCode(null)}
                      onClick={() => onSelectCountry(iso3)}
                    />
                  );
                })}

                {/* South Korea Callout Ring & Badge */}
                <g
                  transform={`translate(${korX}, ${korY})`}
                  className="cursor-pointer"
                  onClick={() => onSelectCountry("KOR")}
                >
                  <circle
                    r={9 / zoom}
                    fill="none"
                    stroke="#e11d48"
                    strokeWidth={2 / zoom}
                    opacity={0.85}
                  />
                  <circle r={4 / zoom} fill="#e11d48" stroke="#ffffff" strokeWidth={1.2 / zoom} />
                  <g transform={`translate(${10 / zoom}, ${-10 / zoom}) scale(${1 / zoom})`}>
                    <rect
                      x={0}
                      y={-18}
                      width={136}
                      height={24}
                      rx={5}
                      fill="#0A1428"
                      stroke="#fb7185"
                      strokeWidth={1.2}
                    />
                    <text
                      x={8}
                      y={-2}
                      fill="#ffffff"
                      fontSize={11}
                      fontWeight={800}
                    >
                      🇰🇷 한국: 세계 {indicator.korea_summary.world_rank}위
                    </text>
                  </g>
                </g>
              </g>
            </svg>
          )}

          {/* Bottom-left Color Scale Legend */}
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-[var(--bg-card)]/95 backdrop-blur-xs border border-[var(--border-line)] rounded-xl p-3 shadow-md text-xs">
            <div className="flex items-center justify-between gap-4 mb-1.5">
              <span className="font-extrabold text-[var(--text-main)]">
                범례 ({indicator.unit})
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {dirBadge.label}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {colorScale.palettes.map((hex, i) => {
                const labels = [
                  `하위 20%`,
                  `20~40%`,
                  `중위권`,
                  `60~80%`,
                  `상위 20%`,
                ];
                return (
                  <div key={hex} className="flex items-center gap-1">
                    <span
                      className="w-3.5 h-3.5 rounded-xs inline-block border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[11px] text-[var(--text-muted)] mr-1">
                      {labels[i]}
                    </span>
                  </div>
                );
              })}
              <div className="flex items-center gap-1">
                <span className="w-3.5 h-3.5 rounded-xs inline-block bg-[#e11d48]" />
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 mr-1">
                  대한민국
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3.5 h-3.5 rounded-xs inline-block bg-[#cbd5e1]" />
                <span className="text-[11px] text-[var(--text-muted)]">
                  자료 없음
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Selected / Hovered Country vs South Korea Live Card */}
        <div className="lg:col-span-4 p-5 flex flex-col justify-between bg-[var(--bg-card)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  지도 선택 국가 브리핑
                </span>
                <h3 className="text-xl font-black text-[var(--text-main)] flex items-center gap-2 mt-0.5">
                  <span>{activeCountryMeta?.flag || "🌐"}</span>
                  <span>{activeCountryMeta?.country_name_ko || activeCode}</span>
                  <span className="text-xs font-mono font-semibold text-[var(--text-muted)]">
                    ({activeCode})
                  </span>
                </h3>
              </div>
              {activeCode !== "KOR" && (
                <button
                  type="button"
                  onClick={() => onSelectCountry("KOR")}
                  className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  🇰🇷 한국으로 복귀
                </button>
              )}
            </div>

            {/* Active Country Metric Box */}
            <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)]">
              <div className="text-xs font-bold text-[var(--text-muted)] mb-1">
                {indicator.indicator_name_ko} ({indicator.reference_year}년)
              </div>
              {activeRankInfo ? (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-3xl font-black tabular-nums text-[var(--text-main)]">
                      {formatValue(activeRankInfo.value, indicator.decimals, indicator.unit)}
                    </span>
                    <span className="text-base font-black text-blue-700 dark:text-blue-300">
                      세계 {activeRankInfo.rank}위{" "}
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        / {activeRankInfo.total}개국
                      </span>
                    </span>
                  </div>
                  {activeCode !== "KOR" && korRankInfo && (
                    <div className="mt-3 pt-3 border-t border-[var(--border-line)] text-xs flex items-center justify-between">
                      <span className="text-[var(--text-muted)]">🇰🇷 대한민국과의 비교:</span>
                      <span className="font-bold text-[var(--text-main)]">
                        한국({formatValue(korRankInfo.value, indicator.decimals, indicator.unit)},{" "}
                        {korRankInfo.rank}위) 대비{" "}
                        {activeRankInfo.value >= korRankInfo.value ? "+" : ""}
                        {(activeRankInfo.value - korRankInfo.value).toLocaleString("ko-KR", {
                          maximumFractionDigits: indicator.decimals,
                        })}{" "}
                        {indicator.unit}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-3 text-sm font-semibold text-[var(--text-muted)]">
                  해당 기준 연도({indicator.reference_year}년)에 공식 관측 자료가 없습니다. (회색 표시)
                </div>
              )}
            </div>

            {/* Always-Visible South Korea Benchmark Summary */}
            <div className="p-4 rounded-xl border-2 border-rose-500/30 bg-rose-50/40 dark:bg-rose-950/20">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                  🇰🇷 대한민국 공식 순위 요약
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200">
                  상위 {indicator.korea_summary.world_percentile}%
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <div>
                  <span className="text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
                    세계 {indicator.korea_summary.world_rank}위
                  </span>
                  <span className="text-xs text-[var(--text-muted)] ml-1">
                    / 비교 가능 {indicator.korea_summary.world_total}개국
                  </span>
                </div>
                {indicator.korea_summary.oecd_rank && (
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-[var(--text-main)]">
                      OECD {indicator.korea_summary.oecd_rank}위
                    </span>
                    <span className="text-xs text-[var(--text-muted)] ml-1">
                      / {indicator.korea_summary.oecd_total}개국
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-rose-200/60 dark:border-rose-800/50 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[var(--text-muted)] block">바로 앞선 국가</span>
                  {indicator.korea_summary.above_world ? (
                    <span className="font-bold text-[var(--text-main)]">
                      {indicator.korea_summary.above_world.flag}{" "}
                      {indicator.korea_summary.above_world.country_name_ko} (
                      {indicator.korea_summary.above_world.rank}위)
                    </span>
                  ) : (
                    <span className="font-bold text-emerald-600">대한민국이 세계 1위</span>
                  )}
                </div>
                <div>
                  <span className="text-[var(--text-muted)] block">바로 뒤따르는 국가</span>
                  {indicator.korea_summary.below_world ? (
                    <span className="font-bold text-[var(--text-main)]">
                      {indicator.korea_summary.below_world.flag}{" "}
                      {indicator.korea_summary.below_world.country_name_ko} (
                      {indicator.korea_summary.below_world.rank}위)
                    </span>
                  ) : (
                    <span className="font-bold text-[var(--text-muted)]">최하위</span>
                  )}
                </div>
              </div>
            </div>

            {/* Metadata & Caveat Box (Section 3 Mandatory Items) */}
            <div className="text-xs space-y-1.5 text-[var(--text-muted)] bg-[var(--bg-subtle)]/50 p-3.5 rounded-xl border border-[var(--border-line)]">
              <div className="flex justify-between">
                <span>조사·발표기관:</span>
                <strong className="text-[var(--text-main)]">{indicator.source}</strong>
              </div>
              <div className="flex justify-between">
                <span>통계 기준 연도:</span>
                <strong className="text-[var(--text-main)]">{indicator.reference_year}년 (동일 연도 비교)</strong>
              </div>
              <div className="pt-1.5 border-t border-[var(--border-line)] flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  <strong>해석 주의:</strong> {indicator.story.limitations}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Links: Source & Country Detail */}
          <div className="pt-4 mt-4 border-t border-[var(--border-line)] flex items-center justify-between gap-2">
            <a
              href={indicator.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              공식 원자료 링크 <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <Link
              href={`/country/${activeCode}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A1428] dark:bg-blue-600 text-white text-xs font-bold hover:opacity-90 transition"
            >
              {activeCountryMeta?.country_name_ko || activeCode} 상세 프로필{" "}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
