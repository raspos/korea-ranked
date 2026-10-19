"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";
import { Play, Pause, RotateCcw, History, TrendingUp, Info } from "lucide-react";
import { IndicatorBundle, CountryMeta } from "@/lib/types";
import { formatValue, formatCompactNumber } from "@/lib/format";

interface FiftyYearTimelineSectionProps {
  indicators: IndicatorBundle[];
  countries: Record<string, CountryMeta>;
}

const TIMELINE_CANDIDATE_IDS = [
  "gdp_nominal",
  "gdp_per_capita",
  "gdp_per_capita_ppp",
  "exports_goods_services",
  "life_expectancy",
  "fertility_rate",
  "rnd_pct_gdp",
  "tertiary_enrollment",
  "manufacturing_value_added",
  "infant_mortality_rate",
  "urban_population_pct",
  "co2_per_capita",
];

const PEER_COLORS: Record<string, string> = {
  KOR: "#e11d48",
  USA: "#2563eb",
  JPN: "#d97706",
  CHN: "#7c3aed",
  DEU: "#059669",
  GBR: "#0891b2",
};

export default function FiftyYearTimelineSection({
  indicators,
  countries,
}: FiftyYearTimelineSectionProps) {
  const timelineIndicators = useMemo(() => {
    return TIMELINE_CANDIDATE_IDS.map((id) =>
      indicators.find((i) => i.indicator_id === id)
    ).filter((item): item is IndicatorBundle => Boolean(item && item.korea_history.length >= 5));
  }, [indicators]);

  const [selectedIndId, setSelectedIndId] = useState<string>("gdp_per_capita");
  const activeIndicator = useMemo(
    () =>
      timelineIndicators.find((i) => i.indicator_id === selectedIndId) ||
      timelineIndicators[0],
    [timelineIndicators, selectedIndId]
  );

  const historyPoints = activeIndicator?.korea_history || [];
  const [yearIndex, setYearIndex] = useState<number>(
    Math.max(0, historyPoints.length - 1)
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [chartMode, setChartMode] = useState<"VALUE" | "RANK">("VALUE");
  const [comparePeers, setComparePeers] = useState<string[]>(["JPN", "USA", "DEU", "CHN"]);

  // Reset yearIndex to latest when indicator changes
  useEffect(() => {
    setIsPlaying(false);
    setYearIndex(Math.max(0, (activeIndicator?.korea_history.length || 1) - 1));
  }, [activeIndicator?.indicator_id, activeIndicator?.korea_history.length]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setYearIndex((prev) => {
        if (prev >= historyPoints.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 380);
    return () => clearInterval(timer);
  }, [isPlaying, historyPoints.length]);

  const currentPoint = historyPoints[yearIndex] || historyPoints[historyPoints.length - 1];
  const firstPoint = historyPoints[0];

  // Build multi-country time series data for available observed years (No fake interpolation!)
  const multiSeriesData = useMemo(() => {
    if (!activeIndicator) return [];
    const traj = activeIndicator.country_trajectories || {};
    const yearMap = new Map<number, Record<string, any>>();

    for (const pt of activeIndicator.korea_history) {
      yearMap.set(pt.year, {
        year: pt.year,
        KOR: pt.value,
        KOR_rank: pt.world_rank,
        KOR_total: pt.world_total,
      });
    }

    for (const code of comparePeers) {
      const pts = traj[code] || [];
      for (const pt of pts) {
        const row = yearMap.get(pt.year) || { year: pt.year };
        row[code] = pt.value;
        row[`${code}_rank`] = pt.world_rank;
        yearMap.set(pt.year, row);
      }
    }

    return Array.from(yearMap.values()).sort((a, b) => a.year - b.year);
  }, [activeIndicator, comparePeers]);

  // Find closest historical snapshot for currentPoint.year
  const closestSnapshot = useMemo(() => {
    if (!activeIndicator || !currentPoint) return null;
    const snaps = activeIndicator.historical_snapshots || {};
    const exact = snaps[String(currentPoint.year)];
    if (exact) return exact;
    const snapYears = Object.keys(snaps).map(Number).sort((a, b) => a - b);
    if (snapYears.length === 0) return null;
    let bestYr = snapYears[0];
    for (const y of snapYears) {
      if (Math.abs(y - currentPoint.year) < Math.abs(bestYr - currentPoint.year)) {
        bestYr = y;
      }
    }
    return snaps[String(bestYr)];
  }, [activeIndicator, currentPoint]);

  if (!activeIndicator || !currentPoint) return null;

  const multipleChange =
    firstPoint && firstPoint.value > 0
      ? (currentPoint.value / firstPoint.value).toFixed(1)
      : null;
  const rankDelta = firstPoint ? firstPoint.world_rank - currentPoint.world_rank : 0;

  return (
    <section
      id="section-timeline"
      className="py-16 bg-[#071124] text-white border-b border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-rose-400 mb-2">
              <History className="w-4 h-4" />
              <span>CORE FEATURE C · 50 YEARS OF KOREA (1970–{activeIndicator.last_available_year})</span>
            </div>
            <h2 className="title-section text-white">
              대한민국의 50년 — “우리는 언제 여기까지 왔을까?”
            </h2>
            <p className="body-editorial text-slate-300 mt-2 max-w-3xl">
              1970년부터 최신 확인 연도까지 대한민국의 수치와 세계 순위가 어떻게 움직였는지 추적합니다.
              실제 관측값이 없는 연도를 임의 보간하지 않고 공식 기록이 존재하는 연도만 정직하게 표시합니다.
            </p>
          </div>
        </div>

        {/* Indicator Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {timelineIndicators.map((ind) => {
            const active = ind.indicator_id === activeIndicator.indicator_id;
            return (
              <button
                key={ind.indicator_id}
                type="button"
                onClick={() => setSelectedIndId(ind.indicator_id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? "bg-rose-600 text-white shadow-md"
                    : "bg-slate-800/90 text-slate-300 hover:bg-slate-700 border border-slate-700"
                }`}
              >
                {ind.indicator_name_ko} ({ind.first_available_year}~{ind.last_available_year})
              </button>
            );
          })}
        </div>

        {/* Interactive Playback Controller & Scrubber */}
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/90 border border-slate-700/80 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (yearIndex >= historyPoints.length - 1) {
                    setYearIndex(0);
                  }
                  setIsPlaying(!isPlaying);
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm flex items-center gap-2 transition cursor-pointer shadow-md"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? "일시정지" : "50년 변화 재생"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setYearIndex(0);
                }}
                className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {firstPoint?.year}년으로
              </button>

              {/* Quick Decade Jump Buttons */}
              <div className="hidden sm:flex items-center gap-1.5 ml-2">
                {[1970, 1980, 1990, 2000, 2010, 2020, activeIndicator.last_available_year].map(
                  (targetYr) => {
                    const idx = historyPoints.findIndex((p) => p.year >= targetYr);
                    if (idx === -1) return null;
                    const actualYr = historyPoints[idx].year;
                    return (
                      <button
                        key={targetYr}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setYearIndex(idx);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                          currentPoint.year === actualYr
                            ? "bg-blue-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {actualYr}년
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Chart Mode Toggle */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setChartMode("VALUE")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  chartMode === "VALUE"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                수치 시계열 비교 ({activeIndicator.unit})
              </button>
              <button
                type="button"
                onClick={() => setChartMode("RANK")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  chartMode === "RANK"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                세계 순위 궤적 (1위~하위)
              </button>
            </div>
          </div>

          {/* Year Range Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono text-slate-400">
              <span>관측 시작: {firstPoint?.year}년</span>
              <span className="text-base font-black text-rose-400">
                선택 연도: {currentPoint.year}년 ({yearIndex + 1} / {historyPoints.length}개 관측연도)
              </span>
              <span>최신 관측: {historyPoints[historyPoints.length - 1]?.year}년</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0, historyPoints.length - 1)}
              value={yearIndex}
              onChange={(e) => {
                setIsPlaying(false);
                setYearIndex(Number(e.target.value));
              }}
              className="w-full accent-rose-500 h-2 bg-slate-700 rounded-lg cursor-pointer"
              aria-label="연도 선택 슬라이더"
            />
          </div>

          {/* Live Year Comparison Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-800/90 border border-rose-500/40">
              <div className="text-xs font-bold text-rose-300">
                {currentPoint.year}년 대한민국 세계 순위
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-black text-white tabular-nums">
                  세계 {currentPoint.world_rank}위
                </span>
                <span className="text-xs text-slate-400">
                  / {currentPoint.world_total}개국
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-300">
                {firstPoint.year}년({firstPoint.world_rank}위/{firstPoint.world_total}개국) 대비{" "}
                <strong className={rankDelta >= 0 ? "text-emerald-400" : "text-amber-400"}>
                  {rankDelta > 0
                    ? `${rankDelta}계단 상승 ▲`
                    : rankDelta < 0
                    ? `${Math.abs(rankDelta)}계단 하락 ▼`
                    : "순위 동일"}
                </strong>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700">
              <div className="text-xs font-bold text-slate-300">
                {currentPoint.year}년 대한민국 수치
              </div>
              <div className="mt-1 text-3xl font-black text-blue-300 tabular-nums">
                {formatValue(currentPoint.value, activeIndicator.decimals, activeIndicator.unit)}
              </div>
              <div className="mt-2 text-xs text-slate-400">
                {firstPoint.year}년(
                {formatValue(firstPoint.value, activeIndicator.decimals, activeIndicator.unit)}) 대비{" "}
                {multipleChange ? `약 ${multipleChange}배` : "-"}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700">
              <div className="text-xs font-bold text-slate-300">
                {currentPoint.year}년 OECD 내 위치
              </div>
              <div className="mt-1 text-3xl font-black text-white tabular-nums">
                {currentPoint.oecd_rank
                  ? `OECD ${currentPoint.oecd_rank}위`
                  : "자료 없음"}
              </div>
              <div className="mt-2 text-xs text-slate-400">
                당해 연도 관측 가능한 OECD {currentPoint.oecd_total || "-"}개 회원국 기준
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700">
              <div className="text-xs font-bold text-slate-300">
                {currentPoint.year}년 세계 1위 국가
              </div>
              <div className="mt-1 text-2xl font-black text-amber-300 truncate">
                {currentPoint.top1_code
                  ? `${countries[currentPoint.top1_code]?.flag || "🌐"} ${
                      countries[currentPoint.top1_code]?.country_name_ko || currentPoint.top1_code
                    }`
                  : "-"}
              </div>
              <div className="mt-2 text-xs text-slate-400">
                1위 수치:{" "}
                {currentPoint.top1_value !== null
                  ? formatValue(
                      currentPoint.top1_value,
                      activeIndicator.decimals,
                      activeIndicator.unit
                    )
                  : "-"}
              </div>
            </div>
          </div>
        </div>

        {/* Chart + Historical Snapshot Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Time Series / Rank Trajectory Chart */}
          <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-900/90 border border-slate-700/80 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-lg font-black text-white">
                    {chartMode === "VALUE"
                      ? `${activeIndicator.indicator_name_ko} 장기 시계열 비교 (${activeIndicator.first_available_year}~${activeIndicator.last_available_year})`
                      : `${activeIndicator.indicator_name_ko} 세계 순위 변화 궤적 (위쪽이 1위)`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    붉은 실선이 대한민국(🇰🇷)이며, 점선 수직선은 현재 선택한 {currentPoint.year}년을 가리킵니다.
                  </p>
                </div>
              </div>

              <div className="h-[370px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={multiSeriesData}
                    margin={{ top: 12, right: 24, left: 10, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis
                      dataKey="year"
                      tick={{ fontSize: 12, fill: "#94a3b8" }}
                    />
                    <YAxis
                      reversed={chartMode === "RANK"}
                      domain={chartMode === "RANK" ? [1, "auto"] : ["auto", "auto"]}
                      tick={{ fontSize: 12, fill: "#94a3b8" }}
                      tickFormatter={(v) =>
                        chartMode === "RANK"
                          ? `${v}위`
                          : formatCompactNumber(Number(v), activeIndicator.decimals)
                      }
                    />
                    <ReferenceLine
                      x={currentPoint.year}
                      stroke="#fb7185"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload || !payload.length) return null;
                        return (
                          <div className="p-3 rounded-xl bg-[#040914] text-white text-xs shadow-2xl border border-slate-700 space-y-1">
                            <div className="font-black text-sm text-rose-400">
                              {label}년 공식 관측치
                            </div>
                            {payload.map((entry: any) => {
                              const code = String(entry.dataKey).replace("_rank", "");
                              const cm = countries[code];
                              return (
                                <div key={entry.dataKey} className="flex justify-between gap-4">
                                  <span style={{ color: entry.color }} className="font-bold">
                                    {cm?.flag} {cm?.country_name_ko || code}:
                                  </span>
                                  <span className="font-mono font-bold">
                                    {chartMode === "RANK"
                                      ? `세계 ${entry.value}위`
                                      : formatValue(
                                          Number(entry.value),
                                          activeIndicator.decimals,
                                          activeIndicator.unit
                                        )}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />
                    {["KOR", ...comparePeers].map((code) => {
                      const cm = countries[code];
                      const dataKey = chartMode === "RANK" ? `${code}_rank` : code;
                      return (
                        <Line
                          key={code}
                          type="monotone"
                          dataKey={dataKey}
                          name={`${cm?.flag || ""} ${cm?.country_name_ko || code}`}
                          stroke={PEER_COLORS[code] || "#94a3b8"}
                          strokeWidth={code === "KOR" ? 3.5 : 1.8}
                          dot={code === "KOR" ? { r: 2.5 } : false}
                          connectNulls={false}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                원칙 준수: 결측 연도를 선형 보간해 가상의 순위를 만들지 않으며(`connectNulls=false`), 명목·실질·PPP 가격 단위를 엄격히 구분합니다.
              </span>
            </div>
          </div>

          {/* Right: Historical Year Snapshot Leaderboard */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-700/80 flex flex-col justify-between">
            <div>
              <div className="border-b border-slate-800 pb-3 mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-400">
                  HISTORICAL SNAPSHOT
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">
                  {closestSnapshot?.year || currentPoint.year}년 당시 세계 상위권 & 한국
                </h3>
                <p className="text-xs text-slate-400">
                  비교 가능 {closestSnapshot?.total_countries || currentPoint.world_total}개국 중 주요 순위
                </p>
              </div>

              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                {closestSnapshot?.entries.map((entry) => {
                  const cm = countries[entry.country_code];
                  const isKor = entry.country_code === "KOR";
                  return (
                    <div
                      key={entry.country_code}
                      className={`px-3 py-2 rounded-lg flex items-center justify-between text-xs ${
                        isKor
                          ? "bg-rose-600/30 border border-rose-500 text-white font-black"
                          : "bg-slate-800/70 text-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 font-mono font-bold text-slate-400">
                          {entry.rank}위
                        </span>
                        <span>{cm?.flag || "🌐"}</span>
                        <span className="truncate">{cm?.country_name_ko || entry.country_code}</span>
                      </div>
                      <span className="font-mono font-bold tabular-nums shrink-0 ml-2">
                        {formatValue(entry.value, activeIndicator.decimals, activeIndicator.unit)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 text-xs text-slate-400">
              출처: {activeIndicator.source} ({activeIndicator.wb_code})
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
