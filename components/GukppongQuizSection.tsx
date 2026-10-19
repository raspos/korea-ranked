"use client";

import React, { useState, useMemo } from "react";
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  Download,
  RotateCcw,
  ArrowRight,
  ArrowUpRight,
  Info,
  Sparkles,
} from "lucide-react";
import { QuizQuestion } from "@/lib/types";

interface GukppongQuizSectionProps {
  quizzes: QuizQuestion[];
  onSelectIndicator: (id: string) => void;
}

type QuizMode =
  | "QUICK_5"
  | "BASIC_10"
  | "EXPERT_20"
  | "ECONOMY"
  | "SCIENCE_TECH"
  | "SOCIETY_CULTURE";

const QUIZ_MODES: Array<{ id: QuizMode; label: string; desc: string }> = [
  { id: "QUICK_5", label: "5문제 퀵 테스트", desc: "핵심 통계 5문항으로 빠르게 점검" },
  { id: "BASIC_10", label: "10문제 기본 테스트", desc: "경제·기술·인구·삶의 질 균형 10문항" },
  { id: "EXPERT_20", label: "20문제 전문가 테스트", desc: "심층 지표까지 총망라한 20문항" },
  { id: "ECONOMY", label: "경제 전문 퀴즈", desc: "GDP·무역·외환보유액·성장률 집중" },
  { id: "SCIENCE_TECH", label: "산업·기술 전문 퀴즈", desc: "반도체·R&D·특허·로봇·에너지 집중" },
  { id: "SOCIETY_CULTURE", label: "인구·사회·문화 퀴즈", desc: "출산율·기대수명·노동·올림픽·한류 집중" },
];

export default function GukppongQuizSection({
  quizzes,
  onSelectIndicator,
}: GukppongQuizSectionProps) {
  const [mode, setMode] = useState<QuizMode>("QUICK_5");
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState<boolean>(false);

  const activeQuestions = useMemo(() => {
    switch (mode) {
      case "QUICK_5":
        return quizzes.slice(0, 5);
      case "BASIC_10":
        return quizzes.slice(0, 10);
      case "EXPERT_20":
        return quizzes.slice(0, Math.min(20, quizzes.length));
      case "ECONOMY":
        return quizzes.filter((q) => q.category === "economy");
      case "SCIENCE_TECH":
        return quizzes.filter((q) => q.category === "science_tech");
      case "SOCIETY_CULTURE":
        return quizzes.filter((q) =>
          ["demographics", "quality_of_life", "culture"].includes(q.category)
        );
      default:
        return quizzes.slice(0, 5);
    }
  }, [quizzes, mode]);

  const handleChangeMode = (newMode: QuizMode) => {
    setMode(newMode);
    setCurrentIdx(0);
    setAnswers({});
    setFinished(false);
  };

  const currentQ = activeQuestions[currentIdx];
  const selectedOpt = answers[currentIdx];
  const isAnswered = selectedOpt !== undefined;

  const handleSelectOption = (optIdx: number) => {
    if (isAnswered) return;
    setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
  };

  const handleNext = () => {
    if (currentIdx + 1 < activeQuestions.length) {
      setCurrentIdx(currentIdx + 1);
    } else {
      setFinished(true);
    }
  };

  const scoreSummary = useMemo(() => {
    const total = activeQuestions.length;
    let correct = 0;
    activeQuestions.forEach((q, idx) => {
      if (answers[idx] === q.answer_index) correct += 1;
    });
    const score100 = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { total, correct, score100 };
  }, [activeQuestions, answers]);

  const handleDownloadResultImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, "#061022");
    grad.addColorStop(1, "#122a4e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = "#10b981";
    ctx.fillRect(0, 0, 1200, 12);

    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("국뽕의 과학 — KOREA, RANKED. | 공식 통계 기반 국뽕 테스트 결과", 70, 85);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 52px sans-serif";
    ctx.fillText("“당신은 대한민국을 얼마나 알고 있습니까?”", 70, 165);

    const modeInfo = QUIZ_MODES.find((m) => m.id === mode);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(`선택 모드: ${modeInfo?.label || ""}`, 70, 230);

    ctx.fillStyle = "#fb7185";
    ctx.font = "900 92px sans-serif";
    ctx.fillText(
      `${scoreSummary.total}문제 중 ${scoreSummary.correct}문제 정답 · ${scoreSummary.score100}점`,
      70,
      365
    );

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 26px sans-serif";
    ctx.fillText(
      "우리가 생각하는 대한민국과 공식 통계가 보여주는 대한민국을 직접 비교해 보세요.",
      70,
      455
    );

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 20px sans-serif";
    ctx.fillText(
      "* 이 점수는 퀴즈 문항 정답률이며 국가나 국민에 대한 평가 점수가 아닙니다. (출처: World Bank, OECD, UN, WIPO, IOC)",
      70,
      565
    );

    const link = document.createElement("a");
    link.download = `korea-ranked-quiz-${mode.toLowerCase()}-${scoreSummary.score100}pts.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <section id="section-quiz" className="py-16 border-b border-[var(--border-line)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            <HelpCircle className="w-4 h-4" />
            <span>CORE FEATURE F · DATA REALITY QUIZ</span>
          </div>
          <h2 className="title-section text-[var(--text-main)]">
            국뽕 테스트 — “당신은 대한민국을 얼마나 알고 있습니까?”
          </h2>
          <p className="body-editorial text-[var(--text-muted)] max-w-2xl mx-auto">
            막연한 통념 대신 World Bank·OECD·WIPO·IOC의 실제 검증된 수치로만 출제된 데이터 퀴즈입니다.
            모든 문항에는 기준 연도와 비교 집단이 명시됩니다.
          </p>
        </div>

        {/* Mode Selector Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {QUIZ_MODES.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleChangeMode(m.id)}
                className={`p-3.5 rounded-xl text-left border transition cursor-pointer ${
                  active
                    ? "bg-[#0A1428] dark:bg-blue-600 text-white border-transparent shadow-sm"
                    : "bg-[var(--bg-card)] border-[var(--border-line)] hover:border-blue-500"
                }`}
              >
                <div className="font-black text-sm">{m.label}</div>
                <div
                  className={`text-xs mt-0.5 ${
                    active ? "text-slate-300" : "text-[var(--text-muted)]"
                  }`}
                >
                  {m.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Quiz Box or Result Box */}
        {!finished && currentQ ? (
          <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-sm space-y-6">
            {/* Progress & Meta */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-line)] pb-4">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-extrabold">
                  문항 {currentIdx + 1} / {activeQuestions.length}
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[var(--bg-subtle)] text-[var(--text-body)]">
                  기준연도: {currentQ.reference_year}년 · 비교집단: {currentQ.comparison_group}
                </span>
              </div>
              <span className="text-xs text-[var(--text-muted)]">출처: {currentQ.source}</span>
            </div>

            {/* Question Text */}
            <h3 className="text-xl sm:text-2xl font-black text-[var(--text-main)] leading-snug">
              Q{currentIdx + 1}. {currentQ.question}
            </h3>

            {/* Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options.map((opt, idx) => {
                const isPicked = selectedOpt === idx;
                const isCorrect = idx === currentQ.answer_index;

                let btnStyle =
                  "border-[var(--border-line)] bg-[var(--bg-subtle)]/50 hover:border-blue-500 text-[var(--text-main)]";
                if (isAnswered) {
                  if (isCorrect) {
                    btnStyle =
                      "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/40";
                  } else if (isPicked) {
                    btnStyle =
                      "border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200";
                  } else {
                    btnStyle = "border-[var(--border-line)] opacity-55";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(idx)}
                    className={`p-4 rounded-xl border-2 text-left font-bold text-base transition flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                  >
                    <span>
                      {idx + 1}. {opt}
                    </span>
                    {isAnswered && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                    {isAnswered && isPicked && !isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation Box after answering */}
            {isAnswered && (
              <div className="p-5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-sm font-black ${
                      selectedOpt === currentQ.answer_index
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {selectedOpt === currentQ.answer_index
                      ? "정답입니다! 실제 공식 통계와 일치합니다."
                      : `아쉽습니다! 정답은 ${currentQ.answer_index + 1}번입니다.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectIndicator(currentQ.indicator_id);
                      const el = document.getElementById("section-rankings");
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="text-xs font-extrabold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    이 지표 전체 순위표로 이동 <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm text-[var(--text-body)] leading-relaxed">
                  {currentQ.explanation}
                </p>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 rounded-xl bg-[#0A1428] dark:bg-blue-600 text-white font-extrabold text-sm inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer"
                  >
                    <span>
                      {currentIdx + 1 < activeQuestions.length
                        ? "다음 문제로"
                        : "최종 결과 및 해설 보기"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Final Score & Review Screen */
          <div className="rounded-2xl border border-[var(--border-line)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="text-center p-6 rounded-2xl bg-[#0A1428] text-white space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-400 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" /> 퀴즈 완료 · 공식 데이터 정밀도 리포트
              </span>
              <div className="stat-giant text-rose-400">
                {scoreSummary.total}문제 중 {scoreSummary.correct}문제 정답 · {scoreSummary.score100}점
              </div>
              <p className="text-xs text-slate-300 max-w-xl mx-auto flex items-center justify-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>
                  안내: 위 점수는 선택하신 퀴즈 문항의 정답률이며, 국가나 국민에 대한 평가 점수가 아닙니다. (근거 없는 상위 백분위 추정은 표시하지 않습니다.)
                </span>
              </p>

              <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadResultImage}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" /> 결과 공유 이미지(PNG) 저장
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeMode(mode)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> 다시 풀기
                </button>
              </div>
            </div>

            {/* Review of Correct / Incorrect Questions */}
            <div className="space-y-3">
              <h3 className="text-lg font-black text-[var(--text-main)]">
                문항별 오답 노트 및 관련 지표 다시 보기
              </h3>
              <div className="divide-y divide-[var(--border-line)] border border-[var(--border-line)] rounded-xl overflow-hidden">
                {activeQuestions.map((q, idx) => {
                  const userAns = answers[idx];
                  const correct = userAns === q.answer_index;
                  return (
                    <div key={q.id} className="p-4 bg-[var(--bg-card)] space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                              correct
                                ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                                : "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300"
                            }`}
                          >
                            {correct ? "정답" : "오답"}
                          </span>
                          <span className="font-bold text-sm text-[var(--text-main)]">
                            Q{idx + 1}. {q.question}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectIndicator(q.indicator_id);
                            const el = document.getElementById("section-rankings");
                            if (el) el.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="text-xs font-extrabold text-blue-600 dark:text-blue-400 hover:underline shrink-0 inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          지표 탐색 <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        선택한 답: <strong>{q.options[userAns] || "-"}</strong> · 실제 정답:{" "}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          {q.options[q.answer_index]}
                        </strong>
                      </div>
                      <p className="text-xs text-[var(--text-body)] bg-[var(--bg-subtle)] p-2.5 rounded-lg">
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
