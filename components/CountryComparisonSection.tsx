"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Cell,
} from "recharts";
import { Scale, SlidersHorizontal, Info, ArrowUpRight } from "lucide-react";
import { IndicatorBundle, CountryMeta } from "@/lib/types";
import { formatValue, formatCompactNumber } from "@/lib/format";
import { COMPARE_CANDIDATE_CODES } from "@/lib/data";

interface CountryComparisonSectionProps {
  indicators: IndicatorBundle[];
  countries: Record<string, CountryMeta>;
}

const COUNTRY_COLORS: Record<string, string> = {
  KOR: "#e11d48",
  USA: "#2563eb",
  JPN: "#d97706",
  CHN: "#7c3aed",
  DEU: "#059669",
};

const FALLBACK_COLORS = ["#0891b2", "#4f46e5", "#ca8a04", "#16a34a"];

const RADAR_INDICATOR_IDS = [
  "gdp_per_capita_ppp",
  "rnd_pct_gdp",
  "exports_goods_services",
  "life_expectancy",
  "manufacturing_value_added",
  "tertiary_enrollment",
];

const CORE_COMPARISON_IDS = [
  "gdp_nominal",
  "gdp_per_capita",
  "gdp_per_capita_ppp",
  "rnd_pct_gdp",
  "high_tech_exports",
  "life_expectancy",
  "fertility_rate",
  "working_hours_oecd",
  "suicide_mortality_rate",
  "co2_per_capita",
  "industrial_robot_density",
  "pisa_math_oecd",
];

export default function CountryComparisonSection({
  indicators,
  countries,
}: CountryComparisonSectionProps) {
  // South Korea + up to 4 selected countries (Section 6 rule)
  const [selectedPeers, setSelectedPeers] = useState<string[]>([
    "USA",
    "JPN",
    "DEU",
    "CHN",
  ]);
  const [bubbleXId, setBubbleXId] = useState<string>("gdp_per_capita");
  const [bubbleYId, setBubbleYId] = useState<string>("life_expectancy");
  const [bubbleZId, setBubbleZId] = useState<string>("population_total");

  const togglePeer = (code: string) => {
    if (code === "KOR") return;
    setSelectedPeers((prev) => {
      if (prev.includes(code)) {
        return prev.filter((c) => c !== code);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), code];
      }
      return [...prev, code];
    });
  };

  const activeCountryCodes = useMemo(() => ["KOR", ...selectedPeers], [selectedPeers]);

  const indMap = useMemo(() => {
    const map: Record<string, IndicatorBundle> = {};
    for (const ind of indicators) {
      map[ind.indicator_id] = ind;
    }
    return map;
  }, [indicators]);

  // Build Normalized Radar Data (Section 18-6: Explicitly specify normalization formula)
  // Formula: World Percentile Score = (1 - (rank - 1) / total_countries) * 100
  const radarData = useMemo(() => {
    return RADAR_INDICATOR_IDS.map((id) => {
      const ind = indMap[id];
      if (!ind) return null;
      const rkLookup: Record<string, { rank: number; total: number; value: number }> = {};
      for (const r of ind.rankings.WORLD || []) {
        rkLookup[r.country_code] = {
          rank: r.rank,
          total: r.total_countries,
          value: r.value,
        };
      }
      const row: Record<string, any> = {
        indicator_id: id,
        subject: ind.indicator_name_ko.replace(/\s*\(.*?\)/g, ""),
        reference_year: ind.reference_year,
        unit: ind.unit,
      };
      for (const c of activeCountryCodes) {
        const entry = rkLookup[c];
        if (entry && entry.total > 1) {
          row[c] = +((1 - (entry.rank - 1) / entry.total) * 100).toFixed(1);
          row[`${c}_raw`] = entry.value;
          row[`${c}_rank`] = entry.rank;
          row[`${c}_total`] = entry.total;
        } else {
          row[c] = null;
        }
      }
      return row;
    }).filter(Boolean);
  }, [indMap, activeCountryCodes]);

  // Build 2-Variable Bubble Chart Data (Section 18-3)
  const bubbleData = useMemo(() => {
    const xInd = indMap[bubbleXId];
    const yInd = indMap[bubbleYId];
    const zInd = indMap[bubbleZId];
    if (!xInd || !yInd || !zInd) return [];

    return COMPARE_CANDIDATE_CODES.map((code) => {
      const cm = countries[code];
      const xVal = xInd.latest_values[code];
      const yVal = yInd.latest_values[code];
      const zVal = zInd.latest_values[code];
      if (xVal === undefined || yVal === undefined) return null;
      return {
        code,
        name_ko: cm?.country_name_ko || code,
        flag: cm?.flag || "🌐",
        x: xVal,
        y: yVal,
        z: zVal || 100,
        isKorea: code === "KOR",
        isPeer: selectedPeers.includes(code),
      };
    }).filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [indMap, bubbleXId, bubbleYId, bubbleZId, countries, selectedPeers]);

  const getColorForCode = (code: string, idx: number) => {
    return COUNTRY_COLORS[code] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
  };

  return (
    <section id="section-compare" className="py-16 border-b border-[var(--border-line)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
              <Scale className="w-4 h-4" />
              <span>CORE FEATURE B · KOREA VS WORLD</span>
            </div>
            <h2 className="title-section text-[var(--text-main)]">
              대한민국 vs 세계 주요국 다차원 비교
            </h2>
            <p className="body-editorial text-[var(--text-muted)] mt-2 max-w-3xl">
              대한민국(🇰🇷)을 기준으로 최대 4개 비교 국가를 선택하세요. 관측값이 없는 국가는 임의 추정 없이{" "}
              <strong>&lsquo;자료 없음&rsquo;</strong>으로 정직하게 표시합니다.
            </p>
          </div>

          <Link
            href={`/compare?countries=${activeCountryCodes.join(",")}`}
            className="px-4 py-2.5 rounded-xl bg-[#0A1428] dark:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:opacity-90 transition shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" /> 나만의 비교표 빌더 및 CSV/PNG 다운로드{" "}
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Country Picker Bar (Anchor KOR + up to 4 peers) */}
        <div className="p-4 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-extrabold text-[var(--text-main)]">
              비교 대상 국가 선택 (🇰🇷 한국 고정 + 최대 4개국 선택 가능 · 현재 {selectedPeers.length}/4개국):
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              국가 버튼 클릭 시 비교군에 즉시 반영됩니다.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {COMPARE_CANDIDATE_CODES.map((code) => {
              const cm = countries[code];
              if (!cm) return null;
              const isKor = code === "KOR";
              const isSelected = isKor || selectedPeers.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => togglePeer(code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                    isKor
                      ? "bg-rose-600 text-white shadow-xs"
                      : isSelected
                      ? "bg-[#0A1428] dark:bg-blue-600 text-white shadow-xs"
                      : "bg-[var(--bg-subtle)] text-[var(--text-body)] hover:border-blue-500 border border-transparent"
                  }`}
                >
                  <span>{cm.flag}</span>
                  <span>{cm.country_name_ko}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Charts Row: Left Normalized Radar Chart + Right 2-Variable Bubble Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Radar Chart */}
          <div className="lg:col-span-6 p-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-lg font-black text-[var(--text-main)]">
                  6대 핵심 역량 백분위 레이더 차트
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  변환식: 세계 백분위(0~100)
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                서로 다른 단위를 가진 원자료(달러, %, 세, 명)를 그대로 같은 축에 놓지 않고, 각 지표별{" "}
                <strong>전 세계 비교 가능 국가 내 상위 백분위 점수</strong>{" "}
                {`((1 - (순위-1)/전체국가수) × 100)`}로 표준화해 비교합니다.
              </p>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                    <PolarGrid stroke="#94a3b8" strokeOpacity={0.35} />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fontSize: 12, fontWeight: 700, fill: "var(--text-main)" }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fontSize: 10, fill: "var(--text-muted)" }}
                    />
                    {activeCountryCodes.map((code, idx) => {
                      const cm = countries[code];
                      const color = getColorForCode(code, idx);
                      return (
                        <Radar
                          key={code}
                          name={`${cm?.flag || ""} ${cm?.country_name_ko || code}`}
                          dataKey={code}
                          stroke={color}
                          strokeWidth={code === "KOR" ? 3 : 2}
                          fill={color}
                          fillOpacity={code === "KOR" ? 0.28 : 0.08}
                        />
                      );
                    })}
                    <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="p-3 rounded-xl bg-[#0A1428] text-white text-xs shadow-xl border border-slate-700 space-y-1">
                            <div className="font-black text-sm text-blue-300">
                              {row.subject} ({row.reference_year}년)
                            </div>
                            {activeCountryCodes.map((c) => {
                              const cm = countries[c];
                              const raw = row[`${c}_raw`];
                              const rk = row[`${c}_rank`];
                              const tot = row[`${c}_total`];
                              return (
                                <div key={c} className="flex justify-between gap-4">
                                  <span>
                                    {cm?.flag} {cm?.country_name_ko}:
                                  </span>
                                  <span className="font-bold tabular-nums">
                                    {raw !== undefined
                                      ? `${raw.toLocaleString("ko-KR")} ${row.unit} (세계 ${rk}/${tot}위, 상위 ${(
                                          100 - row[c]
                                        ).toFixed(1)}%)`
                                      : "자료 없음"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-2 pt-3 border-t border-[var(--border-line)] text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                바깥쪽(100)에 가까울수록 전 세계 비교 가능 국가 중 1위에 가깝습니다. 임의의 종합점수로 합산하지 않습니다.
              </span>
            </div>
          </div>

          {/* 2-Variable Bubble Chart */}
          <div className="lg:col-span-6 p-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-lg font-black text-[var(--text-main)]">
                  다변수 버블 차트 (X축 · Y축 · 원 크기)
                </h3>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <select
                    value={bubbleXId}
                    onChange={(e) => setBubbleXId(e.target.value)}
                    className="px-2 py-1 rounded border border-[var(--border-line)] bg-[var(--bg-subtle)] font-bold"
                    aria-label="X축 지표 선택"
                  >
                    <option value="gdp_per_capita">X축: 1인당 명목 GDP</option>
                    <option value="gdp_per_capita_ppp">X축: 1인당 PPP GDP</option>
                    <option value="rnd_pct_gdp">X축: R&D 투자 비중</option>
                    <option value="manufacturing_pct_gdp">X축: 제조업 GDP 비중</option>
                  </select>
                  <select
                    value={bubbleYId}
                    onChange={(e) => setBubbleYId(e.target.value)}
                    className="px-2 py-1 rounded border border-[var(--border-line)] bg-[var(--bg-subtle)] font-bold"
                    aria-label="Y축 지표 선택"
                  >
                    <option value="life_expectancy">Y축: 기대수명</option>
                    <option value="fertility_rate">Y축: 합계출산율</option>
                    <option value="rnd_pct_gdp">Y축: R&D 투자 비중</option>
                    <option value="co2_per_capita">Y축: 1인당 CO₂ 배출량</option>
                  </select>
                </div>
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                X축: <strong>{indMap[bubbleXId]?.indicator_name_ko}</strong> ({indMap[bubbleXId]?.unit}) · Y축:{" "}
                <strong>{indMap[bubbleYId]?.indicator_name_ko}</strong> ({indMap[bubbleYId]?.unit}) · 원 크기:{" "}
                <strong>총인구</strong>
              </p>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 12, right: 20, bottom: 20, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis
                      type="number"
                      dataKey="x"
                      name={indMap[bubbleXId]?.indicator_name_ko}
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                      tickFormatter={(v) => formatCompactNumber(Number(v), 1)}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      name={indMap[bubbleYId]?.indicator_name_ko}
                      domain={["auto", "auto"]}
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    />
                    <ZAxis type="number" dataKey="z" range={[80, 900]} />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="p-3 rounded-xl bg-[#0A1428] text-white text-xs shadow-xl border border-slate-700 space-y-1">
                            <div className="font-black text-sm">
                              {d.flag} {d.name_ko} ({d.code})
                            </div>
                            <div>
                              {indMap[bubbleXId]?.indicator_name_ko}:{" "}
                              <strong className="text-blue-300">
                                {formatValue(d.x, indMap[bubbleXId]?.decimals, indMap[bubbleXId]?.unit)}
                              </strong>{" "}
                              ({indMap[bubbleXId]?.reference_year}년)
                            </div>
                            <div>
                              {indMap[bubbleYId]?.indicator_name_ko}:{" "}
                              <strong className="text-rose-300">
                                {formatValue(d.y, indMap[bubbleYId]?.decimals, indMap[bubbleYId]?.unit)}
                              </strong>{" "}
                              ({indMap[bubbleYId]?.reference_year}년)
                            </div>
                            <div className="text-slate-300">
                              총인구: {formatCompactNumber(d.z, 0)}만 명
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Scatter data={bubbleData}>
                      {bubbleData.map((entry) => (
                        <Cell
                          key={entry.code}
                          fill={
                            entry.isKorea
                              ? "#e11d48"
                              : entry.isPeer
                              ? "#2563eb"
                              : "#94a3b8"
                          }
                          fillOpacity={entry.isKorea ? 0.95 : entry.isPeer ? 0.8 : 0.45}
                          stroke={entry.isKorea ? "#ffffff" : "none"}
                          strokeWidth={entry.isKorea ? 2 : 0}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-2 pt-3 border-t border-[var(--border-line)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-bold text-rose-600">
                  <i className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> 대한민국
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-blue-600">
                  <i className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> 선택 비교국
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" /> 기타 주요국
                </span>
              </div>
              <span>출처: World Bank WDI</span>
            </div>
          </div>
        </div>

        {/* Multi-Indicator Comparison Matrix Table (12 Key Indicators across Selected Countries) */}
        <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-[var(--border-line)] bg-[var(--bg-subtle)]/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-black text-[var(--text-main)]">
                선택 국가 핵심 지표 비교 매트릭스 ({activeCountryCodes.length}개국)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                각 칸에는 공식 수치와 세계 순위(또는 OECD 순위)가 함께 표시됩니다. 관측값이 없는 국가는 &lsquo;자료 없음&rsquo;으로 표기합니다.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[var(--border-line)] bg-[var(--bg-subtle)] text-xs font-extrabold text-[var(--text-muted)]">
                  <th className="py-3.5 px-4">지표명 (기준연도 · 단위)</th>
                  {activeCountryCodes.map((code) => {
                    const cm = countries[code];
                    const isKor = code === "KOR";
                    return (
                      <th
                        key={code}
                        className={`py-3.5 px-4 text-right ${
                          isKor
                            ? "bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300"
                            : "text-[var(--text-main)]"
                        }`}
                      >
                        <Link href={`/country/${code}`} className="hover:underline inline-flex items-center gap-1">
                          <span>{cm?.flag}</span>
                          <span>{cm?.country_name_ko || code}</span>
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-line)] text-sm">
                {CORE_COMPARISON_IDS.map((id) => {
                  const ind = indMap[id];
                  if (!ind) return null;
                  const rkMap: Record<string, number> = {};
                  const scopeList =
                    ind.ranking_scope === "OECD" ? ind.rankings.OECD : ind.rankings.WORLD;
                  for (const r of scopeList || []) {
                    rkMap[r.country_code] = r.rank;
                  }
                  const totalCount =
                    ind.ranking_scope === "OECD"
                      ? ind.korea_summary.oecd_total
                      : ind.korea_summary.world_total;

                  return (
                    <tr key={id} className="hover:bg-[var(--bg-subtle)]/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[var(--text-main)]">
                          {ind.indicator_name_ko}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {ind.reference_year}년 · 단위: {ind.unit} · 출처: {ind.source}
                        </div>
                      </td>
                      {activeCountryCodes.map((code) => {
                        const val = ind.latest_values[code];
                        const rk = rkMap[code];
                        const isKor = code === "KOR";
                        return (
                          <td
                            key={code}
                            className={`py-3.5 px-4 text-right tabular-nums ${
                              isKor ? "bg-rose-50/40 dark:bg-rose-950/20" : ""
                            }`}
                          >
                            {val !== undefined && val !== null ? (
                              <>
                                <div
                                  className={`font-black ${
                                    isKor
                                      ? "text-rose-600 dark:text-rose-400"
                                      : "text-[var(--text-main)]"
                                  }`}
                                >
                                  {formatValue(val, ind.decimals, ind.unit)}
                                </div>
                                <div className="text-xs text-[var(--text-muted)]">
                                  {rk
                                    ? `${ind.ranking_scope === "OECD" ? "OECD" : "세계"} ${rk}위 / ${totalCount}개국`
                                    : "비교집단 외"}
                                </div>
                              </>
                            ) : (
                              <span className="text-xs font-semibold text-[var(--text-muted)]">
                                자료 없음
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
