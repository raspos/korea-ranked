"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  ShieldCheck,
  ExternalLink,
  ArrowLeft,
  RefreshCw,
  Database,
  CheckCircle2,
  Search,
} from "lucide-react";
import { db } from "@/lib/data";
import { formatValue, getDirectionBadge, getDataNatureBadge } from "@/lib/format";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function MethodologyPage() {
  const indicators = db.indicators;
  const countries = db.countries;
  const [filterText, setFilterText] = useState("");

  const filteredList = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return indicators;
    return indicators.filter(
      (i) =>
        i.indicator_name_ko.toLowerCase().includes(q) ||
        i.wb_code.toLowerCase().includes(q) ||
        i.source.toLowerCase().includes(q) ||
        i.category_ko.toLowerCase().includes(q)
    );
  }, [indicators, filterText]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-main)]">
      <Navbar indicators={indicators} countries={countries} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12 flex-1 w-full">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-muted)] hover:text-blue-600 mb-3"
          >
            <ArrowLeft className="w-4 h-4" /> 메인 대시보드로 돌아가기
          </Link>
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            <BookOpen className="w-4 h-4" />
            <span>METHODOLOGY & OFFICIAL DATA SOURCES</span>
          </div>
          <h1 className="title-section text-[var(--text-main)] mt-1">
            데이터 출처·순위 계산 원칙 및 자동 갱신 아키텍처
          </h1>
          <p className="body-editorial text-[var(--text-muted)] mt-2 max-w-3xl">
            「국뽕의 과학 — 대한민국은 세계 몇 등? (KOREA, RANKED.)」는 검증되지 않은 인터넷 풍문이나 임의 합성 점수를 배제하고,
            국제기구의 공식 원자료와 투명한 통계 산출 규칙만을 사용합니다.
          </p>
        </div>

        {/* 6 Core Principles Grid (Section 16) */}
        <div className="space-y-4">
          <h2 className="text-2xl font-black text-[var(--text-main)] flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            <span>6대 순위 계산 및 통계 비교 원칙</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: "원칙 1. 동일 연도끼리만 비교한다",
                desc: "2025년 한국의 수치와 2023년 타국의 수치를 섞어 순위를 만들지 않습니다. 한국과 주요 비교국의 관측값이 확보된 동일 기준 연도만 모수로 삼습니다.",
              },
              {
                title: "원칙 2. 전체 국가와 집단별 국가를 구분한다",
                desc: "World Bank API의 지역 합계·소득 그룹 합계(Aggregates)를 100% 제거하고, 세계 순위(218개 개별 국가/경제권)와 OECD 순위(38개 회원국)를 명확히 분리합니다.",
              },
              {
                title: "원칙 3. 데이터가 없으면 순위를 만들지 않는다",
                desc: "결측치를 임의 보간하거나 추정치로 채우지 않고 '자료 없음'으로 표시합니다. 시계열 차트에서도 관측된 연도만 연결합니다.",
              },
              {
                title: "원칙 4. 표준 경쟁 순위(1224 방식) 동률 처리",
                desc: "동일 수치 국가는 공동순위를 부여하고 다음 순위는 동률 수만큼 건너뛰는 Standard Competition Ranking 방식을 기본 적용합니다.",
              },
              {
                title: "원칙 5. 순위의 높고 낮음과 가치를 구분한다",
                desc: "출산율, 자살률, 노인빈곤율, 노동시간, 탄소배출량 등은 수치 크기순 정렬과 사회적 가치 판단을 분리하여 방향성 주의 배지를 표시합니다.",
              },
              {
                title: "원칙 6. 임의의 국가 종합순위를 만들지 않는다",
                desc: "성격이 다른 지표를 임의 가중 평균해 '대한민국 종합 국력 순위'를 만들지 않습니다. UNDP 인간개발지수(HDI) 등 공식 기구 지수만 별도 수록합니다.",
              },
            ].map((p) => (
              <div
                key={p.title}
                className="p-5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] space-y-2"
              >
                <div className="font-black text-base text-[var(--text-main)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{p.title}</span>
                </div>
                <p className="text-sm text-[var(--text-body)] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 21 & 22: Data Nature Classification & Update Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] space-y-3">
            <h3 className="text-lg font-black flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              <span>통계 데이터 성격 구분 (Section 22)</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-body)]">
              <li>
                • <strong>국제기구 공식 발표 통계 (`official_statistic`):</strong> OECD(노동시간·노인빈곤율·성별임금격차·PISA), IFR(산업용 로봇 밀도), WIPO(상표권), IOC(파리올림픽 메달) 등 기관이 직접 발표한 비교 통계
              </li>
              <li>
                • <strong>국제기구 공식 종합지수 (`official_index`):</strong> UNDP 인간개발지수(HDI) 등 국제기구가 표준 산식으로 발표한 공식 지수
              </li>
              <li>
                • <strong>공식 원자료 기반 표준 순위 (`computed_from_official`):</strong> World Bank WDI API v2 원자료를 수집하여 비국가 집계를 제외하고 동일 연도 경쟁 순위(1224)로 정규화한 순위
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] space-y-3">
            <h3 className="text-lg font-black flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-emerald-600" />
              <span>데이터 수집·캐싱 및 자동 업데이트 파이프라인 (Section 21)</span>
            </h3>
            <p className="text-sm text-[var(--text-body)] leading-relaxed">
              <code>scripts/fetch-data.py</code> 파이프라인은 World Bank Indicators REST API v2를 호출하여{" "}
              <code>data/raw_cache/</code>에 원자료를 보존하고, 국가 코드 정규화 → 단위 통일 → 결측치 검증 → 집단별 순위 재계산 과정을 거쳐{" "}
              <code>public/data/korea-ranked-db.json</code>을 생성합니다. 외부 API 장애 발생 시에도 검증된 로컬 스냅샷으로 사이트가 100% 정상 작동합니다.
            </p>
            <div className="text-xs font-mono p-3 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              갱신 명령어: npm run fetch-data (또는 python scripts/fetch-data.py)
            </div>
          </div>
        </div>

        {/* Full Master Table of 53 Official Indicators */}
        <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-5 border-b border-[var(--border-line)] bg-[var(--bg-subtle)]/50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[var(--text-main)]">
                수록 지표 전체 명세 및 원자료 링크 ({filteredList.length} / {indicators.length}개)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                모든 지표의 공식 코드, 기준 연도, 비교 대상 국가 수, 한국의 수치 및 원문 링크를 투명하게 공개합니다.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border-line)] bg-[var(--bg-card)]">
              <Search className="w-4 h-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="지표명, 코드, 출처 검색..."
                className="text-xs bg-transparent outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border-line)] bg-[var(--bg-subtle)] text-xs font-extrabold text-[var(--text-muted)]">
                  <th className="py-3 px-4">카테고리 · 지표명</th>
                  <th className="py-3 px-4">공식 코드 / 출처</th>
                  <th className="py-3 px-4">데이터 성격 · 방향성</th>
                  <th className="py-3 px-4 text-right">기준연도 (기간)</th>
                  <th className="py-3 px-4 text-right">대한민국 수치</th>
                  <th className="py-3 px-4 text-right">세계 / OECD 순위</th>
                  <th className="py-3 px-4 text-right">원자료</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-line)]">
                {filteredList.map((ind) => {
                  const dir = getDirectionBadge(ind.direction);
                  const nat = getDataNatureBadge(ind.data_nature);
                  return (
                    <tr key={ind.indicator_id} className="hover:bg-[var(--bg-subtle)]/40">
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block">
                          {ind.category_ko}
                        </span>
                        <Link
                          href={`/?indicator=${ind.indicator_id}#section-rankings`}
                          className="font-bold text-[var(--text-main)] hover:underline"
                        >
                          {ind.indicator_name_ko}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <code className="font-mono font-bold text-[var(--text-main)] block">
                          {ind.wb_code}
                        </code>
                        <span className="text-[var(--text-muted)]">{ind.source}</span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-bold text-[var(--text-body)]">{nat.label}</div>
                        <div className="text-[var(--text-muted)]">{dir.label}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs">
                        <div className="font-bold text-[var(--text-main)]">
                          {ind.reference_year}년
                        </div>
                        <div className="text-[var(--text-muted)]">
                          ({ind.first_available_year}~{ind.last_available_year})
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-black tabular-nums text-rose-600 dark:text-rose-400">
                        {formatValue(ind.korea_summary.value, ind.decimals, ind.unit)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-xs">
                        <div className="font-bold text-[var(--text-main)]">
                          세계 {ind.korea_summary.world_rank}위 / {ind.korea_summary.world_total}개국
                        </div>
                        {ind.korea_summary.oecd_rank && (
                          <div className="text-[var(--text-muted)]">
                            OECD {ind.korea_summary.oecd_rank}위 / {ind.korea_summary.oecd_total}개국
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-xs">
                        <a
                          href={ind.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                        >
                          링크 <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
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
