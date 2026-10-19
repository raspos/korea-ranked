import { IndicatorDirection } from "./types";

export function formatValue(val: number | null | undefined, decimals: number = 1, unit: string = ""): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return "자료 없음";
  }
  const formatted = val.toLocaleString("ko-KR", {
    minimumFractionDigits: decimals === 0 ? 0 : Math.min(decimals, 1),
    maximumFractionDigits: decimals,
  });
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatCompactNumber(val: number | null | undefined, decimals: number = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return "-";
  }
  return val.toLocaleString("ko-KR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function getDirectionBadge(direction: IndicatorDirection): {
  label: string;
  tone: "positive" | "caution" | "neutral";
  shortNote: string;
} {
  switch (direction) {
    case "desc_positive":
      return {
        label: "값이 클수록 높은 순위",
        tone: "positive",
        shortNote: "수치가 클수록 1위에 가까움 (성과 지표)",
      };
    case "asc_positive":
      return {
        label: "값이 작을수록 높은 순위",
        tone: "positive",
        shortNote: "수치가 낮을수록 우수하며 1위에 가까움",
      };
    case "desc_caution":
      return {
        label: "주의: 높은 순위 ≠ 긍정적 성과",
        tone: "caution",
        shortNote: "크기순 정렬이나 수치가 높거나 낮음의 사회적 맥락 주의 필요",
      };
    case "desc_neutral":
    default:
      return {
        label: "방향만으로 우열 평가 불가",
        tone: "neutral",
        shortNote: "국가 규모·구조적 특성을 보여주는 중립 지표",
      };
  }
}

export function getDataNatureBadge(nature: string): {
  label: string;
  desc: string;
} {
  switch (nature) {
    case "official_statistic":
      return {
        label: "국제기구 공식 발표 통계",
        desc: "OECD·IFR·IOC 등 국제기구가 직접 비교·집계하여 발표한 공식 통계",
      };
    case "official_index":
      return {
        label: "국제기구 공식 종합지수",
        desc: "공식 기관이 산출·발표한 표준 지수",
      };
    case "computed_from_official":
    default:
      return {
        label: "공식 원자료 기반 표준 순위",
        desc: "World Bank WDI 등 공식 원자료를 바탕으로 비국가 집계를 제외하고 동일 연도 경쟁 순위(1224)로 산출",
      };
  }
}
