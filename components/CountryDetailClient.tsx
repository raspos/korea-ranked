"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  ArrowLeft,
  Globe2,
  ExternalLink,
  Scale,
  TrendingUp,
  Info,
} from "lucide-react";
import { db } from "@/lib/data";
import { formatValue, formatCompactNumber, getDirectionBadge } from "@/lib/format";
import Navbar from "./Navbar";
import Footer from "./Footer";

interface CountryDetailClientProps {
  countryCode: string;
}

const QUICK_COUNTRY_SWITCH = [
  "KOR",
  "USA",
  "JPN",
  "CHN",
  "DEU",
  "GBR",
  "FRA",
  "TWN",
  "SGP",
  "CHE",
  "SWE",
  "AUS",
  "CAN",
  "IND",
  "VNM",
];

export default function CountryDetailClient({
  countryCode,
}: CountryDetailClientProps) {
  const code = countryCode.toUpperCase();
  const country = db.countries[code];
  const korMeta = db.countries["KOR"];
  const indicators = db.indicators;

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>("gdp_per_capita");

  // Compute all indicators for this country + Korea comparison
  const countryMetrics = useMemo(() => {
    return indicators.map((ind) => {
      const worldList = ind.rankings.WORLD || [];
      const oecdList = ind.rankings.OECD || [];

      const cWorld = worldList.find((r) => r.country_code === code);
      const cOecd = oecdList.find((r) => r.country_code === code);
      const kWorld = worldList.find((r) => r.country_code === "KOR");

      return {
        indicator: ind,
        value: ind.latest_values[code] ?? null,
        worldRank: cWorld?.rank ?? null,
        worldTotal: cWorld?.total_countries ?? ind.korea_summary.world_total,
        oecdRank: cOecd?.rank ?? null,
        oecdTotal: cOecd?.total_countries ?? ind.korea_summary.oecd_total,
        korValue: ind.korea_summary.value,
        korWorldRank: kWorld?.rank ?? ind.korea_summary.world_rank,
      };
    });
  }, [indicators, code]);

  const seriesIndicator = useMemo(() => {
    return (
      indicators.find((i) => i.indicator_id === selectedSeriesId) || indicators[0]
    );
  }, [indicators, selectedSeriesId]);

  const timeSeriesData = useMemo(() => {
    const kPts = seriesIndicator.korea_history || [];
    const cPts = seriesIndicator.country_trajectories?.[code] || [];
    const map = new Map<number, { year: number; KOR?: number; TARGET?: number }>();
    for (const p of kPts) {
      map.set(p.year, { year: p.year, KOR: p.value });
    }
    for (const p of cPts) {
      const row = map.get(p.year) || { year: p.year };
      row.TARGET = p.value;
      map.set(p.year, row);
    }
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [seriesIndicator, code]);

  if (!country) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg-page)]">
        <Navbar indicators={indicators} countries={db.countries} />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-3xl font-black">존재하지 않는 국가 코드입니다 ({code})</h1>
          <Link
            href="/country/KOR"
            className="inline-block px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-sm"
          >
            대한민국 상세 페이지로 이동
          </Link>
        </div>
        <Footer
          totalIndicators={db.metadata.total_indicators}
          totalCountries={db.metadata.total_countries}
          generatedAt={db.metadata.generated_at}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-main)]">
      <Navbar indicators={indicators} countries={db.countries} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10 flex-1 w-full">
        {/* Top Breadcrumb & Country Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-muted)] hover:text-blue-600"
          >
            <ArrowLeft className="w-4 h-4" /> 메인 대시보드로 돌아가기
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-[var(--text-muted)] mr-1">
              주요국 빠른 전환:
            </span>
            {QUICK_COUNTRY_SWITCH.map((c) => {
              const cm = db.countries[c];
              if (!cm) return null;
              return (
                <Link
                  key={c}
                  href={`/country/${c}`}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    c === code
                      ? "bg-[#0A1428] dark:bg-blue-600 text-white"
                      : "bg-[var(--bg-card)] border border-[var(--border-line)] text-[var(--text-body)] hover:border-blue-500"
                  }`}
                >
                  {cm.flag} {cm.country_name_ko}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Country Header Profile Card */}
        <div className="rounded-2xl bg-[#0A1428] text-white p-6 sm:p-8 shadow-md border-l-4 border-rose-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="text-5xl sm:text-6xl">{country.flag}</div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-extrabold px-2 py-0.5 rounded bg-blue-500/20 text-blue-300">
                    ISO3: {country.country_code}
                  </span>
                  {country.oecd_member && (
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      OECD 회원국
                    </span>
                  )}
                  {country.g20_member && (
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      G20 회원국
                    </span>
                  )}
                </div>
                <h1 className="text-3xl sm:text-4xl font-black mt-1">
                  {country.country_name_ko}{" "}
                  <span className="text-lg font-normal text-slate-300">
                    ({country.country_name_en})
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  권역: {country.region} · 소득그룹: {country.income_group || "분류 외"} · 수도:{" "}
                  {country.capital || "-"}
                </p>
              </div>
            </div>

            {code !== "KOR" && (
              <Link
                href={`/compare?countries=KOR,${code}`}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition shrink-0"
              >
                <Scale className="w-4 h-4" /> 🇰🇷 한국 vs {country.flag} {country.country_name_ko} 맞춤 비교표 열기
              </Link>
            )}
          </div>
        </div>

        {/* Historical Time Series Chart (Country vs South Korea) */}
        <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-[var(--text-main)] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <span>
                  주요 지표 장기 시계열 ({code === "KOR" ? "대한민국 단독 추이" : `대한민국 vs ${country.country_name_ko}`})
                </span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                출처: {seriesIndicator.source} · 단위: {seriesIndicator.unit}
              </p>
            </div>

            <select
              value={selectedSeriesId}
              onChange={(e) => setSelectedSeriesId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-subtle)] text-xs font-extrabold"
              aria-label="시계열 지표 선택"
            >
              {[
                "gdp_per_capita",
                "gdp_nominal",
                "gdp_per_capita_ppp",
                "life_expectancy",
                "fertility_rate",
                "rnd_pct_gdp",
                "exports_goods_services",
                "manufacturing_value_added",
                "co2_per_capita",
              ].map((id) => {
                const ind = indicators.find((i) => i.indicator_id === id);
                if (!ind) return null;
                return (
                  <option key={id} value={id}>
                    {ind.indicator_name_ko} ({ind.unit})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeriesData} margin={{ top: 10, right: 24, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                  tickFormatter={(v) => formatCompactNumber(Number(v), seriesIndicator.decimals)}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    return (
                      <div className="p-3 rounded-xl bg-[#0A1428] text-white text-xs shadow-xl space-y-1">
                        <div className="font-black text-blue-300">{label}년</div>
                        {payload.map((entry: any) => (
                          <div key={entry.name} className="flex justify-between gap-4">
                            <span>{entry.name}:</span>
                            <span className="font-bold font-mono">
                              {formatValue(
                                Number(entry.value),
                                seriesIndicator.decimals,
                                seriesIndicator.unit
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />
                <Line
                  type="monotone"
                  dataKey="KOR"
                  name={`🇰🇷 대한민국`}
                  stroke="#e11d48"
                  strokeWidth={3}
                  dot={false}
                />
                {code !== "KOR" && (
                  <Line
                    type="monotone"
                    dataKey="TARGET"
                    name={`${country.flag} ${country.country_name_ko}`}
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* All Indicators Table for this Country vs South Korea */}
        <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-5 border-b border-[var(--border-line)] bg-[var(--bg-subtle)]/50">
            <h2 className="text-lg font-black text-[var(--text-main)]">
              {country.flag} {country.country_name_ko} 전체 공식 지표 및 세계 순위 현황 (
              {countryMetrics.length}개 지표)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              동일 데이터베이스에서 추출한 해당 국가의 최신 관측값, 세계 순위, OECD 순위 및 대한민국과의 비교입니다.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[var(--border-line)] bg-[var(--bg-subtle)] text-xs font-extrabold text-[var(--text-muted)]">
                  <th className="py-3.5 px-4">분야 · 지표명</th>
                  <th className="py-3.5 px-4 text-right">기준연도</th>
                  <th className="py-3.5 px-4 text-right">
                    {country.flag} {country.country_name_ko} 수치
                  </th>
                  <th className="py-3.5 px-4 text-right">세계 순위</th>
                  <th className="py-3.5 px-4 text-right">OECD 순위</th>
                  {code !== "KOR" && (
                    <th className="py-3.5 px-4 text-right bg-rose-50/60 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300">
                      🇰🇷 대한민국 수치 (순위)
                    </th>
                  )}
                  <th className="py-3.5 px-4 text-right">공식 출처</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-line)] text-sm">
                {countryMetrics.map(
                  ({
                    indicator: ind,
                    value,
                    worldRank,
                    worldTotal,
                    oecdRank,
                    oecdTotal,
                    korValue,
                    korWorldRank,
                  }) => {
                    const dirBadge = getDirectionBadge(ind.direction);
                    return (
                      <tr key={ind.indicator_id} className="hover:bg-[var(--bg-subtle)]/40">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                              {ind.category_ko}
                            </span>
                            <Link
                              href={`/?indicator=${ind.indicator_id}#section-rankings`}
                              className="font-bold text-[var(--text-main)] hover:text-blue-600 hover:underline"
                            >
                              {ind.indicator_name_ko}
                            </Link>
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                            {dirBadge.label}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-[var(--text-muted)]">
                          {ind.reference_year}년
                        </td>
                        <td className="py-3 px-4 text-right font-black tabular-nums">
                          {value !== null
                            ? formatValue(value, ind.decimals, ind.unit)
                            : "자료 없음"}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {worldRank ? (
                            <span className="font-extrabold text-blue-600 dark:text-blue-400">
                              {worldRank}위{" "}
                              <span className="text-xs font-normal text-[var(--text-muted)]">
                                / {worldTotal}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-[var(--text-muted)]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {oecdRank ? (
                            <span className="font-bold">
                              {oecdRank}위{" "}
                              <span className="text-xs font-normal text-[var(--text-muted)]">
                                / {oecdTotal}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-[var(--text-muted)]">비회원/결측</span>
                          )}
                        </td>
                        {code !== "KOR" && (
                          <td className="py-3 px-4 text-right tabular-nums bg-rose-50/30 dark:bg-rose-950/10">
                            <div className="font-bold text-rose-600 dark:text-rose-400">
                              {formatValue(korValue, ind.decimals, ind.unit)}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">
                              세계 {korWorldRank}위
                            </div>
                          </td>
                        )}
                        <td className="py-3 px-4 text-right text-xs">
                          <a
                            href={ind.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                          >
                            {ind.source.split(" ")[0]} <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Footer
        totalIndicators={db.metadata.total_indicators}
        totalCountries={db.metadata.total_countries}
        generatedAt={db.metadata.generated_at}
      />
    </div>
  );
}
