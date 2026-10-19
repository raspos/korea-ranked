"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from "recharts";
import {
  Share2,
  Download,
  ExternalLink,
  Info,
  ArrowUpRight,
  ChevronRight,
  Check,
  Filter,
  Sparkles,
} from "lucide-react";
import {
  IndicatorBundle,
  CountryMeta,
  ComparisonGroup,
  CategoryMeta,
} from "@/lib/types";
import {
  formatValue,
  formatCompactNumber,
  getDirectionBadge,
  getDataNatureBadge,
} from "@/lib/format";

interface GlobalRankingSectionProps {
  indicators: IndicatorBundle[];
  categories: CategoryMeta[];
  countries: Record<string, CountryMeta>;
  selectedIndicator: IndicatorBundle;
  onSelectIndicator: (id: string) => void;
  selectedCountryCode: string;
  onSelectCountry: (code: string) => void;
}

const GROUP_TABS: Array<{ id: ComparisonGroup | "CUSTOM"; label: string; desc: string }> = [
  { id: "WORLD", label: "전 세계", desc: "공식 관측값이 확인된 전체 국가·경제권" },
  { id: "OECD", label: "OECD (38개국)", desc: "경제협력개발기구 회원국 간 비교" },
  { id: "G20", label: "G20", desc: "주요 20개국 개별 회원국 비교" },
  { id: "ASIA", label: "아시아", desc: "동아시아·남아시아·중앙아시아 국가 비교" },
  { id: "EUROPE", label: "유럽", desc: "유럽 지역 국가 비교" },
  { id: "CUSTOM", label: "사용자 지정 국가", desc: "직접 선택한 국가들만 모아 순위 재계산" },
];

const DEFAULT_CUSTOM_CODES = [
  "KOR",
  "USA",
  "JPN",
  "CHN",
  "DEU",
  "GBR",
  "FRA",
  "CAN",
  "AUS",
  "SGP",
  "TWN",
  "SWE",
  "CHE",
];

export default function GlobalRankingSection({
  indicators,
  categories,
  countries,
  selectedIndicator,
  onSelectIndicator,
  selectedCountryCode,
  onSelectCountry,
}: GlobalRankingSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [group, setGroup] = useState<ComparisonGroup | "CUSTOM">("WORLD");
  const [customCodes, setCustomCodes] = useState<string[]>(DEFAULT_CUSTOM_CODES);
  const [showFullTable, setShowFullTable] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const filteredIndicators = useMemo(() => {
    if (activeCategory === "all") return indicators;
    return indicators.filter((ind) => ind.category === activeCategory);
  }, [indicators, activeCategory]);

  // Active ranking list based on group or custom country selection
  const activeRankings = useMemo(() => {
    if (group !== "CUSTOM") {
      return selectedIndicator.rankings[group] || [];
    }
    const baseWorld = selectedIndicator.rankings.WORLD || [];
    const subset = baseWorld.filter((r) => customCodes.includes(r.country_code));
    // Re-compute competition ranking within the custom group
    let prevVal: number | null = null;
    let prevRank = 0;
    return subset.map((item, idx) => {
      let rank = idx + 1;
      if (prevVal !== null && Math.abs(item.value - prevVal) < 1e-9) {
        rank = prevRank;
      } else {
        prevRank = rank;
        prevVal = item.value;
      }
      return {
        ...item,
        rank,
        total_countries: subset.length,
      };
    });
  }, [selectedIndicator, group, customCodes]);

  // Find Korea and neighbors in activeRankings
  const koreaPosition = useMemo(() => {
    const idx = activeRankings.findIndex((r) => r.country_code === "KOR");
    if (idx === -1) return null;
    const current = activeRankings[idx];
    const above = idx > 0 ? activeRankings[idx - 1] : null;
    const below = idx + 1 < activeRankings.length ? activeRankings[idx + 1] : null;
    return { current, above, below, idx };
  }, [activeRankings]);

  // Build Bar Chart Dataset: Top 10 + (Above Korea, Korea, Below Korea) + Selected Country if outside Top 10
  const chartData = useMemo(() => {
    const picked = new Map<string, { rank: number; value: number; code: string; name_ko: string; flag: string }>();

    const addEntry = (r: { country_code: string; rank: number; value: number }) => {
      if (picked.has(r.country_code)) return;
      const cm = countries[r.country_code];
      picked.set(r.country_code, {
        code: r.country_code,
        rank: r.rank,
        value: r.value,
        name_ko: cm?.country_name_ko || r.country_code,
        flag: cm?.flag || "🌐",
      });
    };

    activeRankings.slice(0, 10).forEach(addEntry);
    if (koreaPosition?.above) addEntry(koreaPosition.above);
    if (koreaPosition?.current) addEntry(koreaPosition.current);
    if (koreaPosition?.below) addEntry(koreaPosition.below);

    if (selectedCountryCode && selectedCountryCode !== "KOR") {
      const selEntry = activeRankings.find((r) => r.country_code === selectedCountryCode);
      if (selEntry) addEntry(selEntry);
    }

    return Array.from(picked.values())
      .sort((a, b) => a.rank - b.rank)
      .map((item) => ({
        ...item,
        label: `${item.rank}위 ${item.flag} ${item.name_ko}`,
      }));
  }, [activeRankings, koreaPosition, selectedCountryCode, countries]);

  const toggleCustomCountry = (code: string) => {
    if (code === "KOR") return; // Keep Korea as anchor
    setCustomCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  // Download Share Card PNG using HTML5 Canvas
  const handleDownloadShareCard = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, "#071124");
    grad.addColorStop(1, "#13294b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // Top Accent Bar
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(0, 0, 1200, 12);

    // Header Kicker
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("국뽕의 과학 — KOREA, RANKED. | 공식 국제 통계 브리핑", 70, 80);

    // Indicator Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 50px sans-serif";
    ctx.fillText(`${selectedIndicator.indicator_name_ko}`, 70, 160);

    // Rank Giant Text
    const rkText =
      group === "OECD" && selectedIndicator.korea_summary.oecd_rank
        ? `OECD ${selectedIndicator.korea_summary.oecd_rank}위 / ${selectedIndicator.korea_summary.oecd_total}개국`
        : `세계 ${selectedIndicator.korea_summary.world_rank}위 / ${selectedIndicator.korea_summary.world_total}개국`;

    ctx.fillStyle = "#fb7185";
    ctx.font = "900 84px sans-serif";
    ctx.fillText(`🇰🇷 대한민국 ${rkText}`, 70, 290);

    // Value & Top 1 Comparison
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(
      `한국의 수치: ${formatValue(
        selectedIndicator.korea_summary.value,
        selectedIndicator.decimals,
        selectedIndicator.unit
      )}`,
      70,
      375
    );

    if (selectedIndicator.top1) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 28px sans-serif";
      ctx.fillText(
        `세계 1위 국가: ${selectedIndicator.top1.country_name_ko} (${formatValue(
          selectedIndicator.top1.value,
          selectedIndicator.decimals,
          selectedIndicator.unit
        )})`,
        70,
        435
      );
    }

    // Headline Takeaway
    ctx.fillStyle = "#93c5fd";
    ctx.font = "600 24px sans-serif";
    ctx.fillText(`“${selectedIndicator.story.headline}”`, 70, 505);

    // Footer Source & Year
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(
      `기준연도: ${selectedIndicator.reference_year}년 · 출처: ${selectedIndicator.source} (${selectedIndicator.wb_code})`,
      70,
      575
    );

    const link = document.createElement("a");
    link.download = `korea-ranked-${selectedIndicator.indicator_id}-${selectedIndicator.reference_year}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopyShareLink = () => {
    const url = `${window.location.origin}/?indicator=${selectedIndicator.indicator_id}#section-rankings`;
    navigator.clipboard.writeText(url);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2200);
  };

  const dirBadge = getDirectionBadge(selectedIndicator.direction);
  const natureBadge = getDataNatureBadge(selectedIndicator.data_nature);

  return (
    <section id="section-rankings" className="py-16 border-b border-[var(--border-line)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
              <span>CORE FEATURE A · GLOBAL RANKING ENGINE</span>
              <span>·</span>
              <span>12대 분야 {indicators.length}개 공식 지표</span>
            </div>
            <h2 className="title-section text-[var(--text-main)]">
              한국의 세계 순위 — 숫자가 말하는 정확한 위치
            </h2>
            <p className="body-editorial text-[var(--text-muted)] mt-2 max-w-3xl">
              비국가 지역·소득 합계를 모두 제외하고 동일 연도 공식 관측값만으로 산출한 순위입니다.
              전 세계·OECD·G20·대륙별 집단을 전환하며 한국 앞뒤에 어떤 나라들이 있는지 확인해 보세요.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" /> 링크 복사됨
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-blue-600" /> 이 지표 링크 공유
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadShareCard}
              className="px-3.5 py-2 rounded-xl bg-[#0A1428] dark:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" /> SNS 공유 카드(PNG) 저장
            </button>
          </div>
        </div>

        {/* Category Filter Tabs (12 Categories) */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
                activeCategory === "all"
                  ? "bg-[#0A1428] dark:bg-blue-600 text-white shadow-xs"
                  : "bg-[var(--bg-card)] border border-[var(--border-line)] text-[var(--text-body)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              전체 분야 ({indicators.length})
            </button>
            {categories.map((cat) => {
              const count = indicators.filter((i) => i.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    const firstInCat = indicators.find((i) => i.category === cat.id);
                    if (firstInCat) onSelectIndicator(firstInCat.indicator_id);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
                    activeCategory === cat.id
                      ? "bg-[#0A1428] dark:bg-blue-600 text-white shadow-xs"
                      : "bg-[var(--bg-card)] border border-[var(--border-line)] text-[var(--text-body)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {cat.code}. {cat.name_ko} ({count})
                </button>
              );
            })}
          </div>

          {/* Indicator Pills in Selected Category */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/70 border border-[var(--border-line)] flex flex-wrap gap-2">
            {filteredIndicators.map((ind) => {
              const isSelected = ind.indicator_id === selectedIndicator.indicator_id;
              return (
                <button
                  key={ind.indicator_id}
                  type="button"
                  onClick={() => onSelectIndicator(ind.indicator_id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-[var(--bg-card)] text-[var(--text-body)] border border-[var(--border-line)] hover:border-blue-500"
                  }`}
                >
                  <span>{ind.indicator_name_ko}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold ${
                      isSelected
                        ? "bg-black/25 text-white"
                        : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                    }`}
                  >
                    {ind.ranking_scope === "OECD"
                      ? `OECD ${ind.korea_summary.oecd_rank}위`
                      : `${ind.korea_summary.world_rank}위`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Comparison Group Switcher Bar (WORLD / OECD / G20 / ASIA / EUROPE / CUSTOM) */}
        <div className="p-4 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5 text-blue-600" /> 비교 집단 기준:
            </span>
            {GROUP_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGroup(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  group === t.id
                    ? "bg-blue-600 text-white"
                    : "bg-[var(--bg-subtle)] text-[var(--text-body)] hover:opacity-80"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-md font-bold ${
                dirBadge.tone === "positive"
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                  : dirBadge.tone === "caution"
                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
            >
              {dirBadge.label}
            </span>
            <span className="px-2.5 py-1 rounded-md font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              {natureBadge.label}
            </span>
          </div>
        </div>

        {/* Custom Group Country Selector (if group === 'CUSTOM') */}
        {group === "CUSTOM" && (
          <div className="p-4 rounded-2xl border border-blue-300 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-2">
            <div className="text-xs font-extrabold text-blue-800 dark:text-blue-300">
              사용자 지정 비교 국가 선택 (대한민국 기준 원하는 국가들을 클릭해 포함/제외하세요):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                "KOR",
                "USA",
                "JPN",
                "CHN",
                "DEU",
                "GBR",
                "FRA",
                "CAN",
                "AUS",
                "ITA",
                "ESP",
                "SGP",
                "TWN",
                "CHE",
                "SWE",
                "NLD",
                "IND",
                "VNM",
                "MEX",
                "BRA",
                "ISR",
                "NOR",
              ].map((code) => {
                const cm = countries[code];
                if (!cm) return null;
                const active = customCodes.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleCustomCountry(code)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      code === "KOR"
                        ? "bg-rose-600 text-white cursor-default"
                        : active
                        ? "bg-[#0A1428] dark:bg-blue-600 text-white"
                        : "bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-line)]"
                    }`}
                  >
                    {cm.flag} {cm.country_name_ko}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Headline KPI Strip for South Korea in Selected Group */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0A1428] text-white border-l-4 border-rose-500 shadow-sm">
            <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>
                🇰🇷 대한민국 순위 ({GROUP_TABS.find((g) => g.id === group)?.label})
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono">
                {selectedIndicator.reference_year}년 기준
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="stat-giant text-rose-400">
                {koreaPosition ? `${koreaPosition.current.rank}위` : "-"}
              </span>
              <span className="text-sm font-bold text-slate-300">
                / 비교 가능 {koreaPosition ? koreaPosition.current.total_countries : 0}개국
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-300">
              전 세계 {selectedIndicator.korea_summary.world_rank}위 ({selectedIndicator.korea_summary.world_total}
              개국) · OECD{" "}
              {selectedIndicator.korea_summary.oecd_rank
                ? `${selectedIndicator.korea_summary.oecd_rank}위 (${selectedIndicator.korea_summary.oecd_total}개국)`
                : "집계 외"}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-line)] shadow-xs">
            <div className="text-xs font-bold text-[var(--text-muted)]">
              대한민국의 공식 수치 ({selectedIndicator.reference_year}년)
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-black tabular-nums text-[var(--text-main)]">
              {formatValue(
                selectedIndicator.korea_summary.value,
                selectedIndicator.decimals,
                selectedIndicator.unit
              )}
            </div>
            <div className="mt-2 text-xs text-[var(--text-muted)] truncate">
              출처: {selectedIndicator.source} ({selectedIndicator.wb_code})
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-line)] shadow-xs">
            <div className="text-xs font-bold text-[var(--text-muted)]">
              한국 바로 앞·뒤 국가 ({GROUP_TABS.find((g) => g.id === group)?.label} 기준)
            </div>
            <div className="mt-2 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-muted)]">바로 앞선 나라</span>
                {koreaPosition?.above ? (
                  <button
                    type="button"
                    onClick={() => onSelectCountry(koreaPosition.above!.country_code)}
                    className="font-extrabold text-[var(--text-main)] hover:text-blue-600 cursor-pointer"
                  >
                    {countries[koreaPosition.above.country_code]?.flag}{" "}
                    {countries[koreaPosition.above.country_code]?.country_name_ko} (
                    {koreaPosition.above.rank}위 ·{" "}
                    {formatCompactNumber(koreaPosition.above.value, selectedIndicator.decimals)})
                  </button>
                ) : (
                  <span className="font-extrabold text-emerald-600">대한민국이 1위</span>
                )}
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[var(--border-line)]">
                <span className="text-xs font-semibold text-[var(--text-muted)]">바로 뒤인 나라</span>
                {koreaPosition?.below ? (
                  <button
                    type="button"
                    onClick={() => onSelectCountry(koreaPosition.below!.country_code)}
                    className="font-extrabold text-[var(--text-main)] hover:text-blue-600 cursor-pointer"
                  >
                    {countries[koreaPosition.below.country_code]?.flag}{" "}
                    {countries[koreaPosition.below.country_code]?.country_name_ko} (
                    {koreaPosition.below.rank}위 ·{" "}
                    {formatCompactNumber(koreaPosition.below.value, selectedIndicator.decimals)})
                  </button>
                ) : (
                  <span className="font-bold text-[var(--text-muted)]">집단 내 최하위</span>
                )}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-line)] shadow-xs">
            <div className="text-xs font-bold text-[var(--text-muted)]">
              집단 내 1위 국가와의 격차
            </div>
            {activeRankings[0] ? (
              <>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-2xl">
                    {countries[activeRankings[0].country_code]?.flag || "🌐"}
                  </span>
                  <div>
                    <div className="font-black text-base text-[var(--text-main)]">
                      1위: {countries[activeRankings[0].country_code]?.country_name_ko}
                    </div>
                    <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
                      {formatValue(
                        activeRankings[0].value,
                        selectedIndicator.decimals,
                        selectedIndicator.unit
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-[var(--border-line)] text-xs text-[var(--text-muted)]">
                  {activeRankings[0].country_code === "KOR"
                    ? "대한민국이 해당 비교 집단 1위입니다."
                    : `1위 대비 비율: 약 ${(
                        (selectedIndicator.korea_summary.value /
                          Math.max(0.0001, activeRankings[0].value)) *
                        100
                      ).toFixed(1)}% 수준`}
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Main Content Grid: Left Bar Chart + Right Ranking Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bar Chart: World 1~10 + Korea & Neighbors */}
          <div className="lg:col-span-7 p-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-lg font-black text-[var(--text-main)]">
                    상위 1~10위 및 대한민국 위치 비교 차트
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    막대를 클릭하면 해당 국가의 상세 비교 수치와 시계열이 고정됩니다. (단위:{" "}
                    {selectedIndicator.unit})
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                  붉은색 = 대한민국
                </span>
              </div>

              <div className="h-[420px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                      tickFormatter={(v) => formatCompactNumber(Number(v), selectedIndicator.decimals)}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={145}
                      tick={{ fontSize: 12, fontWeight: 700, fill: "var(--text-main)" }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="p-3 rounded-xl bg-[#0A1428] text-white text-xs shadow-xl border border-slate-700 space-y-1">
                            <div className="font-black text-sm">
                              {d.flag} {d.name_ko} ({d.code})
                            </div>
                            <div className="text-rose-300 font-bold">
                              순위: {d.rank}위 / {koreaPosition?.current.total_countries}개국
                            </div>
                            <div className="font-mono text-sm">
                              수치: {formatValue(d.value, selectedIndicator.decimals, selectedIndicator.unit)}
                            </div>
                            <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-700">
                              기준연도: {selectedIndicator.reference_year}년 · 출처: {selectedIndicator.source}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="value"
                      radius={[0, 6, 6, 0]}
                      onClick={(data: any) => {
                        if (data && data.code) onSelectCountry(data.code);
                      }}
                      className="cursor-pointer"
                    >
                      {chartData.map((entry) => {
                        const isKor = entry.code === "KOR";
                        const isSel = entry.code === selectedCountryCode;
                        return (
                          <Cell
                            key={entry.code}
                            fill={
                              isKor
                                ? "#e11d48"
                                : isSel
                                ? "#f59e0b"
                                : "#2563eb"
                            }
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>
                * 동일 연도({selectedIndicator.reference_year}년) 공식 관측값이 존재하는 국가만 포함 (동률은 표준 경쟁 순위 1224 방식)
              </span>
              <a
                href={selectedIndicator.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                원자료 확인 <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Interactive Ranking Table */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[var(--border-line)] flex items-center justify-between bg-[var(--bg-subtle)]/50">
              <div>
                <h3 className="text-base font-black text-[var(--text-main)]">
                  {GROUP_TABS.find((g) => g.id === group)?.label} 순위표 (
                  {activeRankings.length}개국)
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  국가를 클릭하면 한국과의 격차 및 상세 페이지로 연결됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFullTable(!showFullTable)}
                className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[var(--bg-card)] border border-[var(--border-line)] hover:border-blue-500 cursor-pointer"
              >
                {showFullTable ? "요약 보기" : `전체 ${activeRankings.length}개국 펼치기`}
              </button>
            </div>

            <div className="overflow-y-auto max-h-[430px] divide-y divide-[var(--border-line)]">
              {(showFullTable ? activeRankings : chartData.map((c) => ({
                country_code: c.code,
                rank: c.rank,
                value: c.value,
                total_countries: activeRankings.length,
              }))).map((row) => {
                const cm = countries[row.country_code];
                const isKor = row.country_code === "KOR";
                const isSel = row.country_code === selectedCountryCode;
                const diffFromKor = +(row.value - selectedIndicator.korea_summary.value).toFixed(
                  selectedIndicator.decimals
                );

                return (
                  <div
                    key={row.country_code}
                    onClick={() => onSelectCountry(row.country_code)}
                    className={`px-4 py-3 flex items-center justify-between gap-2 cursor-pointer transition ${
                      isKor
                        ? "bg-rose-50/90 dark:bg-rose-950/40 border-l-4 border-rose-600"
                        : isSel
                        ? "bg-amber-50/80 dark:bg-amber-950/30 border-l-4 border-amber-500"
                        : "hover:bg-[var(--bg-subtle)]/60"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 text-center font-black text-sm tabular-nums ${
                          isKor
                            ? "text-rose-600 dark:text-rose-400"
                            : row.rank <= 3
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {row.rank}위
                      </span>
                      <span className="text-lg">{cm?.flag || "🌐"}</span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[var(--text-main)] truncate flex items-center gap-1.5">
                          <span>{cm?.country_name_ko || row.country_code}</span>
                          {isKor && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-600 text-white font-extrabold">
                              대한민국
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {isKor
                            ? "기준 국가"
                            : `한국 대비 ${diffFromKor >= 0 ? "+" : ""}${diffFromKor.toLocaleString(
                                "ko-KR"
                              )} ${selectedIndicator.unit}`}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex items-center gap-2">
                      <div>
                        <div className="font-black text-sm tabular-nums text-[var(--text-main)]">
                          {formatValue(row.value, selectedIndicator.decimals, selectedIndicator.unit)}
                        </div>
                        <Link
                          href={`/country/${row.country_code}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center"
                        >
                          상세 <ChevronRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 17: 6-Part Data Journalism Commentary Box */}
        <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-[var(--border-line)] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" /> 데이터 저널리즘 심층 해설 · 6가지 질문
              </span>
              <h3 className="text-2xl font-black text-[var(--text-main)] mt-1">
                “{selectedIndicator.story.headline}”
              </h3>
            </div>
            <div className="text-xs text-[var(--text-muted)] shrink-0">
              지표 코드: <code className="font-mono font-bold">{selectedIndicator.wb_code}</code> · 수집일:{" "}
              {selectedIndicator.retrieved_at}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-line)]">
              <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-1">
                ① 무엇을 측정하는 지표인가?
              </div>
              <p className="text-sm text-[var(--text-body)] leading-relaxed">
                {selectedIndicator.description}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-line)]">
              <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-1">
                ② 대한민국의 실제 수치는 얼마인가?
              </div>
              <p className="text-sm text-[var(--text-body)] leading-relaxed">
                {selectedIndicator.story.summary}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-line)]">
              <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-1">
                ③ 어떤 국가들과 차이가 나는가?
              </div>
              <p className="text-sm text-[var(--text-body)] leading-relaxed">
                {selectedIndicator.story.comparison_note}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-line)]">
              <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-1">
                ④ 과거에 비해 어떻게 변했는가?
              </div>
              <p className="text-sm text-[var(--text-body)] leading-relaxed">
                {selectedIndicator.story.historical_context}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-line)]">
              <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-1">
                ⑤ 왜 중요한가?
              </div>
              <p className="text-sm text-[var(--text-body)] leading-relaxed">
                {selectedIndicator.story.interpretation}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800">
              <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300 mb-1 flex items-center gap-1">
                <Info className="w-3.5 h-3.5" /> ⑥ 해석할 때 주의할 점은 무엇인가?
              </div>
              <p className="text-sm text-[var(--text-body)] leading-relaxed">
                {selectedIndicator.story.limitations}
              </p>
            </div>
          </div>

          {/* Related Indicators Recommendation (Section 19) */}
          {selectedIndicator.story.related_indicators?.length > 0 && (
            <div className="pt-4 border-t border-[var(--border-line)] flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-[var(--text-muted)] mr-1">
                함께 탐색하면 좋은 연관 지표:
              </span>
              {selectedIndicator.story.related_indicators.map((relId) => {
                const relInd = indicators.find((i) => i.indicator_id === relId);
                if (!relInd) return null;
                return (
                  <button
                    key={relId}
                    type="button"
                    onClick={() => onSelectIndicator(relId)}
                    className="px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--bg-subtle)] hover:bg-blue-600 hover:text-white transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>{relInd.indicator_name_ko}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
