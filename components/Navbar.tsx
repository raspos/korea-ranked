"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Search,
  Sun,
  Moon,
  Globe2,
  BarChart3,
  Scale,
  History,
  Award,
  AlertTriangle,
  HelpCircle,
  BookOpen,
  SlidersHorizontal,
  X,
  Menu,
} from "lucide-react";
import { IndicatorBundle, CountryMeta } from "@/lib/types";

interface NavbarProps {
  indicators: IndicatorBundle[];
  countries: Record<string, CountryMeta>;
  onSelectIndicator?: (indicatorId: string) => void;
}

export default function Navbar({
  indicators,
  countries,
  onSelectIndicator,
}: NavbarProps) {
  const { theme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        matchedIndicators: indicators.slice(0, 8),
        matchedCountries: Object.values(countries)
          .filter((c) => ["KOR", "USA", "JPN", "CHN", "DEU", "GBR"].includes(c.country_code))
          .slice(0, 6),
      };
    }
    const matchedIndicators = indicators
      .filter(
        (ind) =>
          ind.indicator_name_ko.toLowerCase().includes(q) ||
          ind.indicator_name_en.toLowerCase().includes(q) ||
          ind.category_ko.toLowerCase().includes(q) ||
          ind.wb_code.toLowerCase().includes(q) ||
          ind.description.toLowerCase().includes(q)
      )
      .slice(0, 10);

    const matchedCountries = Object.values(countries)
      .filter(
        (c) =>
          c.country_name_ko.toLowerCase().includes(q) ||
          c.country_name_en.toLowerCase().includes(q) ||
          c.country_code.toLowerCase().includes(q)
      )
      .slice(0, 8);

    return { matchedIndicators, matchedCountries };
  }, [query, indicators, countries]);

  const handlePickIndicator = (id: string) => {
    setSearchOpen(false);
    setQuery("");
    if (onSelectIndicator) {
      onSelectIndicator(id);
      const el = document.getElementById("section-rankings");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = `/?indicator=${id}#section-rankings`;
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[var(--border-line)] bg-[var(--bg-card)]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-lg bg-[#0A1428] dark:bg-blue-600 flex items-center justify-center text-white font-black text-base tracking-tighter shadow-sm">
                KR
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-black text-lg tracking-tight text-[var(--text-main)]">
                    국뽕의 과학
                  </span>
                  <span className="hidden sm:inline-block text-[11px] font-extrabold tracking-widest px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    KOREA, RANKED.
                  </span>
                </div>
                <span className="text-[11px] text-[var(--text-muted)] hidden md:block leading-none">
                  공식 국제 통계로 본 대한민국의 세계 위치
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-1 text-sm font-bold text-[var(--text-body)]">
            <a
              href="/#section-map"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <Globe2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              세계지도
            </a>
            <a
              href="/#section-rankings"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              세계 순위
            </a>
            <a
              href="/#section-compare"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              국가 비교
            </a>
            <a
              href="/#section-timeline"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <History className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              한국의 50년
            </a>
            <a
              href="/#section-top1"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <Award className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              세계 1위·이면
            </a>
            <a
              href="/#section-quiz"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              국뽕 테스트
            </a>
            <Link
              href="/compare"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5 text-blue-700 dark:text-blue-300"
            >
              <SlidersHorizontal className="w-4 h-4" />
              맞춤 비교표
            </Link>
            <Link
              href="/methodology"
              className="px-3 py-1.5 rounded-md hover:bg-[var(--bg-subtle)] transition flex items-center gap-1.5"
            >
              <BookOpen className="w-4 h-4 text-[var(--text-muted)]" />
              출처·방법론
            </Link>
          </nav>

          {/* Actions: Search, Country Hub, Theme Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-line)] bg-[var(--bg-subtle)] text-sm text-[var(--text-muted)] hover:border-blue-500 transition cursor-pointer"
              aria-label="지표 및 국가 검색"
            >
              <Search className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline font-medium">
                지표·국가 검색 (GDP, 반도체, 출산율...)
              </span>
              <span className="sm:hidden font-medium">검색</span>
            </button>

            <Link
              href="/country/KOR"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border-line)] bg-[var(--bg-card)] text-xs font-bold hover:border-blue-500 transition"
            >
              <span>🇰🇷</span>
              <span>국가 상세</span>
            </Link>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-full border border-[var(--border-line)] bg-[var(--bg-card)] text-[var(--text-main)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
              aria-label="다크모드 전환"
              title="라이트/다크 모드 전환"
            >
              <Sun className="w-4 h-4 hidden dark:block text-amber-400" />
              <Moon className="w-4 h-4 block dark:hidden text-slate-700" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-lg border border-[var(--border-line)] bg-[var(--bg-card)] text-[var(--text-main)]"
              aria-label="메뉴 열기"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-[var(--border-line)] bg-[var(--bg-card)] px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-sm font-bold">
              <a
                href="/#section-map"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <Globe2 className="w-4 h-4 text-blue-600" /> 세계지도 탐색
              </a>
              <a
                href="/#section-rankings"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <BarChart3 className="w-4 h-4 text-blue-600" /> 한국의 세계 순위
              </a>
              <a
                href="/#section-compare"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <Scale className="w-4 h-4 text-blue-600" /> 대한민국 vs 세계
              </a>
              <a
                href="/#section-timeline"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <History className="w-4 h-4 text-blue-600" /> 대한민국의 50년
              </a>
              <a
                href="/#section-top1"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <Award className="w-4 h-4 text-rose-600" /> 세계 1위와 이면
              </a>
              <a
                href="/#section-quiz"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-emerald-600" /> 국뽕 테스트
              </a>
              <Link
                href="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center gap-2"
              >
                <SlidersHorizontal className="w-4 h-4" /> 나만의 비교표
              </Link>
              <Link
                href="/country/KOR"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex items-center gap-2"
              >
                <span>🇰🇷</span> 국가별 상세 페이지
              </Link>
            </div>
            <div className="pt-2 border-t border-[var(--border-line)] flex justify-between items-center text-xs text-[var(--text-muted)]">
              <span>검증된 공식 지표 {indicators.length}개 수록</span>
              <Link
                href="/methodology"
                onClick={() => setMobileMenuOpen(false)}
                className="font-bold text-blue-600 dark:text-blue-400 underline"
              >
                데이터 출처 및 순위 산출 방법론 →
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[var(--border-line)] flex items-center gap-3">
              <Search className="w-5 h-5 text-blue-600 shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="지표명(GDP, 반도체, 출산율, 노동시간, 기대수명, R&D...) 또는 국가명 검색"
                className="w-full bg-transparent text-base font-medium text-[var(--text-main)] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs px-2 py-1 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                >
                  지우기
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 max-h-[70vh] overflow-y-auto space-y-5">
              {/* Quick Keyword Chips */}
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-xs font-bold text-[var(--text-muted)] mr-1">
                  추천 검색어:
                </span>
                {["GDP", "반도체", "출산율", "노동시간", "기대수명", "특허", "로봇", "자살률", "올림픽"].map(
                  (kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => setQuery(kw)}
                      className="text-xs px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] hover:bg-blue-600 hover:text-white transition font-semibold cursor-pointer"
                    >
                      {kw}
                    </button>
                  )
                )}
              </div>

              {/* Matched Indicators */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  공식 비교 지표 ({searchResults.matchedIndicators.length}건)
                </h4>
                {searchResults.matchedIndicators.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)] py-3">
                    일치하는 공식 수집 지표가 없습니다. (검증되지 않은 가상 지표는 표시하지 않습니다.)
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-line)] border border-[var(--border-line)] rounded-xl overflow-hidden">
                    {searchResults.matchedIndicators.map((ind) => (
                      <button
                        key={ind.indicator_id}
                        type="button"
                        onClick={() => handlePickIndicator(ind.indicator_id)}
                        className="w-full text-left p-3 hover:bg-[var(--bg-subtle)] transition flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                              {ind.category_ko}
                            </span>
                            <span className="font-bold text-sm text-[var(--text-main)]">
                              {ind.indicator_name_ko}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            출처: {ind.source} · 기준연도: {ind.reference_year}년
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-block text-sm font-black text-rose-600 dark:text-rose-400">
                            {ind.ranking_scope === "OECD"
                              ? `OECD ${ind.korea_summary.oecd_rank}위`
                              : `세계 ${ind.korea_summary.world_rank}위`}
                          </span>
                          <span className="block text-[11px] text-[var(--text-muted)]">
                            /{" "}
                            {ind.ranking_scope === "OECD"
                              ? `${ind.korea_summary.oecd_total}개국`
                              : `${ind.korea_summary.world_total}개국`}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Matched Countries */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  국가별 상세 데이터 프로필 ({searchResults.matchedCountries.length}개국)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {searchResults.matchedCountries.map((c) => (
                    <Link
                      key={c.country_code}
                      href={`/country/${c.country_code}`}
                      onClick={() => setSearchOpen(false)}
                      className="p-2.5 rounded-xl border border-[var(--border-line)] hover:border-blue-500 bg-[var(--bg-subtle)]/50 flex items-center gap-2 transition"
                    >
                      <span className="text-xl">{c.flag}</span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate text-[var(--text-main)]">
                          {c.country_name_ko}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] font-mono">
                          {c.country_code} {c.oecd_member ? "· OECD" : ""}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
