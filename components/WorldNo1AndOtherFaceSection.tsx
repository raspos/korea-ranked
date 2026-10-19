"use client";

import React from "react";
import {
  Award,
  AlertTriangle,
  ExternalLink,
  ArrowUpRight,
  ShieldCheck,
  Info,
} from "lucide-react";
import { IndicatorBundle } from "@/lib/types";
import { getWorldTopRecords, getOtherFaceIndicators } from "@/lib/data";
import { formatValue, getDirectionBadge } from "@/lib/format";

interface WorldNo1AndOtherFaceSectionProps {
  onSelectIndicator: (id: string) => void;
}

export default function WorldNo1AndOtherFaceSection({
  onSelectIndicator,
}: WorldNo1AndOtherFaceSectionProps) {
  const topRecords = getWorldTopRecords();
  const otherFaceList = getOtherFaceIndicators();

  const jumpToIndicator = (id: string) => {
    onSelectIndicator(id);
    const el = document.getElementById("section-rankings");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="section-top1" className="py-16 border-b border-[var(--border-line)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
        {/* PART 1: Core Feature D — 세계 1위의 비밀 */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-rose-600 dark:text-rose-400 mb-2">
                <Award className="w-4 h-4" />
                <span>CORE FEATURE D · THE SECRET OF WORLD #1 & GLOBAL TOP RECORDS</span>
              </div>
              <h2 className="title-section text-[var(--text-main)]">
                세계 1위의 비밀 — “대한민국이 세계 정상에 오른 것들”
              </h2>
              <p className="body-editorial text-[var(--text-muted)] mt-2 max-w-3xl">
                국제기구의 공식 자료로 증명할 수 있는 최정상 기록만 모았습니다.{" "}
                <strong>&lsquo;세계 1위&rsquo;와 &lsquo;OECD 1위&rsquo;를 절대 혼동해 부풀리지 않으며</strong>,
                2위 국가와의 격차 및 통계 해석상 주의점을 함께 명시합니다.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {topRecords.map(({ indicator: ind, badgeType, badgeText, runnerUp, scopeNote }) => (
              <div
                key={ind.indicator_id}
                className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col justify-between hover:border-blue-500 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-md ${
                        badgeType === "WORLD_NO1"
                          ? "bg-rose-600 text-white"
                          : badgeType === "OECD_NO1"
                          ? "bg-[#0A1428] dark:bg-blue-600 text-white"
                          : "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                      }`}
                    >
                      {badgeText}
                    </span>
                    <span className="text-xs font-mono font-bold text-[var(--text-muted)]">
                      {ind.reference_year}년 기준
                    </span>
                  </div>

                  <h3 className="text-xl font-black text-[var(--text-main)]">
                    {ind.indicator_name_ko}
                  </h3>

                  <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)]">
                    <div className="text-xs text-[var(--text-muted)]">대한민국 공식 수치</div>
                    <div className="text-3xl font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                      {formatValue(ind.korea_summary.value, ind.decimals, ind.unit)}
                    </div>
                    {runnerUp && (
                      <div className="mt-2 pt-2 border-t border-[var(--border-line)] text-xs font-semibold text-[var(--text-body)]">
                        {runnerUp.flag} {runnerUp.gapText}
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-[var(--text-body)] leading-relaxed">
                    {ind.story.summary}
                  </p>

                  <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60 text-xs text-[var(--text-muted)] space-y-1">
                    <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> 범위 및 해석 주의사항
                    </div>
                    <p>{scopeNote}</p>
                    <p>{ind.story.limitations}</p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[var(--border-line)] flex items-center justify-between text-xs">
                  <a
                    href={ind.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[var(--text-muted)] hover:text-blue-600 inline-flex items-center gap-1"
                  >
                    출처: {ind.source} <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => jumpToIndicator(ind.indicator_id)}
                    className="font-extrabold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    전체 순위표 보기 <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PART 2: Core Feature E — 한국의 또 다른 얼굴 */}
        <div className="space-y-6 pt-8 border-t border-[var(--border-line)]">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-2">
              <AlertTriangle className="w-4 h-4" />
              <span>CORE FEATURE E · THE OTHER FACE OF KOREA</span>
            </div>
            <h2 className="title-section text-[var(--text-main)]">
              한국의 또 다른 얼굴 — 숫자가 비추는 구조적 과제
            </h2>
            <p className="body-editorial text-[var(--text-muted)] mt-2 max-w-3xl">
              높은 순위가 곧 좋은 성과를 뜻하지는 않습니다. 출산율, 자살률, 노인빈곤율, 성별 임금격차, 장시간 노동,
              탄소배출과 재생에너지 비중까지 한국 사회가 직면한 지표를 자극적 과장 없이 객관적 데이터와 맥락으로 살펴봅니다.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {otherFaceList.map((ind) => {
              const dirBadge = getDirectionBadge(ind.direction);
              return (
                <div
                  key={ind.indicator_id}
                  className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        {dirBadge.label}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-muted)]">
                        기준: {ind.reference_year}년 · {ind.source}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
                      <h3 className="text-xl font-black text-[var(--text-main)]">
                        {ind.indicator_name_ko}
                      </h3>
                      <div className="text-right">
                        <span className="text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatValue(ind.korea_summary.value, ind.decimals, ind.unit)}
                        </span>
                        <span className="block text-xs font-extrabold text-[var(--text-muted)]">
                          {ind.ranking_scope === "OECD"
                            ? `OECD ${ind.korea_summary.oecd_rank}위 / ${ind.korea_summary.oecd_total}개국`
                            : `세계 ${ind.korea_summary.world_rank}위 / ${ind.korea_summary.world_total}개국 (OECD ${ind.korea_summary.oecd_rank}위)`}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/70 border border-[var(--border-line)] space-y-1.5 text-sm">
                      <div className="font-bold text-[var(--text-main)]">
                        “{ind.story.headline}”
                      </div>
                      <p className="text-[var(--text-body)] text-xs sm:text-sm leading-relaxed">
                        {ind.story.summary}
                      </p>
                    </div>

                    <div className="text-xs text-[var(--text-muted)] space-y-1 pt-1">
                      <div>
                        <strong className="text-[var(--text-main)]">국제 비교 맥락:</strong>{" "}
                        {ind.story.comparison_note}
                      </div>
                      <div className="flex items-start gap-1 pt-1">
                        <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>통계 해석 주의:</strong> {ind.story.limitations}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[var(--border-line)] flex items-center justify-between text-xs">
                    <span className="font-mono text-[var(--text-muted)]">{ind.wb_code}</span>
                    <button
                      type="button"
                      onClick={() => jumpToIndicator(ind.indicator_id)}
                      className="font-extrabold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      데이터 및 시계열 상세 보기 <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
