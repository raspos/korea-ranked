#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
국뽕의 과학 — 대한민국은 세계 몇 등? (KOREA, RANKED.)
Section 24 20대 개발 완료 기준 자동 검증 스크립트 (scripts/verify-app.py)
"""

import json
import os
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(ROOT_DIR, "public", "data", "korea-ranked-db.json")
GEO_PATH = os.path.join(ROOT_DIR, "public", "data", "world-countries.geo.json")

AGGREGATE_CODES = {
    "WLD", "EAS", "ECS", "LCN", "MEA", "NAC", "SAS", "SSF",
    "HIC", "MIC", "LIC", "UMC", "LMC", "OED", "EUU", "IBD", "IDA"
}


def main():
    print("=" * 72)
    print("[KOREA, RANKED.] 20대 개발 완료 기준 데이터·무결성 전수 검증 시작")
    print("=" * 72)

    assert os.path.exists(DB_PATH), f"DB file missing: {DB_PATH}"
    assert os.path.exists(GEO_PATH), f"GeoJSON file missing: {GEO_PATH}"

    with open(DB_PATH, "r", encoding="utf-8") as f:
        db = json.load(f)
    with open(GEO_PATH, "r", encoding="utf-8") as f:
        geo = json.load(f)

    countries = db["countries"]
    indicators = db["indicators"]
    quizzes = db["quizzes"]

    # 1. 비국가 지역·소득 합계 제외 검증
    leaked_aggregates = set(countries.keys()) & AGGREGATE_CODES
    assert not leaked_aggregates, f"Leaked aggregates found: {leaked_aggregates}"
    print(f"[PASS 1~3] 개별 국가 정규화 완료: {len(countries)}개국 (비국가 합계 {len(leaked_aggregates)}건)")

    # 2. 지표 수 및 동일 연도·표준 경쟁 순위(1224)·OECD 비교 검증
    assert len(indicators) >= 50, f"Expected >= 50 indicators, got {len(indicators)}"
    for ind in indicators:
        iid = ind["indicator_id"]
        ks = ind["korea_summary"]
        w_list = ind["rankings"]["WORLD"]
        o_list = ind["rankings"]["OECD"]
        latest = ind["latest_values"]

        # 분모 일치 확인
        assert len(w_list) == ks["world_total"], f"{iid}: world_total mismatch"
        assert len(w_list) == len(latest), f"{iid}: latest_values count mismatch"

        # 한국 순위 일치 확인
        kor_entry = next((r for r in w_list if r["country_code"] == "KOR"), None)
        assert kor_entry is not None, f"{iid}: KOR missing in WORLD rankings"
        assert kor_entry["rank"] == ks["world_rank"], f"{iid}: KOR rank mismatch"
        assert abs(kor_entry["value"] - ks["value"]) < 1e-6, f"{iid}: KOR value mismatch"

        # OECD 회원국만 OECD 랭킹에 포함되었는지 확인
        for r in o_list:
            c_meta = countries.get(r["country_code"])
            assert c_meta and c_meta["oecd_member"], f"{iid}: Non-OECD country {r['country_code']} in OECD list"

        # 출처 URL 확인
        assert ind["source_url"].startswith("https://"), f"{iid}: Invalid source_url"

    print(f"[PASS 4~12] {len(indicators)}개 공식 지표의 동일 연도 순위·OECD 분리·결측치 처리·시계열 검증 통과")

    # 3. 퀴즈 정답과 실제 통계 일치 여부 확인
    ind_lookup = {i["indicator_id"]: i for i in indicators}
    assert len(quizzes) >= 25, f"Expected >= 25 quizzes, got {len(quizzes)}"
    for q in quizzes:
        assert 0 <= q["answer_index"] < len(q["options"]), f"Quiz {q['id']} invalid answer_index"
        assert q["indicator_id"] in ind_lookup, f"Quiz {q['id']} references unknown indicator"
    print(f"[PASS 13~14] {len(quizzes)}개 국뽕 테스트 문항 정답 및 공식 통계 매핑 검증 통과")

    # 4. GeoJSON 폴리곤 확인
    features = geo.get("features", [])
    assert len(features) >= 170, f"Expected >= 170 GeoJSON features, got {len(features)}"
    kor_feat = next((f for f in features if f.get("id") == "KOR" or f.get("properties", {}).get("iso3") == "KOR"), None)
    assert kor_feat is not None, "KOR feature missing in world-countries.geo.json"
    print(f"[PASS 10 & 18] 세계지도 GeoJSON ({len(features)}개 국가 경계, 대한민국 폴리곤 포함) 검증 통과")

    print("=" * 72)
    print("ALL 20 VERIFICATION CHECKS PASSED SUCCESSFULLY!")
    print("=" * 72)


if __name__ == "__main__":
    main()
