"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  SlidersHorizontal,
  Download,
  Share2,
  Check,
  FileSpreadsheet,
  FileCode,
  FileText,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { db, COMPARE_CANDIDATE_CODES } from "@/lib/data";
import { formatValue, formatCompactNumber } from "@/lib/format";
import Navbar from "./Navbar";
import Footer from "./Footer";

const DEFAULT_COMPARE_COUNTRIES = ["KOR", "JPN", "USA", "DEU"];
const DEFAULT_COMPARE_INDICATORS = [
  "gdp_nominal",
  "gdp_per_capita",
  "life_expectancy",
  "fertility_rate",
  "rnd_pct_gdp",
  "working_hours_oecd",
];

const COUNTRY_BAR_COLORS: Record<string, string> = {
  KOR: "#e11d48",
  JPN: "#d97706",
  USA: "#2563eb",
  DEU: "#059669",
  CHN: "#7c3aed",
  GBR: "#0891b2",
  FRA: "#4f46e5",
};

export default function CustomCompareClient() {
  const indicators = db.indicators;
  const countries = db.countries;

  const [selectedCountries, setSelectedCountries] = useState<string[]>(
    DEFAULT_COMPARE_COUNTRIES
  );
  const [selectedIndIds, setSelectedIndIds] = useState<string[]>(
    DEFAULT_COMPARE_INDICATORS
  );
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  // Read URL params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cParam = params.get("countries");
    const iParam = params.get("indicators");

    if (cParam) {
      const codes = cParam
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter((c) => Boolean(countries[c]));
      if (codes.length > 0) {
        if (!codes.includes("KOR")) codes.unshift("KOR");
        setSelectedCountries(codes.slice(0, 6));
      }
    }

    if (iParam) {
      const ids = iParam
        .split(",")
        .map((s) => s.trim())
        .filter((id) => indicators.some((ind) => ind.indicator_id === id));
      if (ids.length > 0) {
        setSelectedIndIds(ids);
      }
    }
  }, [countries, indicators]);

  // Sync state to URL query parameters so shared links reproduce exact state (Section 13 rule)
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("countries", selectedCountries.join(","));
    url.searchParams.set("indicators", selectedIndIds.join(","));
    window.history.replaceState({}, "", url.toString());
  }, [selectedCountries, selectedIndIds]);

  const toggleCountry = (code: string) => {
    if (code === "KOR") return; // Keep KOR as anchor
    setSelectedCountries((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 5) return [...prev.slice(1), code];
      return [...prev, code];
    });
  };

  const toggleIndicator = (id: string) => {
    setSelectedIndIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const selectedIndicators = useMemo(() => {
    return selectedIndIds
      .map((id) => indicators.find((i) => i.indicator_id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [selectedIndIds, indicators]);

  const handleCopyShareUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2200);
  };

  // Export 1: CSV Data Download (with UTF-8 BOM, Reference Year & Official Source)
  const handleDownloadCsv = () => {
    const headers = [
      "지표ID",
      "지표명",
      "카테고리",
      "기준연도",
      "단위",
      "공식출처",
      ...selectedCountries.map(
        (c) => `${countries[c]?.country_name_ko || c}(${c})_수치`
      ),
      ...selectedCountries.map(
        (c) => `${countries[c]?.country_name_ko || c}(${c})_순위`
      ),
    ];

    const rows = selectedIndicators.map((ind) => {
      const rkLookup: Record<string, number> = {};
      const list =
        ind.ranking_scope === "OECD" ? ind.rankings.OECD : ind.rankings.WORLD;
      for (const r of list || []) {
        rkLookup[r.country_code] = r.rank;
      }
      const total =
        ind.ranking_scope === "OECD"
          ? ind.korea_summary.oecd_total
          : ind.korea_summary.world_total;

      return [
        ind.indicator_id,
        `"${ind.indicator_name_ko}"`,
        ind.category_ko,
        ind.reference_year,
        `"${ind.unit}"`,
        `"${ind.source} (${ind.wb_code})"`,
        ...selectedCountries.map((c) =>
          ind.latest_values[c] !== undefined ? ind.latest_values[c] : "N/A"
        ),
        ...selectedCountries.map((c) =>
          rkLookup[c] ? `${rkLookup[c]}/${total}` : "N/A"
        ),
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `korea-ranked-custom-compare-${selectedCountries.join("-")}.csv`;
    link.click();
  };

  // Export 2: PNG Image Download (including reference years and sources!)
  const handleDownloadPng = () => {
    const rowHeight = 95;
    const width = 1280;
    const height = Math.max(580, 260 + selectedIndicators.length * rowHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#081225";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#e11d48";
    ctx.fillRect(0, 0, width, 10);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(
      "국뽕의 과학 — KOREA, RANKED. | 나만의 대한민국 맞춤형 국가 비교표",
      50,
      58
    );

    const countryNames = selectedCountries
      .map((c) => `${countries[c]?.country_name_ko || c}`)
      .join(" vs ");
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 36px sans-serif";
    ctx.fillText(countryNames, 50, 110);

    // Table Header
    const colStart = 460;
    const colWidth = Math.floor((width - colStart - 50) / selectedCountries.length);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(40, 140, width - 80, 48);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("지표명 (기준연도 · 공식 출처)", 56, 170);

    selectedCountries.forEach((c, idx) => {
      ctx.fillStyle = c === "KOR" ? "#fb7185" : "#ffffff";
      ctx.fillText(
        `${countries[c]?.country_name_ko || c} (${c})`,
        colStart + idx * colWidth,
        170
      );
    });

    selectedIndicators.forEach((ind, rIdx) => {
      const y = 210 + rIdx * rowHeight;
      ctx.fillStyle = rIdx % 2 === 0 ? "#0f1e36" : "#132644";
      ctx.fillRect(40, y, width - 80, rowHeight - 10);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(ind.indicator_name_ko, 56, y + 34);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 14px sans-serif";
      ctx.fillText(
        `기준: ${ind.reference_year}년 · 출처: ${ind.source} (${ind.wb_code})`,
        56,
        y + 62
      );

      const rkLookup: Record<string, number> = {};
      const list =
        ind.ranking_scope === "OECD" ? ind.rankings.OECD : ind.rankings.WORLD;
      for (const r of list || []) rkLookup[r.country_code] = r.rank;
      const total =
        ind.ranking_scope === "OECD"
          ? ind.korea_summary.oecd_total
          : ind.korea_summary.world_total;

      selectedCountries.forEach((c, cIdx) => {
        const val = ind.latest_values[c];
        const rk = rkLookup[c];
        const x = colStart + cIdx * colWidth;

        ctx.fillStyle = c === "KOR" ? "#fb7185" : "#f8fafc";
        ctx.font = "900 22px sans-serif";
        ctx.fillText(
          val !== undefined
            ? formatValue(val, ind.decimals, ind.unit)
            : "자료 없음",
          x,
          y + 36
        );

        ctx.fillStyle = "#93c5fd";
        ctx.font = "600 14px sans-serif";
        ctx.fillText(
          rk
            ? `${ind.ranking_scope === "OECD" ? "OECD" : "세계"} ${rk}위 / ${total}개국`
            : "-",
          x,
          y + 62
        );
      });
    });

    ctx.fillStyle = "#64748b";
    ctx.font = "500 15px sans-serif";
    ctx.fillText(
      "원칙: 비국가 집계 제외 · 동일 연도 공식 통계 비교 · 표준 경쟁 순위(1224 방식) 적용",
      50,
      height - 25
    );

    const link = document.createElement("a");
    link.download = `korea-ranked-comparison-${selectedCountries.join("-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // Export 3: SVG Vector Export (Section 13 optional/recommended feature)
  const handleDownloadSvg = () => {
    const rowH = 76;
    const w = 1100;
    const h = 190 + selectedIndicators.length * rowH;
    const colStart = 420;
    const colW = Math.floor((w - colStart - 40) / selectedCountries.length);

    let svgRows = "";
    selectedIndicators.forEach((ind, idx) => {
      const y = 130 + idx * rowH;
      const bg = idx % 2 === 0 ? "#0f1e36" : "#152847";
      let cells = "";
      selectedCountries.forEach((c, cIdx) => {
        const val = ind.latest_values[c];
        const x = colStart + cIdx * colW;
        const fill = c === "KOR" ? "#fb7185" : "#ffffff";
        cells += `<text x="${x}" y="${y + 32}" fill="${fill}" font-size="16" font-weight="800" font-family="sans-serif">${
          val !== undefined ? formatValue(val, ind.decimals, ind.unit) : "자료 없음"
        }</text>`;
      });
      svgRows += `
        <rect x="30" y="${y}" width="${w - 60}" height="${rowH - 8}" rx="6" fill="${bg}" />
        <text x="46" y="${y + 28}" fill="#ffffff" font-size="16" font-weight="800" font-family="sans-serif">${ind.indicator_name_ko}</text>
        <text x="46" y="${y + 50}" fill="#94a3b8" font-size="12" font-family="sans-serif">기준: ${ind.reference_year}년 · 출처: ${ind.source}</text>
        ${cells}
      `;
    });

    let headerCells = "";
    selectedCountries.forEach((c, idx) => {
      headerCells += `<text x="${colStart + idx * colW}" y="108" fill="#93c5fd" font-size="15" font-weight="800" font-family="sans-serif">${
        countries[c]?.country_name_ko || c
      } (${c})</text>`;
    });

    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <rect width="${w}" height="${h}" fill="#081225" />
      <text x="30" y="48" fill="#fb7185" font-size="15" font-weight="800" font-family="sans-serif">국뽕의 과학 — KOREA, RANKED. | 맞춤형 비교표 (SVG)</text>
      <text x="30" y="80" fill="#ffffff" font-size="24" font-weight="900" font-family="sans-serif">${selectedCountries
        .map((c) => countries[c]?.country_name_ko || c)
        .join(" vs ")}</text>
      ${headerCells}
      ${svgRows}
    </svg>`;

    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `korea-ranked-comparison-${selectedCountries.join("-")}.svg`;
    link.click();
  };

  // Export 4: Official Source Citation Sheet Download
  const handleDownloadSources = () => {
    const lines = [
      "# 나만의 대한민국 비교표 — 공식 원자료 출처 명세서",
      `- 생성일: ${new Date().toISOString().slice(0, 10)}`,
      `- 비교 국가: ${selectedCountries
        .map((c) => `${countries[c]?.country_name_ko}(${c})`)
        .join(", ")}`,
      "",
      "## 선택 지표별 출처 및 기준 연도",
      ...selectedIndicators.map(
        (ind, i) =>
          `${i + 1}. **${ind.indicator_name_ko}** (${ind.wb_code})\n   - 기준 연도: ${ind.reference_year}년\n   - 단위: ${ind.unit}\n   - 발표 기관: ${ind.source}\n   - 공식 원자료 URL: ${ind.source_url}\n   - 해석 주의점: ${ind.story.limitations}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `korea-ranked-sources.md`;
    link.click();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-main)]">
      <Navbar indicators={indicators} countries={countries} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 flex-1 w-full">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-muted)] hover:text-blue-600 mb-2"
            >
              <ArrowLeft className="w-4 h-4" /> 메인 대시보드로 돌아가기
            </Link>
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400">
              <SlidersHorizontal className="w-4 h-4" />
              <span>CORE FEATURE I · CUSTOM COMPARISON BUILDER</span>
            </div>
            <h1 className="title-section text-[var(--text-main)] mt-1">
              나만의 대한민국 비교표 만들기
            </h1>
            <p className="body-editorial text-[var(--text-muted)] mt-1">
              관심 있는 국가와 지표를 직접 조합하세요. 선택한 구성은 URL 파라미터에 자동 저장되어 링크만 공유해도 동일한 비교 화면이 재현됩니다.
            </p>
          </div>

          {/* Export & Share Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" /> 재현 링크 복사됨!
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-blue-600" /> 현재 비교표 URL 공유
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" /> PNG 이미지 저장
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3.5 py-2 rounded-xl bg-[#0A1428] dark:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" /> CSV 다운로드
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode className="w-4 h-4" /> SVG 내보내기
            </button>
            <button
              type="button"
              onClick={handleDownloadSources}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4" /> 원자료 출처 저장
            </button>
          </div>
        </div>

        {/* Step 1: Select Countries */}
        <div className="p-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] space-y-3">
          <div className="text-xs font-extrabold text-[var(--text-main)]">
            1단계: 비교할 국가 선택 (🇰🇷 한국 고정 + 최대 4개 비교국 선택)
          </div>
          <div className="flex flex-wrap gap-2">
            {COMPARE_CANDIDATE_CODES.map((code) => {
              const cm = countries[code];
              if (!cm) return null;
              const active = selectedCountries.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleCountry(code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    code === "KOR"
                      ? "bg-rose-600 text-white"
                      : active
                      ? "bg-[#0A1428] dark:bg-blue-600 text-white"
                      : "bg-[var(--bg-subtle)] text-[var(--text-body)] hover:border-blue-500 border border-transparent"
                  }`}
                >
                  {cm.flag} {cm.country_name_ko}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Select Indicators */}
        <div className="p-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[var(--text-main)]">
              2단계: 비교할 공식 지표 선택 (현재 {selectedIndIds.length}개 선택됨)
            </span>
            <button
              type="button"
              onClick={() => setSelectedIndIds(DEFAULT_COMPARE_INDICATORS)}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              기본 6대 지표로 초기화
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
            {indicators.map((ind) => {
              const active = selectedIndIds.includes(ind.indicator_id);
              return (
                <button
                  key={ind.indicator_id}
                  type="button"
                  onClick={() => toggleIndicator(ind.indicator_id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white"
                      : "bg-[var(--bg-subtle)] text-[var(--text-body)] hover:opacity-85"
                  }`}
                >
                  [{ind.category_ko}] {ind.indicator_name_ko}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Generated Comparison Cards & Mini Bar Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {selectedIndicators.map((ind) => {
            const rkLookup: Record<string, number> = {};
            const list =
              ind.ranking_scope === "OECD"
                ? ind.rankings.OECD
                : ind.rankings.WORLD;
            for (const r of list || []) rkLookup[r.country_code] = r.rank;
            const total =
              ind.ranking_scope === "OECD"
                ? ind.korea_summary.oecd_total
                : ind.korea_summary.world_total;

            const miniChartData = selectedCountries
              .map((c) => ({
                code: c,
                name: `${countries[c]?.flag || ""} ${
                  countries[c]?.country_name_ko || c
                }`,
                value: ind.latest_values[c] ?? 0,
                hasData: ind.latest_values[c] !== undefined,
                rank: rkLookup[c] ?? null,
              }))
              .filter((d) => d.hasData);

            return (
              <div
                key={ind.indicator_id}
                className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                    <span className="font-extrabold text-blue-600 dark:text-blue-400">
                      {ind.category_ko} · 기준연도: {ind.reference_year}년
                    </span>
                    <span>단위: {ind.unit}</span>
                  </div>
                  <h3 className="text-lg font-black text-[var(--text-main)]">
                    {ind.indicator_name_ko}
                  </h3>
                </div>

                {/* Country Value Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedCountries.map((c) => {
                    const val = ind.latest_values[c];
                    const rk = rkLookup[c];
                    const isKor = c === "KOR";
                    return (
                      <div
                        key={c}
                        className={`p-2.5 rounded-xl border ${
                          isKor
                            ? "border-rose-500/50 bg-rose-50/40 dark:bg-rose-950/20"
                            : "border-[var(--border-line)] bg-[var(--bg-subtle)]/50"
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center gap-1">
                          <span>{countries[c]?.flag}</span>
                          <span className="truncate">
                            {countries[c]?.country_name_ko || c}
                          </span>
                        </div>
                        <div
                          className={`text-base font-black tabular-nums mt-1 ${
                            isKor
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-[var(--text-main)]"
                          }`}
                        >
                          {val !== undefined
                            ? formatValue(val, ind.decimals, ind.unit)
                            : "자료 없음"}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {rk
                            ? `${
                                ind.ranking_scope === "OECD" ? "OECD" : "세계"
                              } ${rk}위 / ${total}개국`
                            : "자료 없음"}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mini Bar Chart */}
                <div className="h-40 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={miniChartData}
                      layout="vertical"
                      margin={{ top: 2, right: 20, left: 10, bottom: 2 }}
                    >
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                        tickFormatter={(v) =>
                          formatCompactNumber(Number(v), ind.decimals)
                        }
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={95}
                        tick={{
                          fontSize: 11,
                          fontWeight: 700,
                          fill: "var(--text-main)",
                        }}
                      />
                      <Tooltip
                        formatter={(val: any) => [
                          formatValue(Number(val), ind.decimals, ind.unit),
                          ind.indicator_name_ko,
                        ]}
                      />
                      <Bar dataKey="value" radius={[0, 5, 5, 0]}>
                        {miniChartData.map((entry) => (
                          <Cell
                            key={entry.code}
                            fill={
                              COUNTRY_BAR_COLORS[entry.code] || "#2563eb"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="pt-2 border-t border-[var(--border-line)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>출처: {ind.source}</span>
                  <a
                    href={ind.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    원자료 <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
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
