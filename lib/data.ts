import rawDb from "@/data/korea-ranked-db.json";
import { KoreaRankedDatabase, IndicatorBundle, CountryMeta } from "./types";

export const db = rawDb as unknown as KoreaRankedDatabase;

export function getAllIndicators(): IndicatorBundle[] {
  return db.indicators;
}

export function getIndicatorById(id: string): IndicatorBundle | undefined {
  return db.indicators.find((item) => item.indicator_id === id);
}

export function getCountryByCode(code: string): CountryMeta | undefined {
  return db.countries[code.toUpperCase()];
}

export function getHeroQuestions() {
  const pick = (id: string, question: string, tag: string) => {
    const ind = getIndicatorById(id);
    return { id, question, tag, indicator: ind };
  };
  return [
    pick("gdp_nominal", "대한민국의 경제 규모는?", "경제 규모"),
    pick("gdp_per_capita_ppp", "한국의 1인당 실질 구매력 소득은?", "1인당 소득"),
    pick("high_tech_exports", "한국의 반도체·첨단기술 수출 경쟁력은?", "반도체·첨단산업"),
    pick("fertility_rate", "한국의 합계출산율은?", "인구·출산율"),
    pick("working_hours_oecd", "한국인의 연간 노동시간은?", "노동시간"),
    pick("trademark_applications", "한국의 브랜드·문화 IP 창출 규모는?", "문화·IP"),
  ].filter((q) => Boolean(q.indicator));
}

export const COMPARE_CANDIDATE_CODES = [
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
  "ITA",
  "ESP",
  "ISR",
  "NOR",
  "MEX",
  "BRA",
];

export function getCompareCandidateCountries(): CountryMeta[] {
  return COMPARE_CANDIDATE_CODES.map((c) => db.countries[c]).filter(Boolean);
}

/**
 * 핵심 기능 D — 세계 1위의 비밀 (공식 자료에서 세계 1위 또는 OECD 1위·세계 최정상권으로 확인된 항목)
 * 원칙: '세계 1위'와 'OECD 1위'를 엄격히 구분하여 반환
 */
export function getWorldTopRecords() {
  const records: Array<{
    indicator: IndicatorBundle;
    badgeType: "WORLD_NO1" | "OECD_NO1" | "WORLD_TOP3";
    badgeText: string;
    runnerUp: { name_ko: string; flag: string; value: number; gapText: string } | null;
    scopeNote: string;
  }> = [];

  for (const ind of db.indicators) {
    // 긍정/성과 지향 또는 인프라 지표 중에서 선별 (노인빈곤율·자살률·성별임금격차는 기능 E에서 다룸)
    if (ind.direction === "desc_caution") continue;

    const wRank = ind.korea_summary.world_rank;
    const oRank = ind.korea_summary.oecd_rank;
    const wList = ind.rankings.WORLD || [];
    const oList = ind.rankings.OECD || [];

    if (wRank === 1 && ind.ranking_scope === "WORLD") {
      const second = wList.find((r) => r.country_code !== "KOR");
      const secMeta = second ? db.countries[second.country_code] : undefined;
      const diff = second ? +(ind.korea_summary.value - second.value).toFixed(ind.decimals) : 0;
      records.push({
        indicator: ind,
        badgeType: "WORLD_NO1",
        badgeText: `세계 1위 / 비교 가능 ${ind.korea_summary.world_total}개국`,
        runnerUp: second
          ? {
              name_ko: secMeta?.country_name_ko || second.country_code,
              flag: secMeta?.flag || "🌐",
              value: second.value,
              gapText: `세계 2위(${secMeta?.country_name_ko || second.country_code}) 대비 +${diff.toLocaleString("ko-KR")} ${ind.unit}`,
            }
          : null,
        scopeNote: `${ind.reference_year}년 ${ind.source} 공식 집계 기준 세계 1위`,
      });
    } else if (oRank === 1) {
      const second = oList.find((r) => r.country_code !== "KOR");
      const secMeta = second ? db.countries[second.country_code] : undefined;
      const diff = second ? +(ind.korea_summary.value - second.value).toFixed(ind.decimals) : 0;
      records.push({
        indicator: ind,
        badgeType: "OECD_NO1",
        badgeText: `OECD 1위 (${ind.korea_summary.oecd_total}개국) · 세계 ${wRank}위 (${ind.korea_summary.world_total}개국)`,
        runnerUp: second
          ? {
              name_ko: secMeta?.country_name_ko || second.country_code,
              flag: secMeta?.flag || "🌐",
              value: second.value,
              gapText: `OECD 2위(${secMeta?.country_name_ko || second.country_code}) 대비 +${diff.toLocaleString("ko-KR")} ${ind.unit}`,
            }
          : null,
        scopeNote: `주의: 전 세계 기준은 ${wRank}위(${ind.korea_summary.world_total}개국)이며, OECD 회원국(${ind.korea_summary.oecd_total}개국) 내 1위입니다.`,
      });
    } else if (wRank <= 4 && ind.ranking_scope === "WORLD") {
      const top1 = ind.top1;
      const diff = top1 ? +(top1.value - ind.korea_summary.value).toFixed(ind.decimals) : 0;
      records.push({
        indicator: ind,
        badgeType: "WORLD_TOP3",
        badgeText: `세계 ${wRank}위 / ${ind.korea_summary.world_total}개국 (OECD ${oRank}위)`,
        runnerUp: top1
          ? {
              name_ko: top1.country_name_ko,
              flag: top1.flag,
              value: top1.value,
              gapText: `세계 1위(${top1.country_name_ko})와의 격차 ${diff.toLocaleString("ko-KR")} ${ind.unit}`,
            }
          : null,
        scopeNote: `${ind.reference_year}년 ${ind.source} 공식 집계 최상위권`,
      });
    }
  }

  return records;
}

/**
 * 핵심 기능 E — 한국의 또 다른 얼굴 (수치가 높거나 낮아 구조적 과제를 드러내는 지표)
 */
export function getOtherFaceIndicators(): IndicatorBundle[] {
  const targetIds = [
    "fertility_rate",
    "suicide_mortality_rate",
    "elderly_poverty_oecd",
    "gender_wage_gap_oecd",
    "working_hours_oecd",
    "co2_per_capita",
    "renewable_energy_pct",
    "aging_65_pct",
  ];
  return targetIds
    .map((id) => getIndicatorById(id))
    .filter((item): item is IndicatorBundle => Boolean(item));
}
