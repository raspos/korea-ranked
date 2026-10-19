"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Globe2,
  ExternalLink,
  Info,
  SlidersHorizontal,
  ArrowDown,
  ShieldCheck,
} from "lucide-react";
import { db } from "@/lib/data";
import { formatValue, getDirectionBadge } from "@/lib/format";
import Navbar from "./Navbar";
import WorldChoroplethMap from "./WorldChoroplethMap";
import GlobalRankingSection from "./GlobalRankingSection";
import CountryComparisonSection from "./CountryComparisonSection";
import FiftyYearTimelineSection from "./FiftyYearTimelineSection";
import WorldNo1AndOtherFaceSection from "./WorldNo1AndOtherFaceSection";
import GukppongQuizSection from "./GukppongQuizSection";
import Footer from "./Footer";

const HERO_QUESTION_CARDS = [
  {
    id: "gdp_nominal",
    question: "“대한민국의 경제 규모는?”",
    tag: "01. 경제 규모 (명목 GDP)",
  },
  {
    id: "gdp_per_capita",
    question: "“한국의 1인당 소득은?”",
    tag: "01. 1인당 명목 GDP",
  },
  {
    id: "high_tech_exports",
    question: "“한국의 반도체 경쟁력은?”",
    tag: "02. 반도체·첨단기술 수출액",
  },
  {
    id: "fertility_rate",
    question: "“한국의 출산율은?”",
    tag: "04. 합계출산율",
  },
  {
    id: "working_hours_oecd",
    question: "“한국인의 노동시간은?”",
    tag: "06. 연간 노동시간 (OECD)",
  },
  {
    id: "trademark_applications",
    question: "“한국의 문화적 영향력은?”",
    tag: "09. 상표·콘텐츠 IP 출원",
  },
];

export default function HomeDashboardClient() {
  const indicators = db.indicators;
  const categories = db.categories;
  const countries = db.countries;
  const quizzes = db.quizzes;

  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string>("gdp_nominal");
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>("KOR");

  // Support URL query parameter ?indicator=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const indParam = params.get("indicator");
    if (indParam && indicators.some((i) => i.indicator_id === indParam)) {
      setSelectedIndicatorId(indParam);
    }
  }, [indicators]);

  const activeIndicator = useMemo(() => {
    return (
      indicators.find((i) => i.indicator_id === selectedIndicatorId) || indicators[0]
    );
  }, [indicators, selectedIndicatorId]);

  const dirBadge = getDirectionBadge(activeIndicator.direction);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-main)]">
      <Navbar
        indicators={indicators}
        countries={countries}
        onSelectIndicator={(id) => setSelectedIndicatorId(id)}
      />

      {/* SECTION 3: First Screen Hero & Interactive World Map Explorer */}
      <section
        id="section-map"
        className="pt-8 pb-14 border-b border-[var(--border-line)] bg-gradient-to-b from-[var(--bg-subtle)]/70 to-[var(--bg-page)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          {/* Editorial Masthead */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-line)] pb-3">
              <div className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase text-rose-600 dark:text-rose-400">
                <span>국뽕의 과학 · KOREA, RANKED.</span>
                <span>|</span>
                <span>INTERACTIVE DATA JOURNALISM</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  World Bank · OECD · UN · WHO · WIPO · IOC 공식 데이터 {indicators.length}개 지표 검증 완료
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-2">
              <div className="lg:col-span-8 space-y-3">
                <h1 className="title-hero text-[var(--text-main)]">
                  대한민국은 <span className="text-rose-600 dark:text-rose-400">세계 몇 등</span>?
                </h1>
                <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)] leading-snug">
                  “우리가 생각하는 대한민국과 숫자가 보여주는 대한민국은 얼마나 다를까?”
                </p>
                <p className="body-editorial text-[var(--text-muted)] max-w-3xl">
                  경제부터 반도체, K팝·문화 IP, 출산율, 노동시간까지. 세계의 모든 공식 순위 속에서 대한민국을 찾아봅니다.
                  아래 질문을 클릭하면 세계지도와 공식 순위가 즉시 변경됩니다.
                </p>
              </div>

              {/* Quick Action Links */}
              <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2">
                <a
                  href="#section-quiz"
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition"
                >
                  국뽕 테스트 바로 시작 <ArrowDown className="w-3.5 h-3.5" />
                </a>
                <Link
                  href="/compare"
                  className="px-4 py-2.5 rounded-xl bg-[#0A1428] dark:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> 나만의 비교표 만들기
                </Link>
              </div>
            </div>
          </div>

          {/* 6 Signature Question Cards (Section 3 Requirement) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {HERO_QUESTION_CARDS.map((card) => {
              const ind = indicators.find((i) => i.indicator_id === card.id);
              if (!ind) return null;
              const isSelected = ind.indicator_id === activeIndicator.indicator_id;
              const isOecdScope = ind.ranking_scope === "OECD";
              const rankNum = isOecdScope
                ? ind.korea_summary.oecd_rank
                : ind.korea_summary.world_rank;
              const totalNum = isOecdScope
                ? ind.korea_summary.oecd_total
                : ind.korea_summary.world_total;

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedIndicatorId(card.id)}
                  className={`p-4 rounded-2xl text-left border transition flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? "bg-[#0A1428] dark:bg-blue-600 text-white border-transparent shadow-lg ring-2 ring-rose-500"
                      : "bg-[var(--bg-card)] border-[var(--border-line)] hover:border-blue-500 shadow-2xs"
                  }`}
                >
                  <div>
                    <span
                      className={`text-[11px] font-bold block mb-1 ${
                        isSelected ? "text-rose-300" : "text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {card.tag}
                    </span>
                    <div className="font-extrabold text-sm leading-snug">
                      {card.question}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-current/10">
                    <div
                      className={`text-xl font-black tabular-nums ${
                        isSelected ? "text-rose-400" : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {isOecdScope ? `OECD ${rankNum}위` : `세계 ${rankNum}위`}{" "}
                      <span
                        className={`text-xs font-semibold ${
                          isSelected ? "text-slate-300" : "text-[var(--text-muted)]"
                        }`}
                      >
                        / {totalNum}개국
                      </span>
                    </div>
                    <div
                      className={`text-xs font-bold mt-0.5 tabular-nums ${
                        isSelected ? "text-white" : "text-[var(--text-body)]"
                      }`}
                    >
                      {formatValue(ind.korea_summary.value, ind.decimals, ind.unit)} (
                      {ind.reference_year}년)
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mandatory Active Indicator Banner (Section 3 Required Fields) */}
          <div className="p-5 sm:p-6 rounded-2xl border-2 border-[#0A1428] dark:border-blue-500/60 bg-[var(--bg-card)] shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-rose-600 text-white text-xs font-extrabold">
                    대한민국 현재 선택 지표
                  </span>
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    기준: {activeIndicator.reference_year}년 · 출처: {activeIndicator.source}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-[var(--text-main)]">
                  {activeIndicator.indicator_name_ko}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  {activeIndicator.description}
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-wrap items-baseline gap-6 border-y lg:border-y-0 lg:border-x border-[var(--border-line)] py-3 lg:py-0 lg:px-6">
                <div>
                  <span className="text-xs font-bold text-[var(--text-muted)] block">
                    {activeIndicator.ranking_scope === "OECD"
                      ? "대한민국 OECD 순위"
                      : "대한민국 세계 순위"}
                  </span>
                  <span className="stat-giant text-rose-600 dark:text-rose-400">
                    {activeIndicator.ranking_scope === "OECD"
                      ? `${activeIndicator.korea_summary.oecd_rank}위`
                      : `${activeIndicator.korea_summary.world_rank}위`}
                  </span>
                  <span className="text-sm font-extrabold text-[var(--text-muted)] ml-1.5">
                    / 비교 가능{" "}
                    {activeIndicator.ranking_scope === "OECD"
                      ? activeIndicator.korea_summary.oecd_total
                      : activeIndicator.korea_summary.world_total}
                    개국
                  </span>
                </div>

                <div>
                  <span className="text-xs font-bold text-[var(--text-muted)] block">
                    한국의 공식 수치 ({activeIndicator.reference_year}년)
                  </span>
                  <span className="text-2xl sm:text-3xl font-black tabular-nums text-[var(--text-main)]">
                    {formatValue(
                      activeIndicator.korea_summary.value,
                      activeIndicator.decimals,
                      activeIndicator.unit
                    )}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-muted)]">방향성 기준:</span>
                  <span className="font-extrabold text-[var(--text-main)]">{dirBadge.label}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-body)] flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{activeIndicator.story.limitations}</span>
                </div>
                <div className="flex justify-end">
                  <a
                    href={activeIndicator.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-extrabold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    공식 원자료 링크 ({activeIndicator.wb_code}){" "}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Core Feature G + Section 3 Interactive World Choropleth Map */}
          <WorldChoroplethMap
            indicator={activeIndicator}
            countries={countries}
            selectedCountryCode={selectedCountryCode}
            onSelectCountry={(code) => setSelectedCountryCode(code)}
          />
        </div>
      </section>

      {/* CORE FEATURE A: Global Ranking Table, Group Switcher & 6-Part Story */}
      <GlobalRankingSection
        indicators={indicators}
        categories={categories}
        countries={countries}
        selectedIndicator={activeIndicator}
        onSelectIndicator={(id) => setSelectedIndicatorId(id)}
        selectedCountryCode={selectedCountryCode}
        onSelectCountry={(code) => setSelectedCountryCode(code)}
      />

      {/* CORE FEATURE B: Korea vs World Comparison, Radar Chart & Bubble Chart */}
      <CountryComparisonSection indicators={indicators} countries={countries} />

      {/* CORE FEATURE C: 50 Years of Korea Interactive Timeline */}
      <FiftyYearTimelineSection indicators={indicators} countries={countries} />

      {/* CORE FEATURE D & E: World #1 Records & The Other Face of Korea */}
      <WorldNo1AndOtherFaceSection
        onSelectIndicator={(id) => setSelectedIndicatorId(id)}
      />

      {/* CORE FEATURE F: Gukppong Data Quiz */}
      <GukppongQuizSection
        quizzes={quizzes}
        onSelectIndicator={(id) => setSelectedIndicatorId(id)}
      />

      <Footer
        totalIndicators={db.metadata.total_indicators}
        totalCountries={db.metadata.total_countries}
        generatedAt={db.metadata.generated_at}
      />
    </div>
  );
}
