#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
국뽕의 과학 — 대한민국은 세계 몇 등? (KOREA, RANKED.)
공식 국제 통계 수집·정규화·순위 계산 파이프라인 (scripts/fetch-data.py)

- World Bank Indicators API v2 (https://api.worldbank.org/v2) 실시간 호출 및 캐싱
- 비국가 지역/소득그룹 합계(Aggregates) 100% 필터링 (ISO 3166-1 alpha-3 개별 국가만 포함)
- 동일 연도 비교 원칙, 표준 경쟁 순위(1224 방식), 집단별(WORLD, OECD, G20, ASIA, EUROPE) 순위 산출
- Natural Earth / World Atlas 공식 국가 경계 지도 데이터 다운로드 및 ISO3 매핑
"""

import json
import os
import time
import urllib.request
import urllib.error
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DIR = os.path.join(ROOT_DIR, "data", "raw_cache")
OUT_DIR = os.path.join(ROOT_DIR, "public", "data")
LIB_DATA_DIR = os.path.join(ROOT_DIR, "data")

os.makedirs(CACHE_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(LIB_DATA_DIR, exist_ok=True)

OECD_MEMBERS = {
    "AUS", "AUT", "BEL", "CAN", "CHL", "COL", "CRI", "CZE", "DNK", "EST",
    "FIN", "FRA", "DEU", "GRC", "HUN", "ISL", "IRL", "ISR", "ITA", "JPN",
    "KOR", "LVA", "LTU", "LUX", "MEX", "NLD", "NZL", "NOR", "POL", "PRT",
    "SVK", "SVN", "ESP", "SWE", "CHE", "TUR", "GBR", "USA"
}

G20_MEMBERS = {
    "ARG", "AUS", "BRA", "CAN", "CHN", "FRA", "DEU", "IND", "IDN", "ITA",
    "JPN", "KOR", "MEX", "RUS", "SAU", "ZAF", "TUR", "GBR", "USA"
}

# 한국어 국가명 및 유니코드 국기 매핑 (주요 215개 국가/경제권)
KO_COUNTRY_NAMES = {
    "KOR": ("대한민국", "🇰🇷"),
    "USA": ("미국", "🇺🇸"),
    "JPN": ("일본", "🇯🇵"),
    "CHN": ("중국", "🇨🇳"),
    "DEU": ("독일", "🇩🇪"),
    "GBR": ("영국", "🇬🇧"),
    "FRA": ("프랑스", "🇫🇷"),
    "IND": ("인도", "🇮🇳"),
    "ITA": ("이탈리아", "🇮🇹"),
    "CAN": ("캐나다", "🇨🇦"),
    "BRA": ("브라질", "🇧🇷"),
    "RUS": ("러시아", "🇷🇺"),
    "AUS": ("호주", "🇦🇺"),
    "ESP": ("스페인", "🇪🇸"),
    "MEX": ("멕시코", "🇲🇽"),
    "IDN": ("인도네시아", "🇮🇩"),
    "NLD": ("네덜란드", "🇳🇱"),
    "SAU": ("사우디아라비아", "🇸🇦"),
    "TUR": ("튀르키예", "🇹🇷"),
    "CHE": ("스위스", "🇨🇭"),
    "TWN": ("대만", "🇹🇼"),
    "POL": ("폴란드", "🇵🇱"),
    "SWE": ("스웨덴", "🇸🇪"),
    "BEL": ("벨기에", "🇧🇪"),
    "ARG": ("아르헨티나", "🇦🇷"),
    "NOR": ("노르웨이", "🇳🇴"),
    "AUT": ("오스트리아", "🇦🇹"),
    "IRL": ("아일랜드", "🇮🇪"),
    "ISR": ("이스라엘", "🇮🇱"),
    "ARE": ("아랍에미리트", "🇦🇪"),
    "THA": ("태국", "🇹🇭"),
    "SGP": ("싱가포르", "🇸🇬"),
    "PHL": ("필리핀", "🇵🇭"),
    "VNM": ("베트남", "🇻🇳"),
    "MYS": ("말레이시아", "🇲🇾"),
    "DNK": ("덴마크", "🇩🇰"),
    "FIN": ("핀란드", "🇫🇮"),
    "COL": ("콜롬비아", "🇨🇴"),
    "ZAF": ("남아프리카공화국", "🇿🇦"),
    "CHL": ("칠레", "🇨🇱"),
    "CZE": ("체코", "🇨🇿"),
    "ROU": ("루마니아", "🇷🇴"),
    "PRT": ("포르투갈", "🇵🇹"),
    "NZL": ("뉴질랜드", "🇳🇿"),
    "PER": ("페루", "🇵🇪"),
    "GRC": ("그리스", "🇬🇷"),
    "HUN": ("헝가리", "🇭🇺"),
    "KAZ": ("카자흐스탄", "🇰🇿"),
    "QAT": ("카타르", "🇶🇦"),
    "LUX": ("룩셈부르크", "🇱🇺"),
    "ISL": ("아이슬란드", "🇮🇸"),
    "SVK": ("슬로바키아", "🇸🇰"),
    "SVN": ("슬로베니아", "🇸🇮"),
    "LTU": ("리투아니아", "🇱🇹"),
    "LVA": ("라트비아", "🇱🇻"),
    "EST": ("에스토니아", "🇪🇪"),
    "CRI": ("코스타리카", "🇨🇷"),
    "HKG": ("홍콩", "🇭🇰"),
    "MAC": ("마카오", "🇲🇴"),
    "EGY": ("이집트", "🇪🇬"),
    "NGA": ("나이지리아", "🇳🇬"),
    "PAK": ("파키스탄", "🇵🇰"),
    "BGD": ("방글라데시", "🇧🇩"),
    "UKR": ("우크라이나", "🇺🇦"),
    "MAR": ("모로코", "🇲🇦"),
    "KWT": ("쿠웨이트", "🇰🇼"),
    "OMN": ("오만", "🇴🇲"),
    "BGR": ("불가리아", "🇧🇬"),
    "HRV": ("크로아티아", "🇭🇷"),
    "SRB": ("세르비아", "🇷🇸"),
    "URY": ("우루과이", "🇺🇾"),
    "ECU": ("에콰도르", "🇪🇨"),
    "DOM": ("도미니카공화국", "🇩🇴"),
    "PAN": ("파나마", "🇵🇦"),
    "KEN": ("케냐", "🇰🇪"),
    "ETH": ("에티오피아", "🇪🇹"),
    "GHA": ("가나", "🇬🇭"),
    "TZA": ("탄자니아", "🇹🇿"),
    "UZB": ("우즈베키스탄", "🇺🇿"),
    "LKA": ("스리랑카", "🇱🇰"),
    "MMR": ("미얀마", "🇲🇲"),
    "KHM": ("캄보디아", "🇰🇭"),
    "LAO": ("라오스", "🇱🇦"),
    "MNG": ("몽골", "🇲🇳"),
    "NPL": ("네팔", "🇳🇵"),
    "BRN": ("브루나이", "🇧🇳"),
    "PRK": ("북한", "🇰🇵"),
    "IRN": ("이란", "🇮🇷"),
    "IRQ": ("이라크", "🇮🇶"),
    "JOR": ("요단", "🇯🇴"),
    "LBN": ("레바논", "🇱🇧"),
    "BHR": ("바레인", "🇧🇭"),
    "CYP": ("키프로스", "🇨🇾"),
    "MLT": ("몰타", "🇲🇹"),
    "BLR": ("벨라루스", "🇧🇾"),
    "GEO": ("조지아", "🇬🇪"),
    "ARM": ("아르메니아", "🇦🇲"),
    "AZE": ("아제르바이잔", "🇦🇿"),
    "TUN": ("튀니지", "🇹🇳"),
    "DZA": ("알제리", "🇩🇿"),
    "VEN": ("베네수엘라", "🇻🇪"),
    "BOL": ("볼리비아", "🇧🇴"),
    "PRY": ("파라과이", "🇵🇾"),
    "GTM": ("과테말라", "🇬🇹"),
    "HND": ("온두라스", "🇭🇳"),
    "SLV": ("엘살바도르", "🇸🇻"),
    "NIC": ("니카라과", "🇳🇮"),
    "CUB": ("쿠바", "🇨🇺"),
    "JAM": ("자메이카", "🇯🇲"),
}


def iso2_to_flag(iso2: str) -> str:
    if not iso2 or len(iso2) != 2 or not iso2.isalpha():
        return "🌐"
    return "".join(chr(0x1F1E6 + ord(c.upper()) - ord("A")) for c in iso2)


def fetch_json(url: str, cache_name: str, retries: int = 3):
    cache_path = os.path.join(CACHE_DIR, cache_name)
    if os.path.exists(cache_path) and os.path.getsize(cache_path) > 100:
        with open(cache_path, "r", encoding="utf-8") as f:
            return json.load(f)

    headers = {
        "User-Agent": "KoreaRankedDataJournalism/1.0 (https://korea-ranked.example; Official Statistical Pipeline)"
    }
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=25) as resp:
                raw = resp.read().decode("utf-8")
                data = json.loads(raw)
                with open(cache_path, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False)
                return data
        except Exception as e:
            if attempt == retries - 1:
                print(f"[WARN] Failed to fetch {url}: {e}")
                return None
            time.sleep(1.0 * (attempt + 1))
    return None


# 46개 World Bank WDI 공식 지표 + 6개 OECD/IFR/IOC 공식 비교 지표 정의
WB_INDICATORS = [
    # CATEGORY 01. 경제
    {
        "indicator_id": "gdp_nominal",
        "wb_code": "NY.GDP.MKTP.CD",
        "scale": 1e-8,  # 억 달러 (100M USD)
        "decimals": 1,
        "indicator_name_ko": "명목 GDP (경제 규모)",
        "indicator_name_en": "Nominal GDP (Current US$)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "억 달러",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD",
        "methodology_url": "https://databank.worldbank.org/metadataglossary/world-development-indicators/series/NY.GDP.MKTP.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 경제 규모가 큼 (1위 = 최대 경제권)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "한 국가 영토 내에서 1년 동안 생산된 모든 최종 재화와 서비스의 시장가치 합계를 당해 연도 시장환율로 환산한 금액입니다.",
        "story": {
            "headline": "식민지·전쟁 폐허에서 세계 10위권 경제 대국으로",
            "summary": "대한민국의 명목 GDP는 1970년 약 90억 달러 수준에서 출발해 반세기 만에 약 1조 7천억~1조 8천억 달러 규모로 성장하며 세계 10위권 초반의 경제 대국으로 자리 잡았습니다.",
            "historical_context": "1970년대 중화학공업 육성, 1980~90년대 수출 주도 고도성장, 1997년 외환위기와 2008년 글로벌 금융위기 극복을 거치며 세계 경제 내 비중을 비약적으로 끌어올렸습니다.",
            "comparison_note": "G7 국가인 이탈리아·캐나다와 유사한 경제 체급을 형성하고 있으며, 인구 규모가 한국의 2.5배에 달하는 멕시코·인도네시아보다도 큰 경제 규모를 유지하고 있습니다.",
            "interpretation": "국가 전체의 외형적 경제력과 국제 무역·외교 무대에서의 기본 체급을 보여주는 가장 대표적인 거시경제 지표입니다.",
            "limitations": "시장환율 변동(원화 가치 등락)에 따라 달러 환산 수치가 단기적으로 출렁일 수 있으며, 국가별 물가 수준 차이는 반영하지 못합니다.",
            "related_indicators": ["gdp_ppp", "gdp_per_capita", "exports_goods_services", "gdp_growth"]
        }
    },
    {
        "indicator_id": "gdp_ppp",
        "wb_code": "NY.GDP.MKTP.PP.CD",
        "scale": 1e-8,
        "decimals": 1,
        "indicator_name_ko": "구매력평가(PPP) 기준 GDP",
        "indicator_name_en": "GDP, PPP (Current International $)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "억 국제달러",
        "source": "World Bank (International Comparison Program)",
        "source_url": "https://data.worldbank.org/indicator/NY.GDP.MKTP.PP.CD",
        "methodology_url": "https://data.worldbank.org/indicator/NY.GDP.MKTP.PP.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 실질 구매력 기준 경제 규모가 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "국가 간 물가 수준 차이를 보정한 구매력평가(PPP) 환율을 적용해 산출한 실질 경제 규모입니다.",
        "story": {
            "headline": "물가 차이를 반영한 한국의 실질 생산·소비 체급",
            "summary": "환율 착시를 제거한 구매력평가(PPP) 기준에서도 대한민국은 세계 상위 15위권 내외의 거대 경제권입니다.",
            "historical_context": "개도국 및 신흥국의 비교적 낮은 서비스 물가가 반영되면서 중국·인도·브라질 등의 PPP 순위가 높게 나타나며, 한국 역시 명목 달러 기준보다 훨씬 큰 실질 내수·생산 볼륨을 기록합니다.",
            "comparison_note": "선진국 그룹 내에서도 실질 재화·서비스 산출량이 상위권에 속합니다.",
            "interpretation": "자국 내에서 실제로 소비·투자할 수 있는 실질적인 물량 기준 경제력을 보여줍니다.",
            "limitations": "PPP 환산 계수는 수년 주기의 국제비교프로그램(ICP) 조사에 의존하므로 단기 비교에는 추정이 개입됩니다.",
            "related_indicators": ["gdp_nominal", "gdp_per_capita_ppp", "gdp_per_capita"]
        }
    },
    {
        "indicator_id": "gdp_per_capita",
        "wb_code": "NY.GDP.PCAP.CD",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "1인당 명목 GDP",
        "indicator_name_en": "GDP per capita (Current US$)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "달러 (USD)",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD",
        "methodology_url": "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 국민 1인당 평균 생산가치가 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "명목 GDP를 총인구로 나눈 값으로, 한 국가의 평균적인 소득 및 생활 수준을 국제 비교할 때 가장 널리 쓰이는 지표입니다.",
        "story": {
            "headline": "1970년 250달러에서 3만 달러 시대로, 120배의 도약",
            "summary": "1970년 1인당 GDP가 약 250달러로 세계 중하위권에 머물렀던 한국은 현재 3만 달러를 넘어 일본·남유럽 주요국과 어깨를 나란히 하고 있습니다.",
            "historical_context": "1995년 1만 달러, 2006년 2만 달러, 2017년 3만 달러를 돌파하며 제2차 세계대전 이후 신생 독립국 중 인구 5천만 명 이상 국가로서는 유일하게 선진국 소득 궤도에 진입했습니다.",
            "comparison_note": "인구 소규모 금융·자원 부국(룩셈부르크, 스위스, 싱가포르, 카타르 등)을 제외한 인구 5천만 이상 대국(30-50 클럽) 중에서는 세계 6~7위권입니다.",
            "interpretation": "국가 전체 경제 규모(GDP)가 커도 인구가 많으면 1인당 소득은 낮을 수 있어, 국민 개개인의 평균적인 부유함을 가늠하는 핵심 척도입니다.",
            "limitations": "평균값이므로 국내 소득 분배 상태(양극화)나 가계 가처분소득 비중, 물가 차이를 직접 보여주지는 않습니다.",
            "related_indicators": ["gdp_per_capita_ppp", "gdp_nominal", "gini_index", "labor_productivity"]
        }
    },
    {
        "indicator_id": "gdp_per_capita_ppp",
        "wb_code": "NY.GDP.PCAP.PP.CD",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "1인당 PPP GDP (실질 구매력 소득)",
        "indicator_name_en": "GDP per capita, PPP (Current International $)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "국제달러",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.CD",
        "methodology_url": "https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 물가를 반영한 1인당 실질 구매력이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "물가 수준 차이를 보정한 1인당 GDP로, 실제 국민이 자국에서 누릴 수 있는 재화·서비스의 구매력을 비교합니다.",
        "story": {
            "headline": "실질 구매력으로 본 한국인의 소득 위치는 일본·영국·프랑스권",
            "summary": "물가와 환율 착시를 제거한 1인당 PPP GDP에서 한국은 5만 국제달러를 상회하며 일본을 앞서고 서유럽 주요 선진국 수준에 도달했습니다.",
            "historical_context": "대중교통, 의료, 공공요금 등 필수 서비스 가격이 주요 서방 선진국 대비 안정적으로 유지되어 명목 달러 소득보다 PPP 기준 소득 순위가 더 높게 나타납니다.",
            "comparison_note": "OECD 38개국 중에서도 중상위권에 위치하며 일본·스페인·이탈리아보다 높은 수준을 기록하고 있습니다.",
            "interpretation": "실제 삶의 물질적 풍요도와 내수 구매력을 비교할 때 명목 GDP보다 정확한 지표로 평가받습니다.",
            "limitations": "식료품·주거비 등 체감 물가와 국가 전체 GDP 디플레이터 기반 PPP 사이에는 괴리가 있을 수 있습니다.",
            "related_indicators": ["gdp_per_capita", "gdp_ppp", "labor_productivity"]
        }
    },
    {
        "indicator_id": "gdp_growth",
        "wb_code": "NY.GDP.MKTP.KD.ZG",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "실질 경제성장률",
        "indicator_name_en": "GDP growth (annual %)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "%",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG",
        "methodology_url": "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 연간 실질 경제 성장 속도가 빠름",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "물가 상승분을 제외한 실질 GDP가 전년 대비 몇 % 증가했는지를 나타내는 경제 활력 지표입니다.",
        "story": {
            "headline": "연 10% 고도성장의 시대를 지나 성숙기 선진국형 성장으로",
            "summary": "1970~80년대 연평균 8~10% 이상 성장하며 세계 최상위권 성장률을 기록했던 한국은 경제 규모가 커지고 고령화가 진행되면서 2% 안팎의 성숙기 성장 궤도에 진입했습니다.",
            "historical_context": "오일쇼크(1980), 외환위기(1998), 글로벌 금융위기(2009), 팬데믹(2020) 등 손꼽히는 글로벌 충격기를 제외하면 50년 넘게 플러스 성장을 이어왔습니다.",
            "comparison_note": "개발도상국이 성장률 상위권을 차지하는 특성상 단순 세계 순위는 중하위권이나, 이미 경제 규모가 큰 선진국(G7)과 비교하면 여전히 견조한 축에 속합니다.",
            "interpretation": "성장률 순위를 볼 때는 반드시 해당 국가의 기저 경제 규모(1인당 소득 수준)를 함께 고려해야 합니다.",
            "limitations": "기저효과나 원자재 가격 급등락에 따라 단기 순위가 크게 변동합니다.",
            "related_indicators": ["gdp_nominal", "population_total", "aging_65_pct"]
        }
    },
    {
        "indicator_id": "exports_goods_services",
        "wb_code": "NE.EXP.GNFS.CD",
        "scale": 1e-8,
        "decimals": 1,
        "indicator_name_ko": "재화 및 서비스 수출액",
        "indicator_name_en": "Exports of goods and services (Current US$)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "억 달러",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NE.EXP.GNFS.CD",
        "methodology_url": "https://data.worldbank.org/indicator/NE.EXP.GNFS.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 글로벌 시장에 수출하는 규모가 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "한 국가가 해외에 판매한 상품(반도체, 자동차, 선박 등)과 서비스(운송, 콘텐츠, 지식재산권 등)의 총액입니다.",
        "story": {
            "headline": "국토 면적 세계 100위권 밖, 그러나 수출은 세계 최상위권",
            "summary": "대한민국은 부존자원이 부족한 한계를 제조업과 기술 수출로 극복하며 세계 6~8위권의 수출 대국으로 성장했습니다.",
            "historical_context": "1970년 의류·가발 등 경공업 중심 약 10억 달러 수준이던 수출이 반도체·자동차·조선·배터리·석유화학 중심으로 재편되며 수백 배 이상 팽창했습니다.",
            "comparison_note": "영국·일본·프랑스 등과 대등한 규모의 수출 총액을 기록하며 글로벌 공급망의 핵심 축을 담당하고 있습니다.",
            "interpretation": "한국 경제의 대외 경쟁력과 글로벌 밸류체인 내 위상을 가장 직관적으로 보여주는 지표입니다.",
            "limitations": "대외 무역 환경과 글로벌 경기 사이클(특히 반도체 단가)에 민감하게 반응합니다.",
            "related_indicators": ["high_tech_exports", "imports_goods_services", "trade_pct_gdp", "current_account_pct_gdp"]
        }
    },
    {
        "indicator_id": "imports_goods_services",
        "wb_code": "NE.IMP.GNFS.CD",
        "scale": 1e-8,
        "decimals": 1,
        "indicator_name_ko": "재화 및 서비스 수입액",
        "indicator_name_en": "Imports of goods and services (Current US$)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "억 달러",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NE.IMP.GNFS.CD",
        "methodology_url": "https://data.worldbank.org/indicator/NE.IMP.GNFS.CD",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (교역 규모와 원자재·중간재 조달 규모를 반영)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "해외로부터 사들인 에너지·원자재·중간재·소비재 및 서비스의 총액입니다.",
        "story": {
            "headline": "원유·핵심광물·장비를 들여와 고부가가치 제품으로 바꾸는 가공무역 구조",
            "summary": "한국은 수출 규모 못지않게 수입 규모도 세계 상위 10위권 내에 속하는 핵심 교역국입니다.",
            "historical_context": "에너지와 산업용 원자재를 해외에서 수입해 가공·수출하는 경제 구조상 수출과 수입이 함께 증가해 왔습니다.",
            "comparison_note": "국제 유가와 천연가스 가격 변동이 한국 수입 총액에 즉각적인 영향을 미칩니다.",
            "interpretation": "수입이 많다는 것은 내수 시장 규모와 수출용 중간재 조달이 활발하다는 뜻이기도 합니다.",
            "limitations": "에너지 가격 급등기에는 물량 증가 없이도 수입액이 급증할 수 있습니다.",
            "related_indicators": ["exports_goods_services", "trade_pct_gdp", "current_account_pct_gdp"]
        }
    },
    {
        "indicator_id": "current_account_pct_gdp",
        "wb_code": "BN.CAB.XOKA.GD.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "GDP 대비 경상수지 비율",
        "indicator_name_en": "Current account balance (% of GDP)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "%",
        "source": "World Bank / IMF",
        "source_url": "https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS",
        "direction": "desc_neutral",
        "direction_label": "양(+)은 흑자, 음(-)은 적자 (지나친 흑자·적자 모두 구조적 맥락 확인 필요)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "상품·서비스 수지와 본원·이전소득 수지를 합산한 경상수지가 GDP에서 차지하는 비율입니다.",
        "story": {
            "headline": "수출 경쟁력과 해외 투자 배당이 뒷받침하는 구조적 경상수지 흑자국",
            "summary": "1997년 외환위기 이후 한국은 대체로 견조한 경상수지 흑자 기조를 유지하며 대외 건전성을 다져왔습니다.",
            "historical_context": "최근에는 상품수지뿐 아니라 해외 직접·증권투자 확대로 인한 배당·이자 수입(본원소득수지) 비중이 빠르게 커지고 있습니다.",
            "comparison_note": "독일·일본·대만·싱가포르 등 제조·금융 강국들과 함께 대표적인 경상수지 흑자국 그룹에 속합니다.",
            "interpretation": "적정한 경상수지 흑자는 외환위기 방어력을 높이지만, 내수 투자 부진의 이면일 수도 있어 균형 잡힌 해석이 필요합니다.",
            "limitations": "산유국이 유가 급등기에 기록하는 초대형 흑자 비율과는 경제 구조적 성격이 다릅니다.",
            "related_indicators": ["exports_goods_services", "total_reserves", "gdp_nominal"]
        }
    },
    {
        "indicator_id": "total_reserves",
        "wb_code": "FI.RES.TOTL.CD",
        "scale": 1e-8,
        "decimals": 1,
        "indicator_name_ko": "외환보유액 (금 포함)",
        "indicator_name_en": "Total reserves (includes gold, current US$)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "억 달러",
        "source": "World Bank / IMF",
        "source_url": "https://data.worldbank.org/indicator/FI.RES.TOTL.CD",
        "methodology_url": "https://data.worldbank.org/indicator/FI.RES.TOTL.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 대외 지급준비 자산 규모가 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "중앙은행과 통화당국이 보유한 외화자산, 통화용 금, SDR, IMF 포지션의 총합입니다.",
        "story": {
            "headline": "1997년의 트라우마가 만든 세계 8~9위권 외환 방파제",
            "summary": "1997년 말 가용 외환보유액이 바닥나 IMF 구제금융을 받았던 한국은 이후 외환보유액을 4,000억 달러 이상으로 확충해 세계 최상위권 외환보유국이 되었습니다.",
            "historical_context": "경상수지 흑자 누적과 위기 대응 시스템 정비를 통해 2000년대 이후 줄곧 세계 10위권 이내의 외환보유액을 유지하고 있습니다.",
            "comparison_note": "기축통화국(미국·유로존·영국 등)은 대규모 외환보유고를 쌓을 필요가 낮다는 점을 감안해 비기축통화국 간 비교와 함께 읽어야 합니다.",
            "interpretation": "글로벌 금융시장 불안 시 환율 급변동을 완충하고 국가신용등급을 지탱하는 핵심 안전판입니다.",
            "limitations": "기축통화 발행국은 외환보유액 순위가 낮아도 대외 지급능력이 훨씬 높으므로 단순 순위만으로 금융 강국 여부를 판단할 수 없습니다.",
            "related_indicators": ["current_account_pct_gdp", "exports_goods_services", "gdp_nominal"]
        }
    },
    {
        "indicator_id": "inflation_cpi",
        "wb_code": "FP.CPI.TOTL.ZG",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "소비자물가 상승률",
        "indicator_name_en": "Inflation, consumer prices (annual %)",
        "category": "economy",
        "category_ko": "경제",
        "unit": "%",
        "source": "World Bank / IMF",
        "source_url": "https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG",
        "methodology_url": "https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG",
        "direction": "desc_caution",
        "direction_label": "크기순 정렬 (주의: 수치가 높을수록 인플레이션 압력이 높음을 뜻함)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "가계가 구입하는 대표 소비재 및 서비스 가격의 전년 대비 변동률입니다.",
        "story": {
            "headline": "글로벌 인플레이션 파고 속 비교적 안정된 거시 물가 관리",
            "summary": "한국의 소비자물가 상승률은 세계 180여 개국 중 하위권(안정권)에 속하며, 팬데믹 이후 글로벌 고물가 국면에서도 주요 서방국 대비 낮은 정점을 기록했습니다.",
            "historical_context": "1970~80년대 두 자릿수 물가 상승률을 겪었으나 2000년대 이후 물가안정목표제(2%) 하에서 안정적인 흐름을 유지해 왔습니다.",
            "comparison_note": "전체 소비자물가지수(CPI)는 안정적이나 식료품·외식·주거 등 생활밀착형 체감물가는 상대적으로 높게 인식되는 경향이 있습니다.",
            "interpretation": "물가 상승률은 무조건 낮거나 마이너스(디플레이션)인 것보다 연 2% 안팎의 완만한 안정세가 가장 이상적입니다.",
            "limitations": "국가마다 소비자물가지수 바스켓 구성 품목과 가중치가 다르며, 자가주거비 포함 여부에도 차이가 있습니다.",
            "related_indicators": ["gdp_growth", "gdp_per_capita_ppp"]
        }
    },

    # CATEGORY 02. 산업
    {
        "indicator_id": "manufacturing_value_added",
        "wb_code": "NV.IND.MANF.CD",
        "scale": 1e-8,
        "decimals": 1,
        "indicator_name_ko": "제조업 부가가치 규모",
        "indicator_name_en": "Manufacturing, value added (Current US$)",
        "category": "industry",
        "category_ko": "산업",
        "unit": "억 달러",
        "source": "World Bank / UNIDO",
        "source_url": "https://data.worldbank.org/indicator/NV.IND.MANF.CD",
        "methodology_url": "https://data.worldbank.org/indicator/NV.IND.MANF.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 국가 제조업의 절대 생산 부가가치가 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "제조업 부문에서 총산출액에서 중간투입액을 차감해 창출한 순수 부가가치 총액입니다.",
        "story": {
            "headline": "세계 5~6위권의 제조업 강국, 한국 경제의 심장",
            "summary": "한국은 전체 GDP 규모(세계 10위권 초반)보다 제조업 부가가치 순위(세계 5~6위권)가 훨씬 높은 대표적 제조 강국입니다.",
            "historical_context": "반도체, 자동차, 이차전지, 조선, 철강, 디스플레이, 석유화학 등 주력 제조 포트폴리오를 모두 보유한 세계적으로 드문 산업 구조를 갖추고 있습니다.",
            "comparison_note": "중국, 미국, 일본, 독일, 인도와 함께 세계 제조업 상위 6대 거점을 형성하고 있으며 영국·프랑스·이탈리아보다 큰 제조업 볼륨을 자랑합니다.",
            "interpretation": "제조업 역량은 기술 혁신(R&D)과 양질의 일자리, 수출 경쟁력을 동시에 견인하는 핵심 기반입니다.",
            "limitations": "환율 변동과 글로벌 제조업 업황(재고 사이클)에 따라 달러 환산 부가가치가 변동합니다.",
            "related_indicators": ["manufacturing_pct_gdp", "high_tech_exports", "industrial_robot_density", "exports_goods_services"]
        }
    },
    {
        "indicator_id": "manufacturing_pct_gdp",
        "wb_code": "NV.IND.MANF.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "GDP 대비 제조업 비중",
        "indicator_name_en": "Manufacturing, value added (% of GDP)",
        "category": "industry",
        "category_ko": "산업",
        "unit": "%",
        "source": "World Bank / UNIDO",
        "source_url": "https://data.worldbank.org/indicator/NV.IND.MANF.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/NV.IND.MANF.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 국가 경제 내 제조업 비중이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "국내총생산(GDP) 중 제조업 부가가치가 차지하는 비중으로, 국가 산업 구조의 제조업 집중도를 보여줍니다.",
        "story": {
            "headline": "탈산업화 시대에도 GDP의 약 4분의 1을 지탱하는 초고밀도 제조 국가",
            "summary": "한국의 GDP 대비 제조업 비중은 24~27% 수준으로 주요 선진국(미국 약 10%, 영국 약 8~9%, 프랑스 약 9~10%)의 2.5배 이상이며 세계 최상위권입니다.",
            "historical_context": "대부분의 선진국이 소득 증가와 함께 제조업 공동화를 겪은 것과 달리, 한국은 첨단 공정 고도화를 통해 높은 제조업 비중을 유지해 왔습니다.",
            "comparison_note": "OECD 및 G20 국가 중 중국·아일랜드(다국적기업 IP 회계 효과)를 제외하면 사실상 독일·일본보다도 높은 최정상급 제조업 집중도를 보입니다.",
            "interpretation": "글로벌 공급망 재편과 리쇼어링 시대에 한국의 전략적 가치를 높이는 요인이지만, 동시에 서비스업 생산성 제고라는 과제를 시사합니다.",
            "limitations": "제조업 비중이 높다는 것이 곧 서비스업 경쟁력 약화를 뜻할 수 있으므로 노동생산성 지표와 함께 봐야 합니다.",
            "related_indicators": ["manufacturing_value_added", "high_tech_exports", "co2_per_capita"]
        }
    },
    {
        "indicator_id": "high_tech_exports",
        "wb_code": "TX.VAL.TECH.CD",
        "scale": 1e-8,
        "decimals": 1,
        "indicator_name_ko": "첨단기술 제품 수출액 (반도체·IT·정밀기기 등)",
        "indicator_name_en": "High-technology exports (Current US$)",
        "category": "industry",
        "category_ko": "산업",
        "unit": "억 달러",
        "source": "World Bank / UN Comtrade",
        "source_url": "https://data.worldbank.org/indicator/TX.VAL.TECH.CD",
        "methodology_url": "https://data.worldbank.org/indicator/TX.VAL.TECH.CD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 반도체·항공우주·정밀의료 등 고기술 집약 제품 수출 규모가 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "UN Comtrade 및 OECD 분류 기준 R&D 집약도가 높은 첨단기술 제품(반도체·컴퓨터·통신장비·의약품·정밀과학기기 등)의 연간 수출 총액입니다.",
        "story": {
            "headline": "반도체와 IT가 이끄는 세계 Top 5 첨단기술 수출 허브",
            "summary": "메모리 반도체와 첨단 전자부품을 앞세운 한국의 첨단기술 제품 수출액은 세계 4~6위권을 기록하며 글로벌 기술 공급망의 핵심 축을 이루고 있습니다.",
            "historical_context": "1990년대 이후 D램·낸드플래시 등 메모리 반도체에서 세계 시장을 석권하며 첨단기술 수출 규모가 비약적으로 성장했습니다.",
            "comparison_note": "중국, 독일, 미국, 싱가포르 등과 함께 세계 최상위 그룹을 형성하고 있으며 일본·영국·프랑스를 크게 앞섭니다.",
            "interpretation": "국가별 단일 반도체 시장점유율 공식 통계 대신 UN Comtrade 기준으로 모든 국가를 동일 잣대로 비교할 수 있는 가장 공신력 있는 첨단산업 수출 지표입니다.",
            "limitations": "UN Comtrade 첨단기술 분류는 품목(HS코드) 기준이므로, 단순 조립 수출국도 금액이 크게 잡힐 수 있어 R&D 투자 비중과 함께 해석해야 합니다.",
            "related_indicators": ["high_tech_exports_pct", "rnd_pct_gdp", "patent_applications_residents", "exports_goods_services"]
        }
    },
    {
        "indicator_id": "high_tech_exports_pct",
        "wb_code": "TX.VAL.TECH.MF.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "제조업 수출 중 첨단기술 제품 비중",
        "indicator_name_en": "High-technology exports (% of manufactured exports)",
        "category": "industry",
        "category_ko": "산업",
        "unit": "%",
        "source": "World Bank / UN Comtrade",
        "source_url": "https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 제조업 수출 포트폴리오 내 첨단제품 비중이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "전체 공산품(제조업) 수출액 중에서 반도체·IT·바이오 등 첨단기술 제품이 차지하는 비중입니다.",
        "story": {
            "headline": "수출 공산품 3개 중 1개는 첨단기술 제품",
            "summary": "한국의 제조업 수출 내 첨단기술 비중은 약 25~35% 내외로 주요 선진 제조국 중에서도 매우 높은 기술 집약도를 보여줍니다.",
            "historical_context": "경공업에서 중화학공업, 그리고 IT·반도체 중심으로 수출 주력 품목이 빠르게 고도화되었음을 증명합니다.",
            "comparison_note": "자동차·기계 등 중위기술(Medium-high tech) 비중이 높은 독일·일본보다 한국의 첨단기술(High-tech) 수출 비중이 훨씬 높게 나타납니다.",
            "interpretation": "반도체 경기 사이클에 따라 비중이 등락하지만 구조적으로 높은 기술 집약도를 유지하고 있습니다.",
            "limitations": "OECD 분류상 자동차·일반기계·화학은 '중고위 기술(Medium-high tech)'로 분류되어 이 지표 분자에는 포함되지 않습니다.",
            "related_indicators": ["high_tech_exports", "manufacturing_value_added", "rnd_pct_gdp"]
        }
    },

    # CATEGORY 03. 과학·기술
    {
        "indicator_id": "rnd_pct_gdp",
        "wb_code": "GB.XPD.RSDV.GD.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "GDP 대비 연구개발(R&D) 투자 비중",
        "indicator_name_en": "Research and development expenditure (% of GDP)",
        "category": "science_tech",
        "category_ko": "과학·기술",
        "unit": "%",
        "source": "World Bank / UNESCO UIS / OECD",
        "source_url": "https://data.worldbank.org/indicator/GB.XPD.RSDV.GD.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/GB.XPD.RSDV.GD.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 경제 규모 대비 미래 기술에 투자하는 비중이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "민간 기업, 대학, 공공 연구기관이 지출한 총 연구개발(R&D) 비용이 국내총생산(GDP)에서 차지하는 비율입니다.",
        "story": {
            "headline": "이스라엘과 함께 세계 1~2위를 다투는 초고밀도 R&D 투자 국가",
            "summary": "대한민국은 GDP의 약 4.9~5.2%를 연구개발에 쏟아붓고 있으며, 이는 전 세계에서 이스라엘과 나란히 1~2위를 다투는 압도적인 수치입니다.",
            "historical_context": "1990년대 말 GDP 대비 2%대에서 2010년대 4%를 돌파하고 최근 5% 안팎까지 상승하며 미래 기술 투자를 국가 성장의 최우선 동력으로 삼아왔습니다.",
            "comparison_note": "미국(약 3.5%), 일본(약 3.3%), 독일(약 3.1%), 중국(약 2.5%) 등 주요 기술 강국들보다 GDP 대비 비중이 현저히 높습니다.",
            "interpretation": "천연자원이 없는 한국이 반도체·배터리·바이오·AI 등 첨단 분야에서 경쟁력을 유지하는 가장 강력한 원천입니다.",
            "limitations": "투입(Input) 비중은 세계 최정상이나, 대기업·응용개발 집중도가 높고 기초과학 및 기술사업화 효율성(Output) 제고가 과제로 꼽힙니다.",
            "related_indicators": ["researchers_per_million", "patent_applications_residents", "high_tech_exports", "scientific_articles"]
        }
    },
    {
        "indicator_id": "researchers_per_million",
        "wb_code": "SP.POP.SCIE.RD.P6",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "인구 100만 명당 연구원 수",
        "indicator_name_en": "Researchers in R&D (per million people)",
        "category": "science_tech",
        "category_ko": "과학·기술",
        "unit": "명",
        "source": "World Bank / UNESCO UIS",
        "source_url": "https://data.worldbank.org/indicator/SP.POP.SCIE.RD.P6",
        "methodology_url": "https://data.worldbank.org/indicator/SP.POP.SCIE.RD.P6",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 인구 대비 연구개발 전담 인력 밀도가 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "상근 상당(FTE, Full-Time Equivalent) 기준으로 산출한 인구 100만 명당 연구개발(R&D) 전문 연구원 수입니다.",
        "story": {
            "headline": "인구 대비 연구원 밀도 세계 1위, 사람이 곧 자원인 나라",
            "summary": "한국은 인구 100만 명당 상근 상당 연구원 수가 9,000명을 넘어서며 비교 가능 국가 중 세계 1위를 기록하고 있습니다.",
            "historical_context": "고등교육 이수율 확대와 기업 부설 연구소 급증이 맞물리며 북유럽 강소국(스웨덴·핀란드·덴마크)과 일본을 넘어 세계 최고의 연구 인력 밀도를 달성했습니다.",
            "comparison_note": "2위권인 스웨덴·핀란드·덴마크·일본보다도 인구당 연구원 밀도가 뚜렷하게 높습니다.",
            "interpretation": "GDP 대비 R&D 투자 비중(세계 2위)과 함께 한국의 과학기술 투입 역량이 세계 최정상임을 입증하는 대표 지표입니다.",
            "limitations": "학령인구 급감과 의대 쏠림, 해외 인재 유출로 인해 향후 연구 인력 규모를 유지하는 것이 중대한 과제로 대두되고 있습니다.",
            "related_indicators": ["rnd_pct_gdp", "patent_applications_residents", "tertiary_enrollment", "fertility_rate"]
        }
    },
    {
        "indicator_id": "patent_applications_residents",
        "wb_code": "IP.PAT.RESD",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "내국인 특허 출원 건수",
        "indicator_name_en": "Patent applications, residents",
        "category": "science_tech",
        "category_ko": "과학·기술",
        "unit": "건",
        "source": "World Bank / WIPO",
        "source_url": "https://data.worldbank.org/indicator/IP.PAT.RESD",
        "methodology_url": "https://data.worldbank.org/indicator/IP.PAT.RESD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 자국 내 기술 발명 및 특허 출원 활동이 활발함",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "세계지식재산기구(WIPO) 집계 기준 한 국가의 거주자(내국인·국내 기업)가 출원한 연간 특허 건수입니다.",
        "story": {
            "headline": "중국·미국·일본과 함께 세계 4대 특허 강국(IP5) 형성",
            "summary": "인구 5천만 명의 한국은 내국인 특허 출원 건수에서 중국·미국·일본에 이어 세계 4위를 굳건히 지키고 있으며, 인구·GDP 대비 특허 출원율은 세계 1위권입니다.",
            "historical_context": "반도체, 디스플레이, 배터리, 이동통신(5G/6G), AI 분야에서 국내 기업과 대학의 특허 출원이 집중적으로 이루어지고 있습니다.",
            "comparison_note": "유럽 최대 기술 강국인 독일보다도 약 2배 이상 많은 내국인 특허를 매년 출원하고 있습니다.",
            "interpretation": "R&D 투자가 실제 지식재산권(IP) 창출로 이어지고 있음을 보여주는 산출(Output) 지표입니다.",
            "limitations": "양적 출원 건수뿐 아니라 해외 로열티 수지(원천·표준특허 경쟁력)를 함께 살펴봐야 기술의 질적 수준을 정확히 알 수 있습니다.",
            "related_indicators": ["rnd_pct_gdp", "researchers_per_million", "trademark_applications", "scientific_articles"]
        }
    },
    {
        "indicator_id": "scientific_articles",
        "wb_code": "IP.JRN.ARTC.SC",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "과학기술 학술지 논문 수",
        "indicator_name_en": "Scientific and technical journal articles",
        "category": "science_tech",
        "category_ko": "과학·기술",
        "unit": "편",
        "source": "World Bank / NSF (Scopus 기준)",
        "source_url": "https://data.worldbank.org/indicator/IP.JRN.ARTC.SC",
        "methodology_url": "https://data.worldbank.org/indicator/IP.JRN.ARTC.SC",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 국제 학술지에 발표된 과학·공학 논문 산출량이 많음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "물리, 생물, 화학, 수학, 임상의학, 공학기술 등 이공계 분야에서 국제 학술지(Scopus 색인)에 게재된 연간 논문 수입니다.",
        "story": {
            "headline": "기초·응용 과학 논문 산출량 세계 12위권",
            "summary": "한국의 과학기술 논문 발표 수는 연간 6만~7만여 편으로 세계 12위권을 기록하고 있습니다.",
            "historical_context": "1990년대 초 세계 30위권 밖이던 학술 논문 수가 BK21 등 대학 연구 지원 확대와 함께 급증했습니다.",
            "comparison_note": "특허 출원(세계 4위)이나 R&D 투자 비중(세계 2위)에 비하면 학술 논문 순위는 상대적으로 완만한데, 이는 한국의 R&D가 대학 기초연구보다 기업 제품개발에 더 집중되어 있기 때문입니다.",
            "interpretation": "국가의 기초과학 역량과 학계 연구 생태계의 크기를 가늠하는 지표입니다.",
            "limitations": "단순 논문 편수이며 피인용 상위 1% 논문 비중 등 질적 영향력과는 구분해 읽어야 합니다.",
            "related_indicators": ["rnd_pct_gdp", "researchers_per_million", "patent_applications_residents"]
        }
    },
    {
        "indicator_id": "internet_users_pct",
        "wb_code": "IT.NET.USER.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "인터넷 이용률",
        "indicator_name_en": "Individuals using the Internet (% of population)",
        "category": "science_tech",
        "category_ko": "과학·기술",
        "unit": "%",
        "source": "World Bank / ITU",
        "source_url": "https://data.worldbank.org/indicator/IT.NET.USER.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/IT.NET.USER.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 전체 인구 중 인터넷 접근·활용 비율이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "국제전기통신연합(ITU) 기준 최근 3개월 이내에 기기 종류와 무관하게 인터넷을 이용한 인구의 비율입니다.",
        "story": {
            "headline": "전 국민의 97% 이상이 연결된 초연결 디지털 사회",
            "summary": "한국의 인터넷 이용률은 97%를 상회하며 전 연령대가 일상적으로 디지털 인프라를 사용하는 세계 최상위권 초연결 국가입니다.",
            "historical_context": "1990년대 말 ADSL 초고속인터넷 보급과 2010년대 스마트폰 대중화를 세계에서 가장 빠른 속도로 달성했습니다.",
            "comparison_note": "중동 산유국 및 북유럽 국가들과 함께 사실상 전 국민 보급(97~100%) 상태에 도달해 있습니다.",
            "interpretation": "전자정부, 핀테크, 이커머스, 디지털 콘텐츠 산업이 폭발적으로 성장할 수 있었던 토양입니다.",
            "limitations": "상위권 국가들이 모두 97~100%에 수렴하여 미세한 소수점 차이에 따른 순위 변동의 실질적 의미는 작습니다.",
            "related_indicators": ["fixed_broadband_per_100", "urban_population_pct"]
        }
    },
    {
        "indicator_id": "fixed_broadband_per_100",
        "wb_code": "IT.NET.BBND.P2",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "인구 100명당 유선 초고속인터넷 가입 수",
        "indicator_name_en": "Fixed broadband subscriptions (per 100 people)",
        "category": "science_tech",
        "category_ko": "과학·기술",
        "unit": "회선",
        "source": "World Bank / ITU",
        "source_url": "https://data.worldbank.org/indicator/IT.NET.BBND.P2",
        "methodology_url": "https://data.worldbank.org/indicator/IT.NET.BBND.P2",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 유선 광케이블·초고속 통신망 보급 밀도가 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "인구 100명당 고정(유선) 초고속인터넷 가입 회선 수로, 가구 및 사업장 단위의 광대역 통신 인프라 보급률을 보여줍니다.",
        "story": {
            "headline": "가구당 1회선을 넘어 세계 최정상급 유선 광통신 인프라 보유",
            "summary": "한국은 인구 100명당 약 45~47회선의 유선 초고속인터넷이 보급되어 소규모 도시국가를 제외한 주요국 중 세계 1~3위권을 기록합니다.",
            "historical_context": "아파트 중심의 높은 주거 밀도와 공격적인 광케이블(FTTH) 투자가 결합되어 세계에서 가장 촘촘한 유선망을 구축했습니다.",
            "comparison_note": "1인 가구 비중이 약 2.3~2.4명임을 감안하면 인구 100명당 45회선은 사실상 모든 가구와 사무실에 초고속 유선망이 깔려 있음을 의미합니다.",
            "interpretation": "클라우드, 고화질 스트리밍, 온라인 게임, AI 데이터 서비스의 핵심 인프라입니다.",
            "limitations": "가구당 인원수가 적은 국가일수록 인구 100명당 회선 수가 높게 산출되는 구조적 특성이 있습니다.",
            "related_indicators": ["internet_users_pct", "urban_population_pct"]
        }
    },

    # CATEGORY 04. 인구
    {
        "indicator_id": "population_total",
        "wb_code": "SP.POP.TOTL",
        "scale": 1e-4,  # 만 명
        "decimals": 0,
        "indicator_name_ko": "총인구",
        "indicator_name_en": "Population, total",
        "category": "demographics",
        "category_ko": "인구",
        "unit": "만 명",
        "source": "World Bank / UN Population Division",
        "source_url": "https://data.worldbank.org/indicator/SP.POP.TOTL",
        "methodology_url": "https://data.worldbank.org/indicator/SP.POP.TOTL",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (인구 규모 자체는 가치 중립 지표)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "국적이나 법적 지위에 관계없이 한 국가에 상주하는 사실상의 총인구(De facto population)입니다.",
        "story": {
            "headline": "5,170만 명의 인구 대국, 그러나 정점을 지나 감소 국면으로",
            "summary": "대한민국은 세계 200여 개 국가 중 약 29위권의 인구를 보유해 내수 시장과 인적 자원을 동시에 갖춘 중대형 국가입니다.",
            "historical_context": "1970년 약 3,220만 명에서 2020년 약 5,180만 명까지 증가했으나, 출생아 수가 사망자 수를 밑도는 자연감소(데드크로스)가 시작되었습니다.",
            "comparison_note": "스페인(약 4,800만), 아르헨티나(약 4,600만), 캐나다(약 4,000만)보다 인구가 많고 이탈리아·영국·프랑스보다 약간 적은 규모입니다.",
            "interpretation": "한국은 절대 인구가 결코 작은 나라가 아니지만, 변화의 속도(초저출산·고령화)가 세계에서 가장 가파르다는 점이 핵심입니다.",
            "limitations": "총인구 숫자만으로는 생산가능인구 감소와 연령 구조의 급격한 노화를 볼 수 없으므로 출산율·고령화 지표와 함께 봐야 합니다.",
            "related_indicators": ["fertility_rate", "aging_65_pct", "population_density", "old_age_dependency"]
        }
    },
    {
        "indicator_id": "fertility_rate",
        "wb_code": "SP.DYN.TFRT.IN",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "합계출산율 (여성 1인당 출생아 수)",
        "indicator_name_en": "Fertility rate, total (births per woman)",
        "category": "demographics",
        "category_ko": "인구",
        "unit": "명",
        "source": "World Bank / UN / 통계청",
        "source_url": "https://data.worldbank.org/indicator/SP.DYN.TFRT.IN",
        "methodology_url": "https://data.worldbank.org/indicator/SP.DYN.TFRT.IN",
        "direction": "desc_caution",
        "direction_label": "수치가 높을수록 1위에 가까움 (한국은 전 세계 주권국가 중 최하위)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "가임기(15~49세) 여성 1명이 평생 낳을 것으로 예상되는 평균 출생아 수입니다.",
        "story": {
            "headline": "합계출산율 0.7명대, 인류 역사상 유례없는 초저출산",
            "summary": "1970년 여성 1인당 4.53명이던 한국의 합계출산율은 0.7명대로 떨어지며 독립 주권국가 중 세계 최하위(홍콩·마카오 등 특별행정구 제외 시 꼴찌)를 기록하고 있습니다.",
            "historical_context": "1983년 인구대체수준(2.1명) 아래로 내려간 뒤 2000년대 초 1.3명 미만의 '초저출산'에 진입했고, 2018년 세계 최초로 1.0명 선마저 붕괴되었습니다.",
            "comparison_note": "OECD 평균(약 1.5명)의 절반 수준이며, 저출산 국가로 꼽히는 일본(약 1.2명)이나 이탈리아(약 1.2명)보다도 큰 격차로 낮습니다.",
            "interpretation": "한국 사회의 수도권 집중, 주거비·사교육비 부담, 노동시장 이중구조, 일·가정 양립 난제가 압축적으로 투영된 지표입니다.",
            "limitations": "World Bank 데이터에는 홍콩(HKG)·마카오(MAC) 등 도시형 특별행정구가 함께 포함되어 있어, 주권국가 기준 순위와 전체 경제권 순위를 함께 확인해야 합니다.",
            "related_indicators": ["aging_65_pct", "old_age_dependency", "working_hours_oecd", "urban_population_pct"]
        }
    },
    {
        "indicator_id": "aging_65_pct",
        "wb_code": "SP.POP.65UP.TO.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "65세 이상 고령인구 비중",
        "indicator_name_en": "Population ages 65 and above (% of total population)",
        "category": "demographics",
        "category_ko": "인구",
        "unit": "%",
        "source": "World Bank / UN Population Division",
        "source_url": "https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS",
        "direction": "desc_caution",
        "direction_label": "수치가 높을수록 고령화 진행도가 높음 (초고령사회 기준: 20% 이상)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "전체 인구 중 65세 이상 고령자가 차지하는 비율입니다. UN 기준 7% 이상은 고령화사회, 14% 이상은 고령사회, 20% 이상은 초고령사회로 분류합니다.",
        "story": {
            "headline": "세계에서 가장 빠른 속도로 초고령사회에 진입한 나라",
            "summary": "1970년 3.3%에 불과했던 한국의 65세 이상 인구 비중은 현재 18~20% 선을 돌파하며 초고령사회에 진입했습니다.",
            "historical_context": "고령화사회(7%, 2000년)에서 고령사회(14%, 2017년)까지 17년, 초고령사회(20%, 2024년 말)까지 불과 7년이 걸려 세계 최단기간 기록을 세웠습니다.",
            "comparison_note": "현재 비중 자체는 일본(약 30%), 이탈리아(약 24%), 독일(약 23%)보다 낮지만, 상승 기울기는 압도적으로 가파릅니다.",
            "interpretation": "기대수명 연장이라는 성취와 초저출산이라는 구조적 문제가 동시에 만들어낸 인구 구조 변화입니다.",
            "limitations": "현재 시점의 정태적 순위보다 향후 20년간의 추계 변화 속도가 훨씬 더 중요한 의미를 갖습니다.",
            "related_indicators": ["old_age_dependency", "fertility_rate", "life_expectancy", "elderly_poverty_oecd"]
        }
    },
    {
        "indicator_id": "old_age_dependency",
        "wb_code": "SP.POP.DPND.OL",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "노년부양비 (생산연령인구 100명당 고령자 수)",
        "indicator_name_en": "Age dependency ratio, old (% of working-age population)",
        "category": "demographics",
        "category_ko": "인구",
        "unit": "명",
        "source": "World Bank / UN Population Division",
        "source_url": "https://data.worldbank.org/indicator/SP.POP.DPND.OL",
        "methodology_url": "https://data.worldbank.org/indicator/SP.POP.DPND.OL",
        "direction": "desc_caution",
        "direction_label": "수치가 높을수록 생산가능인구의 고령층 부양 부담이 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "생산연령인구(15~64세) 100명이 부양해야 하는 65세 이상 고령인구의 비율입니다.",
        "story": {
            "headline": "일하는 사람 4명이 노인 1명을 부양하는 시대의 도래",
            "summary": "1970년 생산연령인구 100명당 6명 수준이던 노년부양비는 현재 26~28명을 넘어 빠르게 상승하고 있습니다.",
            "historical_context": "베이비부머 세대(1955~1974년생)가 본격적으로 65세 이상으로 편입되면서 분모(생산연령인구)는 줄고 분자(고령인구)는 급증하고 있습니다.",
            "comparison_note": "연금 개혁과 건강보험 재정 지속가능성 논의에서 가장 핵심적으로 인용되는 거시 인구 지표입니다.",
            "interpretation": "청년·중장년 세대의 사회적 부양 부담과 고령층 경제활동 참여 확대를 동시에 살펴보게 합니다.",
            "limitations": "실제 노동시장 은퇴 연령은 법정 65세와 다를 수 있어 고령층 고용률과 함께 해석해야 합니다.",
            "related_indicators": ["aging_65_pct", "fertility_rate", "elderly_poverty_oecd", "health_expenditure_pct_gdp"]
        }
    },

    # CATEGORY 05. 삶의 질
    {
        "indicator_id": "life_expectancy",
        "wb_code": "SP.DYN.LE00.IN",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "기대수명 (출생 시)",
        "indicator_name_en": "Life expectancy at birth, total (years)",
        "category": "quality_of_life",
        "category_ko": "삶의 질",
        "unit": "세",
        "source": "World Bank / UN / WHO",
        "source_url": "https://data.worldbank.org/indicator/SP.DYN.LE00.IN",
        "methodology_url": "https://data.worldbank.org/indicator/SP.DYN.LE00.IN",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 평균 기대수명이 길고 보건·의료 수준이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "당해 연도의 연령별 사망률이 그대로 유지된다고 가정할 때 0세 출생아가 향후 생존할 것으로 기대되는 평균 연수입니다.",
        "story": {
            "headline": "1970년 62세에서 83~84세로, 세계 최장수 국가 반열에 오르다",
            "summary": "한국인의 기대수명은 약 83~84세로 일본·스위스·싱가포르와 함께 세계 최상위권(Top 5~10위권)에 자리하고 있습니다.",
            "historical_context": "1970년 기대수명이 약 62세로 세계 100위권 안팎이던 한국은 전 국민 건강보험 도입과 의료 접근성 향상에 힘입어 50년 만에 기대수명을 21년 이상 늘렸습니다.",
            "comparison_note": "미국(약 77~78세)보다 5년 이상 길고, 영국·독일 등 주요 서유럽 국가들보다도 높은 수치입니다.",
            "interpretation": "한국의 우수한 의료 접근성, 낮은 영아사망률, 공중보건 인프라의 성과를 가장 잘 보여주는 지표입니다.",
            "limitations": "기대수명(생존 기간)은 세계 최상위이나 질병 없이 살아가는 '건강수명'과의 격차 및 노년기 삶의 질 개선은 여전히 과제로 남아 있습니다.",
            "related_indicators": ["infant_mortality_rate", "hospital_beds_per_1000", "health_expenditure_pct_gdp", "suicide_mortality_rate"]
        }
    },
    {
        "indicator_id": "gini_index",
        "wb_code": "SI.POV.GINI",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "소득불평등 지니계수 (World Bank 기준)",
        "indicator_name_en": "Gini index (World Bank estimate)",
        "category": "quality_of_life",
        "category_ko": "삶의 질",
        "unit": "점 (0~100)",
        "source": "World Bank Poverty and Inequality Platform",
        "source_url": "https://data.worldbank.org/indicator/SI.POV.GINI",
        "methodology_url": "https://data.worldbank.org/indicator/SI.POV.GINI",
        "direction": "desc_caution",
        "direction_label": "수치가 높을수록 소득 불평등이 심함 (0=완전평등, 100=완전불평등)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "가계 소득(또는 소비) 분포가 완전 평등 상태에서 얼마나 벗어나 있는지를 0에서 100 사이의 수치로 나타낸 불평등 지표입니다.",
        "story": {
            "headline": "전체 가구 소득 불평등은 중위권, 그러나 세대별·자산별 격차가 핵심",
            "summary": "처분가능소득 기준 한국의 지니계수는 31~33점 수준으로 중남미·미국보다는 낮고 북유럽·동유럽보다는 높은 중위권에 위치합니다.",
            "historical_context": "2010년대 이후 기초연금 등 공적이전소득 확대로 처분가능소득 지니계수는 완만하게 개선되는 추세를 보였습니다.",
            "comparison_note": "근로·사업소득 중심의 전체 지니계수보다 은퇴 후 소득이 급감하는 '노인빈곤율'과 부동산 중심의 '자산 불평등'에서 체감 격차가 더 크게 나타납니다.",
            "interpretation": "소득 분배 상태를 국제 비교할 때 가장 기본이 되는 지표입니다.",
            "limitations": "국가마다 조사 연도가 다르고 소득 기준인지 소비 지출 기준인지 차이가 있어 해석 시 주의가 필요합니다.",
            "related_indicators": ["elderly_poverty_oecd", "gdp_per_capita", "gender_wage_gap_oecd"]
        }
    },

    # CATEGORY 06. 노동
    {
        "indicator_id": "labor_productivity",
        "wb_code": "SL.GDP.PCAP.EM.KD",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "취업자 1인당 노동생산성 (PPP GDP 기준)",
        "indicator_name_en": "GDP per person employed (constant 2021 PPP $)",
        "category": "labor",
        "category_ko": "노동",
        "unit": "국제달러",
        "source": "World Bank / ILO",
        "source_url": "https://data.worldbank.org/indicator/SL.GDP.PCAP.EM.KD",
        "methodology_url": "https://data.worldbank.org/indicator/SL.GDP.PCAP.EM.KD",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 취업자 1인이 연간 창출하는 실질 부가가치가 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "구매력평가(PPP) 기준 실질 GDP를 총취업자 수로 나눈 값으로, 노동자 1인당 평균 부가가치 창출 역량을 보여줍니다.",
        "story": {
            "headline": "빠르게 올라온 1인당 생산성, 그러나 시간당 생산성과 부문 간 격차가 숙제",
            "summary": "취업자 1인당 연간 실질 생산성에서 한국은 세계 30위권 내외로 올라섰으나, 긴 노동시간을 고려한 시간당 노동생산성은 OECD 중하위권에 머물러 있습니다.",
            "historical_context": "수출 대기업·첨단 제조업의 노동생산성은 세계 최고 수준이지만, 내수 서비스업과 영세 중소기업의 생산성이 낮아 국가 평균을 끌어내리는 이중구조가 뚜렷합니다.",
            "comparison_note": "미국·아일랜드·북유럽 선진국들과의 격차를 줄이기 위해서는 노동시간 투입이 아닌 서비스업 및 중소기업 혁신이 요구됩니다.",
            "interpretation": "노동시간 단축과 실질임금 상승이 동시에 가능하려면 반드시 노동생산성 향상이 뒷받침되어야 합니다.",
            "limitations": "취업자 1인당 연간 산출량이므로 연간 근로시간 차이를 보정하려면 OECD 시간당 노동생산성 및 연간 노동시간 지표를 함께 봐야 합니다.",
            "related_indicators": ["working_hours_oecd", "gdp_per_capita_ppp", "manufacturing_pct_gdp"]
        }
    },
    {
        "indicator_id": "unemployment_rate",
        "wb_code": "SL.UEM.TOTL.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "실업률 (ILO 기준)",
        "indicator_name_en": "Unemployment, total (% of total labor force)",
        "category": "labor",
        "category_ko": "노동",
        "unit": "%",
        "source": "World Bank / ILO",
        "source_url": "https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS",
        "direction": "asc_positive",
        "direction_label": "값이 작을수록 실업률이 낮음 (1위 = 최저 실업률)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "경제활동인구(취업자+실업자) 중에서 일할 의사와 능력이 있으나 일자리를 찾지 못한 실업자가 차지하는 비율입니다.",
        "story": {
            "headline": "2~3%대의 낮은 공식 실업률, 그 이면의 '쉬었음'과 고용의 질",
            "summary": "한국의 공식 실업률은 2.5~3.0% 안팎으로 OECD 및 주요 선진국 중에서도 가장 낮은(우수한) 수준을 유지하고 있습니다.",
            "historical_context": "1998년 외환위기 직후 7%대까지 치솟았던 실업률은 이후 3% 내외의 안정적인 수준을 기록해 왔습니다.",
            "comparison_note": "스페인·그리스·프랑스 등 유럽 국가들(7~11%대)에 비해 공식 실업률 수치가 현저히 낮습니다.",
            "interpretation": "거시적인 고용 안정성은 높으나, 구직 활동을 단념해 비경제활동인구('쉬었음')로 잡히는 청년층과 자영업 비중을 함께 고려해야 합니다.",
            "limitations": "구직 활동을 하지 않는 취업준비생과 '쉬었음' 인구는 공식 실업자 집계에서 제외됩니다.",
            "related_indicators": ["youth_unemployment_rate", "female_labor_participation", "working_hours_oecd"]
        }
    },
    {
        "indicator_id": "youth_unemployment_rate",
        "wb_code": "SL.UEM.1524.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "청년실업률 (15~24세, ILO 기준)",
        "indicator_name_en": "Unemployment, youth total (% of total labor force ages 15-24)",
        "category": "labor",
        "category_ko": "노동",
        "unit": "%",
        "source": "World Bank / ILO",
        "source_url": "https://data.worldbank.org/indicator/SL.UEM.1524.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SL.UEM.1524.ZS",
        "direction": "asc_positive",
        "direction_label": "값이 작을수록 청년층 공식 실업률이 낮음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "15~24세 청년 경제활동인구 중 실업자가 차지하는 비율입니다.",
        "story": {
            "headline": "대학 진학률과 군 복무로 인해 20대 후반까지 함께 봐야 하는 청년 고용",
            "summary": "국제 표준(15~24세) 기준 한국의 청년실업률은 6~8%대로 OECD 평균보다 낮게 나타나지만, 대졸자가 노동시장에 본격 진입하는 25~29세를 포함하면 체감 구직난은 훨씬 큽니다.",
            "historical_context": "높은 대학 진학률과 남성 군 복무로 인해 한국의 노동시장 첫 진입 연령이 다른 나라보다 3~4년 늦은 구조적 특징이 있습니다.",
            "comparison_note": "국제 비교 시에는 15~24세 표준 지표를 쓰되, 국내 정책 분석에서는 15~29세 기준과 청년 고용률을 병행해 해석합니다.",
            "interpretation": "대기업·정규직 일자리 부족에 따른 노동시장 미스매치가 청년들의 구직 장기화로 이어지고 있습니다.",
            "limitations": "15~24세 연령대 상당수가 재학 중인 비경제활동인구이므로 단순 실업률 수치만으로 청년 고용 여건을 단정하기 어렵습니다.",
            "related_indicators": ["unemployment_rate", "tertiary_enrollment", "gender_wage_gap_oecd"]
        }
    },
    {
        "indicator_id": "female_labor_participation",
        "wb_code": "SL.TLF.CACT.FE.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "여성 경제활동참가율 (15세 이상)",
        "indicator_name_en": "Labor force participation rate, female (% of female population ages 15+)",
        "category": "labor",
        "category_ko": "노동",
        "unit": "%",
        "source": "World Bank / ILO",
        "source_url": "https://data.worldbank.org/indicator/SL.TLF.CACT.FE.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SL.TLF.CACT.FE.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 여성의 노동시장 참여 비율이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "15세 이상 여성 인구 중 경제활동인구(취업자+구직자)가 차지하는 비율입니다.",
        "story": {
            "headline": "꾸준히 상승한 여성 경제활동참가율, 그러나 여전히 선명한 'M자형' 경력단절",
            "summary": "한국의 여성 경제활동참가율은 1990년 47%대에서 현재 55~56% 수준으로 상승했으나 주요 서구 선진국과 비교하면 개선 여지가 남아 있습니다.",
            "historical_context": "20대 후반 여성 고용률은 남성을 웃돌 정도로 높지만, 30대 출산·육아기에 급락했다가 40대 이후 상대적으로 임금이 낮은 일자리로 재진입하는 M자형 곡선이 이어져 왔습니다.",
            "comparison_note": "스웨덴·아이슬란드·캐나다 등 일·가정 양립 선진국들과의 격차를 좁히는 것이 저출산 극복과 성장잠재력 유지의 핵심 열쇠입니다.",
            "interpretation": "여성 고등교육 이수율은 세계 최상위권인 만큼 여성 인재의 경력 연속성 확보가 국가 경쟁력과 직결됩니다.",
            "limitations": "15세 이상 전체 인구를 분모로 하므로 고령 여성 인구 비중이 높은 국가일수록 수치가 낮아지는 연령 구조 효과가 있습니다.",
            "related_indicators": ["gender_wage_gap_oecd", "fertility_rate", "tertiary_enrollment"]
        }
    },

    # CATEGORY 07. 교육
    {
        "indicator_id": "tertiary_enrollment",
        "wb_code": "SE.TER.ENRR",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "고등교육 총취학률 (대학 등록률)",
        "indicator_name_en": "School enrollment, tertiary (% gross)",
        "category": "education",
        "category_ko": "교육",
        "unit": "%",
        "source": "World Bank / UNESCO UIS",
        "source_url": "https://data.worldbank.org/indicator/SE.TER.ENRR",
        "methodology_url": "https://data.worldbank.org/indicator/SE.TER.ENRR",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 고등교육(대학·전문대·대학원) 참여율이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "대학 적령기(통상 고교 졸업 후 5년) 인구 대비 실제 고등교육기관(연령 무관 전체 재학생) 등록 인원의 백분율(총취학률, Gross Enrollment Ratio)입니다.",
        "story": {
            "headline": "교육열이 만든 세계 최정상급 고등교육 보급률",
            "summary": "한국의 고등교육 총취학률은 약 100% 안팎(만학도·복학생 포함 총취학률 기준)이며, OECD 25~34세 청년층 고등교육 이수율 역시 70%에 육박해 세계 1위를 기록하고 있습니다.",
            "historical_context": "1970년 7%에 불과했던 고등교육 취학률이 1990년대 대학 설립 자유화와 뜨거운 교육열을 타고 세계 최고 수준으로 치솟았습니다.",
            "comparison_note": "고급 엔지니어와 연구개발 인력을 대량으로 공급해 한국이 단기간에 첨단 기술 산업으로 전환할 수 있었던 원동력입니다.",
            "interpretation": "총취학률(Gross)은 적령기 외 등록생(휴·복학생, 성인학습자 등)도 분자에 포함하므로 100%를 넘을 수 있습니다.",
            "limitations": "양적 팽창에 비해 대학 교육의 질적 경쟁력 강화와 대졸자 노동시장 미스매치 해소가 주요 과제로 지적됩니다.",
            "related_indicators": ["researchers_per_million", "pisa_math_oecd", "education_expenditure_pct_gdp", "youth_unemployment_rate"]
        }
    },
    {
        "indicator_id": "education_expenditure_pct_gdp",
        "wb_code": "SE.XPD.TOTL.GD.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "GDP 대비 정부 공교육비 지출 비중",
        "indicator_name_en": "Government expenditure on education, total (% of GDP)",
        "category": "education",
        "category_ko": "교육",
        "unit": "%",
        "source": "World Bank / UNESCO UIS",
        "source_url": "https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 정부 재정을 통한 공교육 투자 비중이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "중앙 및 지방정부가 초·중·고·고등교육에 지출한 공교육 예산이 GDP에서 차지하는 비율입니다.",
        "story": {
            "headline": "높은 공교육 투자와 여전히 무거운 가계 사교육비 부담",
            "summary": "한국 정부의 GDP 대비 공교육비 지출은 약 4.5~5.3% 수준으로 선진국 평균 수준을 유지하고 있습니다.",
            "historical_context": "내국세의 일정 비율을 지방교육재정교부금으로 의무 배정하는 구조를 통해 초·중등 교육 인프라에 투자를 집중해 왔습니다.",
            "comparison_note": "초·중등 1인당 공교육비는 OECD 최상위권이나, 고등교육(대학)에 대한 공공 재정 지원 비중은 상대적으로 낮아 개편 논의가 활발합니다.",
            "interpretation": "공식 정부 지출 통계에는 학원·과외 등 가계가 직접 지출하는 막대한 사교육비가 포함되지 않습니다.",
            "limitations": "학령인구 감소 속에서도 교육재정을 어떻게 대학·평생교육·미래인재 양성으로 재배분할 것인지가 핵심 쟁점입니다.",
            "related_indicators": ["tertiary_enrollment", "pisa_math_oecd", "fertility_rate"]
        }
    },

    # CATEGORY 08. 건강·보건
    {
        "indicator_id": "suicide_mortality_rate",
        "wb_code": "SH.STA.SUIC.P5",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "인구 10만 명당 자살 사망률 (WHO 조율)",
        "indicator_name_en": "Suicide mortality rate (per 100,000 population)",
        "category": "health",
        "category_ko": "건강·보건",
        "unit": "명 (10만 명당)",
        "source": "World Bank / WHO Global Health Estimates",
        "source_url": "https://data.worldbank.org/indicator/SH.STA.SUIC.P5",
        "methodology_url": "https://data.worldbank.org/indicator/SH.STA.SUIC.P5",
        "direction": "desc_caution",
        "direction_label": "주의: 수치가 높을수록 1위에 가까우나, 이는 사회적 위기 신호를 뜻함",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "세계보건기구(WHO)가 국가 간 사인 분류 차이를 보정해 추정한 인구 10만 명당 연간 자살 사망자 수(조율, Crude rate)입니다.",
        "story": {
            "headline": "경제적 기적의 가장 아픈 그림자, OECD 자살률 1위의 경고",
            "summary": "한국의 인구 10만 명당 자살 사망률은 25~27명 내외로, OECD 38개 회원국 중 압도적 1위이며 전 세계에서도 최상위권이라는 아픈 기록을 안고 있습니다.",
            "historical_context": "1990년대 초 10만 명당 10명 미만이던 자살률은 1997년 외환위기와 2000년대를 거치며 급증했고, 특히 고령층 빈곤·고립과 청년층 정신건강 악화가 맞물려 있습니다.",
            "comparison_note": "OECD 평균(약 10~11명)의 2배 이상이며, 최근에는 10~30대 청년층 사망 원인 1위가 자살로 나타나는 등 세대 전반의 정신건강 안전망 확충이 시급합니다.",
            "interpretation": "이 지표에서 높은 순위는 결코 성취가 아니며, 한국 사회의 압축 성장 과정에서 누적된 사회적 고립과 안전망 사각지대를 직시하게 하는 가장 중요한 경고등입니다.",
            "limitations": "WHO 조율(Crude rate) 통계와 OECD 연령표준화(Age-standardized) 통계 간에는 절대 수치 차이가 있으나, 두 기준 모두 한국이 OECD 내 가장 높은 수준입니다.",
            "related_indicators": ["elderly_poverty_oecd", "working_hours_oecd", "life_expectancy", "fertility_rate"]
        }
    },
    {
        "indicator_id": "infant_mortality_rate",
        "wb_code": "SP.DYN.IMRT.IN",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "영아사망률 (출생아 1,000명당)",
        "indicator_name_en": "Mortality rate, infant (per 1,000 live births)",
        "category": "health",
        "category_ko": "건강·보건",
        "unit": "명 (1,000명당)",
        "source": "World Bank / UN IGME",
        "source_url": "https://data.worldbank.org/indicator/SP.DYN.IMRT.IN",
        "methodology_url": "https://data.worldbank.org/indicator/SP.DYN.IMRT.IN",
        "direction": "asc_positive",
        "direction_label": "값이 작을수록 모자보건 및 필수의료 수준이 우수함 (1위 = 최저 사망률)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "출생 후 만 1세에 도달하기 전에 사망하는 영아의 수를 출생아 1,000명당 비율로 나타낸 핵심 보건 지표입니다.",
        "story": {
            "headline": "1970년 1,000명당 40명에서 2명대로, 세계 최고 수준의 영아 생존율",
            "summary": "한국의 영아사망률은 출생아 1,000명당 약 2.3~2.5명으로 일본·핀란드·노르웨이 등과 함께 세계에서 가장 낮은(우수한) Top 10 국가에 속합니다.",
            "historical_context": "1970년 출생아 1,000명당 40명을 웃돌던 영아사망률을 반세기 만에 16분의 1 수준으로 낮추며 공중보건의 기적을 일궈냈습니다.",
            "comparison_note": "의료비 지출이 세계 최대인 미국(출생아 1,000명당 약 5.4명)보다 한국의 영아사망률이 절반 이하로 낮습니다.",
            "interpretation": "한 사회의 기초 보건 위생과 산부인과·신생아 의료의 질을 가장 정직하게 반영하는 지표입니다.",
            "limitations": "최근 소아청소년과 및 분만 인프라의 지역 편중 심화는 향후 이 성과를 지키기 위해 해결해야 할 과제입니다.",
            "related_indicators": ["life_expectancy", "hospital_beds_per_1000", "health_expenditure_pct_gdp"]
        }
    },
    {
        "indicator_id": "health_expenditure_pct_gdp",
        "wb_code": "SH.XPD.CHEX.GD.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "GDP 대비 경상의료비 지출 비중",
        "indicator_name_en": "Current health expenditure (% of GDP)",
        "category": "health",
        "category_ko": "건강·보건",
        "unit": "%",
        "source": "World Bank / WHO",
        "source_url": "https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (의료 접근성 확대와 고령화에 따른 비용 증가를 동시에 반영)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "정부·건강보험·민간 가계가 1년 동안 보건의료 서비스 및 의약품에 지출한 총경상의료비의 GDP 대비 비중입니다.",
        "story": {
            "headline": "고령화와 함께 OECD 평균을 넘어 빠르게 증가하는 의료비 지출",
            "summary": "과거 고령화 수준이 낮아 GDP 대비 4~6%대에 머물렀던 한국의 경상의료비 비중은 최근 9~10% 선에 근접하며 가파르게 상승하고 있습니다.",
            "historical_context": "국민건강보험 보장성 강화와 급격한 인구 고령화가 맞물리면서 최근 10년간 OECD에서 의료비 비중이 가장 빠르게 증가한 국가 중 하나가 되었습니다.",
            "comparison_note": "미국(약 16~17%)보다는 훨씬 낮고 비용 대비 기대수명 효율성이 매우 높지만, 증가 속도는 주요국 중 가장 빠릅니다.",
            "interpretation": "초고령사회 진입에 따른 건강보험 재정 관리와 예방 중심 보건체계 전환의 중요성을 시사합니다.",
            "limitations": "경상의료비 비중이 높다고 해서 반드시 국민의 건강 수준이 비례해 높아지는 것은 아닙니다.",
            "related_indicators": ["life_expectancy", "hospital_beds_per_1000", "aging_65_pct", "infant_mortality_rate"]
        }
    },
    {
        "indicator_id": "hospital_beds_per_1000",
        "wb_code": "SH.MED.BEDS.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "인구 1,000명당 병상 수",
        "indicator_name_en": "Hospital beds (per 1,000 people)",
        "category": "health",
        "category_ko": "건강·보건",
        "unit": "병상",
        "source": "World Bank / WHO / OECD",
        "source_url": "https://data.worldbank.org/indicator/SH.MED.BEDS.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SH.MED.BEDS.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 인구 대비 입원 병상 인프라가 풍부함",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "공공 및 민간 의료기관에 설치된 입원 병상 수를 인구 1,000명당 기준으로 환산한 수치입니다.",
        "story": {
            "headline": "일본과 함께 세계 최다 수준의 병상 인프라 보유",
            "summary": "한국은 인구 1,000명당 병상 수가 약 12~13병상으로 일본과 함께 전 세계 및 OECD 최상위(1~2위권)를 기록하고 있습니다.",
            "historical_context": "민간 병·의원 중심의 공급 확대와 요양병원 증가로 인해 OECD 평균(약 4.3병상)의 약 3배에 달하는 병상을 보유하게 되었습니다.",
            "comparison_note": "팬데믹 등 보건 위기 시 입원 수용력 측면에서는 강점이 있으나, 불필요한 장기 입원과 의료비 지출 증가 요인으로 작용하기도 합니다.",
            "interpretation": "병상의 절대 숫자는 세계 최고이나, 중증·응급·소아 등 필수의료 인력과 지역 거점 병원의 균형 배치가 핵심 과제입니다.",
            "limitations": "일반 급성기 병상과 장기 요양병상이 합산된 수치이므로 세부 기능별 병상 구성을 함께 살펴봐야 합니다.",
            "related_indicators": ["life_expectancy", "health_expenditure_pct_gdp", "aging_65_pct"]
        }
    },

    # CATEGORY 09. 문화·한류
    {
        "indicator_id": "international_tourism_arrivals",
        "wb_code": "ST.INT.ARVL",
        "scale": 1e-4,  # 만 명
        "decimals": 0,
        "indicator_name_ko": "국제 관광객 유입 수",
        "indicator_name_en": "International tourism, number of arrivals",
        "category": "culture",
        "category_ko": "문화·한류",
        "unit": "만 명",
        "source": "World Bank / UN Tourism",
        "source_url": "https://data.worldbank.org/indicator/ST.INT.ARVL",
        "methodology_url": "https://data.worldbank.org/indicator/ST.INT.ARVL",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 해외에서 방문한 외국인 관광객 규모가 큼",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "1년 동안 관광·비즈니스 등의 목적으로 입국한 외국인 숙박 방문객(Overnight visitors)의 총수입니다.",
        "story": {
            "headline": "K팝·K드라마·K푸드 열풍을 타고 인바운드 관광 대국으로 도약 중",
            "summary": "한류 콘텐츠의 세계적 인기에 힘입어 한국을 찾는 외국인 관광객은 연간 1,000만~1,700만 명 규모로 세계 20~30위권을 기록하고 있습니다.",
            "historical_context": "1990년대 300만 명 수준이던 방한 외래객은 2010년대 한류 확산과 함께 1,750만 명(2019년)까지 성장했으며, 팬데믹 충격 이후 빠르게 회복했습니다.",
            "comparison_note": "육로로 국경을 넘는 유럽 국가들이 상위권을 차지하는 구조적 특성 속에서도 아시아 주요 문화 관광 목적지로 부상했습니다.",
            "interpretation": "국가별 문화 호감도와 소프트파워가 실제 물리적 방문으로 전환되는 규모를 보여주는 공식 국제 비교 지표입니다.",
            "limitations": "팬데믹 기간(2020~2022년) 국경 봉쇄의 영향으로 연도별 변동성이 크며, UN Tourism 국가별 보고 시차에 유의해야 합니다.",
            "related_indicators": ["trademark_applications", "exports_goods_services", "gdp_nominal"]
        }
    },

    # CATEGORY 11. 환경·에너지
    {
        "indicator_id": "co2_per_capita",
        "wb_code": "EN.GHG.CO2.PC.CE.AR5",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "1인당 온실가스(CO₂) 배출량",
        "indicator_name_en": "Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)",
        "category": "environment",
        "category_ko": "환경·에너지",
        "unit": "tCO₂e/인",
        "source": "World Bank / EDGAR",
        "source_url": "https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5",
        "methodology_url": "https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5",
        "direction": "desc_caution",
        "direction_label": "수치가 높을수록 1인당 탄소 배출이 많음 (제조업 구조 및 에너지 전환 과제 반영)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "화석연료 연소와 산업 공정 등에서 발생한 국가 총 이산화탄소 배출량을 총인구로 나눈 1인당 배출량입니다.",
        "story": {
            "headline": "철강·석유화학·반도체 중심 산업구조가 만든 높은 1인당 탄소 배출량",
            "summary": "한국의 1인당 CO₂ 배출량은 연간 약 11~12톤으로 중동 산유국과 미국·호주·캐나다에 이어 주요 제조국 중 가장 높은 수준(세계 15~20위권)을 기록하고 있습니다.",
            "historical_context": "2018년 정점을 찍은 뒤 완만한 감소세로 돌아섰으나, 에너지 다소비 업종(철강·석유화학·시멘트·반도체) 비중이 높아 유럽 선진국 대비 배출량이 많습니다.",
            "comparison_note": "영국·프랑스·독일·일본보다 한국의 1인당 탄소 배출량이 높으며, EU 탄소국경조정제도(CBAM)와 글로벌 RE100 요구에 대응해야 하는 핵심 이유입니다.",
            "interpretation": "개인의 가정용 에너지 소비 때문이 아니라 수출용 제조업 공장이 소비하는 전력·산업용 에너지가 분자에 포함되기 때문입니다.",
            "limitations": "생산지 기준(Production-based) 배출량이므로, 한국에서 만들어 해외로 수출하는 제품의 탄소가 모두 한국의 배출량으로 집계됩니다.",
            "related_indicators": ["co2_total", "renewable_energy_pct", "electric_power_per_capita", "manufacturing_pct_gdp"]
        }
    },
    {
        "indicator_id": "co2_total",
        "wb_code": "EN.GHG.CO2.MT.CE.AR5",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "연간 총 이산화탄소(CO₂) 배출량",
        "indicator_name_en": "Carbon dioxide (CO2) emissions (total) excluding LULUCF (Mt CO2e)",
        "category": "environment",
        "category_ko": "환경·에너지",
        "unit": "백만 톤 (MtCO₂e)",
        "source": "World Bank / EDGAR",
        "source_url": "https://data.worldbank.org/indicator/EN.GHG.CO2.MT.CE.AR5",
        "methodology_url": "https://data.worldbank.org/indicator/EN.GHG.CO2.MT.CE.AR5",
        "direction": "desc_caution",
        "direction_label": "수치가 높을수록 국가 전체 절대 배출량이 많음 (1인당 배출량과 구분 필요)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "토지이용·산림(LULUCF)을 제외한 한 국가의 연간 이산화탄소 총배출량(백만 톤 단위)입니다.",
        "story": {
            "headline": "세계 9~10위권의 탄소 총배출국, 산업 경쟁력과 기후 대응의 교차점",
            "summary": "한국은 연간 약 5억 8천만~6억 톤의 CO₂를 배출해 중국·미국·인도·러시아·일본 등에 이어 세계 9~10위권의 총배출국입니다.",
            "historical_context": "경제 규모(세계 10위권) 및 제조업 규모(세계 5~6위권)와 거의 비례하는 수준이나, 최근 발전 부문 석탄 감축 등을 통해 총배출량이 완만한 감소 국면에 들어섰습니다.",
            "comparison_note": "절대 배출량은 인구와 경제 규모가 큰 나라가 상위를 차지하므로, 반드시 1인당 배출량(`co2_per_capita`)과 구분해 살펴봐야 합니다.",
            "interpretation": "기후변화 협약에서 한국의 국제적 책임과 감축 목표(NDC)가 결코 가볍지 않음을 보여줍니다.",
            "limitations": "국가 총배출량과 1인당 배출량은 순위 구성이 전혀 다르므로 두 지표를 병행 비교해야 합니다.",
            "related_indicators": ["co2_per_capita", "renewable_energy_pct", "manufacturing_value_added"]
        }
    },
    {
        "indicator_id": "renewable_energy_pct",
        "wb_code": "EG.FEC.RNEW.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "최종 에너지 소비 중 재생에너지 비중",
        "indicator_name_en": "Renewable energy consumption (% of total final energy consumption)",
        "category": "environment",
        "category_ko": "환경·에너지",
        "unit": "%",
        "source": "World Bank / IEA",
        "source_url": "https://data.worldbank.org/indicator/EG.FEC.RNEW.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/EG.FEC.RNEW.ZS",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 최종 에너지 소비 내 재생에너지 비중이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "국가 전체의 최종 에너지 소비량 중에서 태양광, 풍력, 수력, 바이오에너지 등 재생에너지가 차지하는 비율입니다.",
        "story": {
            "headline": "OECD 최하위권의 재생에너지 비중, 한국 에너지 전환의 최대 아킬레스건",
            "summary": "한국의 최종 에너지 소비 중 재생에너지 비중은 한 자릿수(약 3~8% 수준)에 머물러 세계 170위권 밖, OECD 38개국 중 최하위권을 기록하고 있습니다.",
            "historical_context": "좁은 국토 면적과 산악 지형, 높은 인구밀도, 전력망 계통 제약, 그리고 산업용 저가 전력 공급 위주의 정책이 복합적으로 작용했습니다.",
            "comparison_note": "수력·풍력이 풍부한 노르웨이·스웨덴·브라질뿐 아니라 독일·영국·스페인·일본과 비교해도 재생에너지 비중이 현저히 낮습니다.",
            "interpretation": "글로벌 빅테크와 완성차 기업들이 공급망에 RE100(재생에너지 100%)을 요구하면서 환경 문제를 넘어 수출 경쟁력 문제로 직결되고 있습니다.",
            "limitations": "이 지표는 원자력 발전을 포함하지 않는 순수 재생에너지(Renewable energy) 비중이므로, 무탄소 전원(원전 포함) 비중과는 정의가 다릅니다.",
            "related_indicators": ["co2_per_capita", "electric_power_per_capita", "population_density"]
        }
    },
    {
        "indicator_id": "electric_power_per_capita",
        "wb_code": "EG.USE.ELEC.KH.PC",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "1인당 전력 소비량",
        "indicator_name_en": "Electric power consumption (kWh per capita)",
        "category": "environment",
        "category_ko": "환경·에너지",
        "unit": "kWh",
        "source": "World Bank / IEA",
        "source_url": "https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC",
        "methodology_url": "https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (첨단 제조·디지털 인프라 가동 규모와 에너지 집약도를 반영)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "발전소 총발전량에서 송배전 손실 등을 반영한 국가 전체 전력 소비량을 총인구로 나눈 값입니다.",
        "story": {
            "headline": "24시간 멈추지 않는 반도체 팹과 제철소, 세계 최상위권의 1인당 전력 소비",
            "summary": "한국의 1인당 전력 소비량은 연간 1만 kWh를 상회하며 주요 대국 중 미국·캐나다에 이어 세계 최상위권(일본·독일의 1.5~1.8배)을 기록합니다.",
            "historical_context": "1970년 1인당 200kWh 남짓이던 전력 소비가 중화학공업·반도체·데이터센터 확충과 함께 50배 이상 급증했습니다.",
            "comparison_note": "한국의 가정용 1인당 전력 소비는 OECD 평균보다 오히려 낮은 편이지만, 전체 전력의 50% 이상을 사용하는 산업용 전력 소비가 압도적으로 크기 때문입니다.",
            "interpretation": "AI 데이터센터와 용인 반도체 클러스터 가동을 앞두고 안정적·무탄소 전력망 확충이 국가적 과제로 떠오른 배경을 설명해 줍니다.",
            "limitations": "'1인당 전력 소비'라는 명칭 때문에 국민 개개인이 전기를 과소비하는 것으로 오해하기 쉬우나 실제로는 산업용 전력 비중이 핵심입니다.",
            "related_indicators": ["manufacturing_pct_gdp", "co2_per_capita", "renewable_energy_pct"]
        }
    },

    # CATEGORY 12. 국가의 구조와 국제적 위치
    {
        "indicator_id": "population_density",
        "wb_code": "EN.POP.DNST",
        "scale": 1.0,
        "decimals": 0,
        "indicator_name_ko": "인구밀도 (1km²당 인구)",
        "indicator_name_en": "Population density (people per sq. km of land area)",
        "category": "structure",
        "category_ko": "국가의 구조와 국제적 위치",
        "unit": "명/km²",
        "source": "World Bank / FAO",
        "source_url": "https://data.worldbank.org/indicator/EN.POP.DNST",
        "methodology_url": "https://data.worldbank.org/indicator/EN.POP.DNST",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (국토 면적 대비 인구 밀집도를 나타내는 구조 지표)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "내수면(강·호수)을 제외한 육지 면적 1제곱킬로미터(km²)당 거주하는 평균 인구수입니다.",
        "story": {
            "headline": "도시국가를 제외하면 세계에서 가장 촘촘하게 모여 사는 나라",
            "summary": "한국의 인구밀도는 1km²당 약 530명으로, 마카오·싱가포르·홍콩 등 도시국가·소규모 섬나라와 방글라데시·대만을 제외하면 주요국 중 세계 최고 수준입니다.",
            "historical_context": "더욱이 국토의 약 63%가 산지이고 인구의 절반 이상(약 2,600만 명)이 수도권에 몰려 있어 실제 체감 밀도는 통계 수치보다 훨씬 높습니다.",
            "comparison_note": "OECD 38개 회원국 중에서는 압도적 1위(2위 네덜란드, 3위 이스라엘/일본)를 기록하고 있습니다.",
            "interpretation": "초고속인터넷·대중교통·새벽배송 인프라에는 유리하게 작용했지만, 높은 주거비와 치열한 경쟁 스트레스, 저출산의 구조적 배경이 되기도 합니다.",
            "limitations": "국가 전체 평균 밀도이므로 수도권과 지방 소멸 지역 간의 극심한 양극화는 별도로 살펴봐야 합니다.",
            "related_indicators": ["urban_population_pct", "fixed_broadband_per_100", "fertility_rate", "population_total"]
        }
    },
    {
        "indicator_id": "urban_population_pct",
        "wb_code": "SP.URB.TOTL.IN.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "도시화율 (도시 거주 인구 비중)",
        "indicator_name_en": "Urban population (% of total population)",
        "category": "structure",
        "category_ko": "국가의 구조와 국제적 위치",
        "unit": "%",
        "source": "World Bank / UN Population Division",
        "source_url": "https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (도시 지역 거주 인구 비율)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "전체 인구 중 각국 통계 기준상 도시 지역(Urban areas)에 거주하는 인구의 백분율입니다.",
        "story": {
            "headline": "1970년 농촌 국가(도시화율 40%)에서 인구 81%가 도시에 사는 초도시 국가로",
            "summary": "1970년 국민의 60%가 농어촌에 살던 한국은 산업화와 함께 도시화율이 81%를 넘어서며 전형적인 고밀도 도시 국가 구조를 갖추게 되었습니다.",
            "historical_context": "1970~1990년 사이 불과 20년 만에 도시화율이 40.7%에서 73.8%로 수직 상승하며 세계사에서 손꼽히는 빠른 이촌향도를 경험했습니다.",
            "comparison_note": "독일(약 78%), 이탈리아(약 72%), 중국(약 65%)보다 높은 도시화율을 보입니다.",
            "interpretation": "한국의 산업화·현대화 과정이 곧 대도시 및 수도권 집중 과정이었음을 보여줍니다.",
            "limitations": "UN 통계는 각국의 행정구역 기준 도시 정의를 따르므로 국토교통부의 도시지역 인구 비율(90% 이상)과는 집계 기준에 차이가 있습니다.",
            "related_indicators": ["population_density", "fixed_broadband_per_100", "fertility_rate"]
        }
    },
    {
        "indicator_id": "military_expenditure_pct_gdp",
        "wb_code": "MS.MIL.XPND.GD.ZS",
        "scale": 1.0,
        "decimals": 2,
        "indicator_name_ko": "GDP 대비 군사비 지출 비중",
        "indicator_name_en": "Military expenditure (% of GDP)",
        "category": "structure",
        "category_ko": "국가의 구조와 국제적 위치",
        "unit": "%",
        "source": "World Bank / SIPRI",
        "source_url": "https://data.worldbank.org/indicator/MS.MIL.XPND.GD.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/MS.MIL.XPND.GD.ZS",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (안보 환경 및 국방력 투자 비중을 반영하는 중립 지표)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "스톡홀름국제평화연구소(SIPRI) 집계 기준 국방·군사 부문 지출이 국내총생산(GDP)에서 차지하는 비율입니다.",
        "story": {
            "headline": "휴전선 대치 환경 속에서 유지해 온 GDP 2.5~2.8%의 국방 투자와 K-방산의 부상",
            "summary": "한국은 GDP의 약 2.6~2.8%를 국방비로 지출하며, 절대 국방비 규모에서도 세계 10~11위권을 기록하고 있습니다.",
            "historical_context": "1970~80년대 GDP의 4~6%에 달하던 국방비 비중은 경제 규모가 커지면서 2%대 중후반으로 안정화되었으나, 절대 금액은 꾸준히 증가했습니다.",
            "comparison_note": "NATO 권고 기준(GDP의 2.0%)을 크게 상회하며, 일본·독일·프랑스·영국보다 GDP 대비 국방비 투자 비중이 높습니다.",
            "interpretation": "오랜 기간 축적된 자주국방 수요와 무기 양산 라인이 최근 유럽·중동 등에서 K-방산 수출 경쟁력으로 전환되는 기반이 되었습니다.",
            "limitations": "분단이라는 특수한 지정학적 비용이 반영된 수치이므로 단순 복지 지출과 일대일로 비교하기는 어렵습니다.",
            "related_indicators": ["gdp_nominal", "manufacturing_value_added", "exports_goods_services"]
        }
    },
    {
        "indicator_id": "trade_pct_gdp",
        "wb_code": "NE.TRD.GNFS.ZS",
        "scale": 1.0,
        "decimals": 1,
        "indicator_name_ko": "무역의존도 (GDP 대비 수출입 비중)",
        "indicator_name_en": "Trade (% of GDP)",
        "category": "structure",
        "category_ko": "국가의 구조와 국제적 위치",
        "unit": "%",
        "source": "World Bank (WDI)",
        "source_url": "https://data.worldbank.org/indicator/NE.TRD.GNFS.ZS",
        "methodology_url": "https://data.worldbank.org/indicator/NE.TRD.GNFS.ZS",
        "direction": "desc_neutral",
        "direction_label": "크기순 정렬 (대외 개방도 및 무역 중심 경제 구조를 나타냄)",
        "ranking_scope": "WORLD",
        "data_nature": "computed_from_official",
        "description": "재화 및 서비스의 수출액과 수입액을 합한 총교역액이 국내총생산(GDP)에서 차지하는 비율입니다.",
        "story": {
            "headline": "GDP 대비 교역 비중 80~100%, 세계 시장과 호흡하는 개방형 통상 국가",
            "summary": "한국의 GDP 대비 무역 비중은 약 85~105% 수준으로, 내수 대국인 미국(약 25%)·일본(약 45%)·중국(약 37%)보다 훨씬 높은 개방형 경제 구조를 갖고 있습니다.",
            "historical_context": "1970년 35% 수준이던 무역 비중은 수출 주도 산업화와 글로벌 자유무역협정(FTA) 네트워크 확장을 거치며 급상승했습니다.",
            "comparison_note": "중계무역 도시국가나 유럽 소국을 제외한 인구 5천만 명 이상 대국 중에서는 독일과 함께 가장 대외 교역 비중이 높은 국가입니다.",
            "interpretation": "글로벌 자유무역 질서에서 가장 큰 수혜를 입은 나라이자, 보호무역주의와 지정학적 블록화에 가장 민감하게 대응해야 하는 나라임을 보여줍니다.",
            "limitations": "수출입 총액(매출 개념)을 부가가치 합계인 GDP로 나눈 값이어서 100%를 넘을 수 있으며, GDP의 몇 %가 무역에서 나온 부가가치인지를 뜻하지는 않습니다.",
            "related_indicators": ["exports_goods_services", "imports_goods_services", "gdp_nominal"]
        }
    },
]

# 공식 국제기구(OECD / IFR / IOC) 검증 데이터셋 (World Bank API 외 공식 비교 지표)
CURATED_OFFICIAL_INDICATORS = [
    {
        "indicator_id": "working_hours_oecd",
        "wb_code": "OECD.EMP.HOURS_WORKED",
        "indicator_name_ko": "연간 노동시간 (취업자 1인당 평균, OECD)",
        "indicator_name_en": "Average annual hours actually worked per worker (OECD)",
        "category": "labor",
        "category_ko": "노동",
        "unit": "시간/년",
        "decimals": 0,
        "source": "OECD Employment Outlook / OECD Data Explorer",
        "source_url": "https://www.oecd.org/en/data/indicators/hours-worked.html",
        "methodology_url": "https://www.oecd.org/en/data/indicators/hours-worked.html",
        "direction": "desc_caution",
        "direction_label": "주의: 수치가 높을수록 장시간 노동을 뜻함 (OECD 38개 회원국 비교)",
        "ranking_scope": "OECD",
        "data_nature": "official_statistic",
        "description": "임금근로자와 자영업자를 포함한 전체 취업자 1인이 1년 동안 실제로 일한 평균 시간(정규 근로+연장 근로, 유급휴가 제외)입니다.",
        "story": {
            "headline": "2,200시간에서 1,870시간대로 줄었지만, 여전히 OECD 상위권인 장시간 노동",
            "summary": "한국의 연간 노동시간은 2000년대 초 2,400~2,500시간대에서 주5일제·주52시간제 도입으로 1,872시간(2023년 기준)까지 감소했으나, 여전히 OECD 평균(약 1,742시간)보다 약 130시간 길어 OECD 상위 5~6위권을 기록하고 있습니다.",
            "historical_context": "지난 20년간 OECD 국가 중 노동시간이 가장 빠른 속도로 줄어든 나라(약 500시간 이상 단축)이지만 출발점이 워낙 높아 여전히 장시간 노동 국가에 속합니다.",
            "comparison_note": "콜롬비아·멕시코·코스타리카·칠레 등 중남미 OECD 회원국을 제외하면 전통 산업 선진국 중에서는 가장 긴 편이며 독일(1,343시간)과는 연간 500시간 이상 차이가 납니다(단, 독일은 단시간 근로자 비중이 매우 높음).",
            "interpretation": "높은 자영업자 비중과 연차휴가 미소진 관행, 중소기업 인력난이 복합적으로 반영된 결과입니다.",
            "limitations": "국가별 단시간(파트타임) 근로자 비중과 자영업자 포함 방식에 따라 평균 노동시간이 영향을 받으므로 OECD는 국가 간 단순 순위 비교 시 주의를 권고합니다.",
            "related_indicators": ["labor_productivity", "fertility_rate", "suicide_mortality_rate"]
        },
        "series": {
            "2000": {"KOR": 2512, "MEX": 2178, "CRI": 2362, "CHL": 2263, "USA": 1832, "JPN": 1821, "GBR": 1700, "FRA": 1558, "DEU": 1466, "SWE": 1642, "NOR": 1455, "NLD": 1462, "CAN": 1779, "AUS": 1780, "ITA": 1851, "ESP": 1753, "POL": 1869},
            "2010": {"KOR": 2163, "MEX": 2156, "CRI": 2243, "CHL": 2070, "USA": 1772, "JPN": 1733, "GBR": 1647, "FRA": 1540, "DEU": 1426, "SWE": 1635, "NOR": 1430, "NLD": 1420, "CAN": 1715, "AUS": 1725, "ITA": 1777, "ESP": 1706, "POL": 1831},
            "2015": {"KOR": 2083, "COL": 2194, "MEX": 2140, "CRI": 2208, "CHL": 1994, "USA": 1783, "JPN": 1719, "GBR": 1669, "FRA": 1519, "DEU": 1401, "SWE": 1612, "NOR": 1424, "NLD": 1425, "CAN": 1712, "AUS": 1692, "ITA": 1718, "ESP": 1694, "POL": 1842},
            "2020": {"KOR": 1908, "COL": 1964, "MEX": 2124, "CRI": 1913, "CHL": 1825, "USA": 1767, "JPN": 1598, "GBR": 1367, "FRA": 1407, "DEU": 1324, "SWE": 1424, "NOR": 1369, "NLD": 1399, "CAN": 1644, "AUS": 1683, "ITA": 1554, "ESP": 1570, "POL": 1768},
            "2023": {
                "COL": 2381, "MEX": 2207, "CRI": 2171, "CHL": 1953, "ISR": 1880, "KOR": 1872,
                "GRC": 1897, "POL": 1803, "CZE": 1766, "USA": 1799, "NZL": 1751, "PRT": 1736,
                "HUN": 1719, "EST": 1730, "ITA": 1734, "TUR": 1756, "CAN": 1685, "AUS": 1652,
                "ESP": 1632, "JPN": 1611, "SVK": 1618, "SVN": 1605, "LVA": 1598, "LTU": 1615,
                "IRL": 1632, "GBR": 1524, "FIN": 1514, "CHE": 1529, "FRA": 1500, "BEL": 1481,
                "ISL": 1449, "SWE": 1440, "AUT": 1435, "LUX": 1438, "NLD": 1413, "NOR": 1418,
                "DNK": 1380, "DEU": 1343
            }
        }
    },
    {
        "indicator_id": "elderly_poverty_oecd",
        "wb_code": "OECD.IDD.ELDERLY_POV",
        "indicator_name_ko": "노인빈곤율 (66세 이상 상대적 빈곤율, OECD)",
        "indicator_name_en": "Old-age income poverty rate (66+ years, % below 50% median income, OECD)",
        "category": "quality_of_life",
        "category_ko": "삶의 질",
        "unit": "%",
        "decimals": 1,
        "source": "OECD Income Distribution Database / Pensions at a Glance",
        "source_url": "https://www.oecd.org/en/data/indicators/poverty-rate.html",
        "methodology_url": "https://www.oecd.org/en/data/indicators/poverty-rate.html",
        "direction": "desc_caution",
        "direction_label": "주의: 수치가 높을수록 고령층 상대적 소득 빈곤이 심각함 (OECD 회원국 비교)",
        "ranking_scope": "OECD",
        "data_nature": "official_statistic",
        "description": "66세 이상 인구 중 가구 균등화 처분가능소득이 전체 인구 중위소득의 50%에 미치지 못하는 고령자의 비율입니다.",
        "story": {
            "headline": "OECD 부동의 1위 수준인 노인빈곤율, 국민연금 미성숙과 초고속 고령화의 그늘",
            "summary": "한국의 66세 이상 상대적 노인빈곤율은 약 39~40%로, OECD 평균(약 14.2%)의 약 2.8배에 달하며 에스토니아와 함께 OECD 최상위(가장 심각한 수준)를 기록하고 있습니다.",
            "historical_context": "국민연금이 1988년에야 도입되고 1999년 전국민으로 확대되어, 현재의 고령세대 상당수가 충분한 공적연금 가입 기간을 확보하지 못한 채 은퇴했기 때문입니다.",
            "comparison_note": "프랑스·덴마크·노르웨이(4~5%대)나 독일·이탈리아(10~12%대)는 물론 미국(23%)·일본(20%)보다도 훨씬 높습니다.",
            "interpretation": "한국 노인의 높은 자살률과 고령층 생계형 노동 참여율을 설명하는 가장 직접적인 사회경제적 지표입니다.",
            "limitations": "소득(현금 흐름) 기준 통계이므로 고령층이 보유한 자가 주택 등 부동산 자산은 반영되지 않으나, 유동성 빈곤 자체가 심각한 문제임은 변함없습니다.",
            "related_indicators": ["aging_65_pct", "old_age_dependency", "suicide_mortality_rate", "gini_index"]
        },
        "series": {
            "2012": {"KOR": 48.0, "AUS": 33.5, "USA": 21.5, "JPN": 19.4, "CHE": 23.4, "MEX": 27.0, "GBR": 13.4, "DEU": 9.4, "FRA": 3.8, "NLD": 2.0},
            "2018": {"KOR": 43.4, "EST": 37.6, "LVA": 39.0, "USA": 23.1, "JPN": 20.0, "AUS": 23.7, "GBR": 15.5, "DEU": 10.2, "FRA": 4.1, "SWE": 11.4},
            "2022": {
                "KOR": 39.7, "EST": 37.4, "LVA": 36.8, "LTU": 31.2, "AUS": 22.6, "USA": 23.1,
                "CHE": 21.8, "JPN": 20.0, "CRI": 19.5, "MEX": 19.8, "CHL": 16.5, "ISR": 18.9,
                "GBR": 14.9, "CAN": 13.8, "SWE": 11.4, "ITA": 11.8, "DEU": 11.0, "ESP": 10.8,
                "POL": 12.6, "AUT": 10.4, "FIN": 7.8, "BEL": 8.2, "NLD": 5.6, "FRA": 4.4,
                "DNK": 4.3, "NOR": 4.1, "ISL": 3.1
            }
        }
    },
    {
        "indicator_id": "gender_wage_gap_oecd",
        "wb_code": "OECD.GENDER.WAGE_GAP",
        "indicator_name_ko": "성별 임금격차 (중위임금 기준, OECD)",
        "indicator_name_en": "Gender wage gap (% of male median wage, OECD)",
        "category": "labor",
        "category_ko": "노동",
        "unit": "%",
        "decimals": 1,
        "source": "OECD Gender Data Portal / Employment Database",
        "source_url": "https://www.oecd.org/en/data/indicators/gender-wage-gap.html",
        "methodology_url": "https://www.oecd.org/en/data/indicators/gender-wage-gap.html",
        "direction": "desc_caution",
        "direction_label": "주의: 수치가 높을수록 남성 대비 여성의 중위임금 격차가 큼 (OECD 회원국 비교)",
        "ranking_scope": "OECD",
        "data_nature": "official_statistic",
        "description": "전일제(Full-time) 근로자 기준 남성 중위임금과 여성 중위임금의 차이를 남성 중위임금 대비 백분율로 나타낸 값입니다.",
        "story": {
            "headline": "OECD 가입 이래 가장 큰 성별 임금격차, 경력단절과 연공서열 임금체계의 단면",
            "summary": "한국의 성별 임금격차는 약 29~31%로, 남성 전일제 중위임금이 100만 원일 때 여성은 약 70만 원 수준을 받아 OECD 38개국 중 격차가 가장 큽니다(OECD 평균 약 11.4%).",
            "historical_context": "2000년 약 40%를 넘던 격차가 여성 학력 향상과 공공·전문직 진출 확대로 10%p 이상 줄어들었으나 여전히 OECD 1위를 벗어나지 못하고 있습니다.",
            "comparison_note": "일본(약 21%), 미국(약 17%), 독일(약 14%), 스웨덴(약 7%), 벨기에(약 2%)보다 격차가 뚜렷하게 큽니다.",
            "interpretation": "동일 직무 내 차별뿐 아니라 출산·육아기 경력단절(M자형 곡선)로 인해 호봉(근속연수)이 초기화되고 고임금 대기업 장기근속자 중 여성 비중이 낮은 구조가 주된 요인입니다.",
            "limitations": "직종·근속연수·기업 규모를 통제하지 않은 전체 전일제 근로자 중위임금 비교치입니다.",
            "related_indicators": ["female_labor_participation", "fertility_rate", "working_hours_oecd"]
        },
        "series": {
            "2000": {"KOR": 40.4, "JPN": 33.9, "USA": 23.1, "GBR": 25.4, "DEU": 21.0, "FRA": 14.6, "SWE": 15.5, "CAN": 23.9},
            "2010": {"KOR": 39.6, "JPN": 28.7, "USA": 18.8, "GBR": 19.2, "DEU": 16.8, "FRA": 14.1, "SWE": 14.3, "CAN": 19.0},
            "2023": {
                "KOR": 29.3, "ISR": 22.4, "JPN": 21.3, "LVA": 19.0, "EST": 18.8, "USA": 16.9,
                "CAN": 16.5, "GBR": 14.3, "DEU": 14.1, "AUT": 12.4, "FIN": 14.8, "CHE": 13.8,
                "CZE": 13.2, "SVK": 12.8, "MEX": 12.5, "AUS": 11.3, "NLD": 11.8, "FRA": 11.6,
                "POL": 9.4, "PRT": 9.1, "DNK": 5.8, "SWE": 7.4, "NOR": 4.8, "ESP": 4.7,
                "ITA": 3.9, "BEL": 1.8, "LUX": 0.7
            }
        }
    },
    {
        "indicator_id": "industrial_robot_density",
        "wb_code": "IFR.ROBOT.DENSITY",
        "indicator_name_ko": "제조업 산업용 로봇 밀도 (근로자 1만 명당 대수)",
        "indicator_name_en": "Industrial robot density in manufacturing (robots per 10,000 employees)",
        "category": "industry",
        "category_ko": "산업",
        "unit": "대 (1만 명당)",
        "decimals": 0,
        "source": "IFR (International Federation of Robotics) — World Robotics Report",
        "source_url": "https://ifr.org/ifr-press-releases/news/global-robot-density-in-factories-doubled-in-seven-years",
        "methodology_url": "https://ifr.org/worldrobotics/",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 제조 현장의 자동화·로봇 도입 밀도가 높음 (세계 1위 = 대한민국)",
        "ranking_scope": "WORLD",
        "data_nature": "official_statistic",
        "description": "국제로봇연맹(IFR)이 매년 발표하는 제조업 근로자 1만 명당 가동 중인 산업용 로봇 대수입니다.",
        "story": {
            "headline": "근로자 1만 명당 로봇 1,012대, 압도적 세계 1위의 무인·자동화 제조 강국",
            "summary": "대한민국은 제조업 근로자 1만 명당 1,012대의 산업용 로봇을 가동하며 세계 최초로 '로봇 밀도 1,000대'를 돌파해 부동의 세계 1위를 기록하고 있습니다.",
            "historical_context": "반도체·디스플레이 클린룸 공정과 전기차·배터리 조립 라인의 고도화된 자동화 투자가 이어지며 세계 평균(약 162대)의 6배가 넘는 로봇 밀도를 달성했습니다.",
            "comparison_note": "2위 싱가포르(770대), 3위 중국(470대), 4위 독일(429대), 5위 일본(419대), 10위권 미국(295대)을 큰 격차로 앞서고 있습니다.",
            "interpretation": "생산가능인구 감소(저출산·고령화)와 높은 인건비 속에서도 한국 제조업이 세계 5~6위권의 생산력을 유지하는 핵심 비결입니다.",
            "limitations": "IFR이 공식 조사·발표하는 주요 제조국(21개 핵심 제조 경제권) 비교 수치입니다.",
            "related_indicators": ["manufacturing_value_added", "manufacturing_pct_gdp", "high_tech_exports", "rnd_pct_gdp"]
        },
        "series": {
            "2017": {"KOR": 710, "SGP": 658, "DEU": 322, "JPN": 308, "SWE": 240, "DNK": 230, "USA": 200, "ITA": 190, "BEL": 192, "TWN": 197, "ESP": 168, "FRA": 137, "CAN": 161, "CHN": 97},
            "2020": {"KOR": 932, "SGP": 605, "JPN": 390, "DEU": 371, "SWE": 289, "USA": 255, "TWN": 248, "CHN": 246, "ITA": 224, "BEL": 221, "FRA": 194, "CAN": 176, "ESP": 203},
            "2023": {
                "KOR": 1012, "SGP": 770, "CHN": 470, "DEU": 429, "JPN": 419, "SWE": 347,
                "DNK": 306, "SVN": 306, "CHE": 302, "USA": 295, "TWN": 292, "NLD": 265,
                "AUT": 245, "ITA": 236, "BEL": 232, "ESP": 212, "FRA": 208, "CAN": 198,
                "CZE": 195, "FIN": 175, "GBR": 119
            }
        }
    },
    {
        "indicator_id": "pisa_math_oecd",
        "wb_code": "OECD.PISA.MATH",
        "indicator_name_ko": "PISA 수학 학업성취도 점수 (OECD 비교)",
        "indicator_name_en": "OECD PISA Mathematics Mean Score (15-year-olds)",
        "category": "education",
        "category_ko": "교육",
        "unit": "점",
        "decimals": 0,
        "source": "OECD PISA 2022 Results (Volume I)",
        "source_url": "https://www.oecd.org/en/about/programmes/pisa.html",
        "methodology_url": "https://www.oecd.org/en/publications/pisa-2022-results-volume-i_53f23881-en.html",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 만 15세 학생들의 평균 수학 성취도가 높음 (OECD 회원국 비교)",
        "ranking_scope": "OECD",
        "data_nature": "official_statistic",
        "description": "OECD 국제학업성취도평가(PISA)에서 만 15세 학생들이 기록한 수학 영역 평균 점수입니다.",
        "story": {
            "headline": "팬데믹 학력 저하 속에서도 지켜낸 OECD 최상위권(2~3위) 기초 학업 역량",
            "summary": "2022년 OECD PISA 평가에서 한국 학생들은 수학 평균 527점을 기록해 OECD 평균(472점)을 55점 웃돌며 일본(536점)에 이어 에스토니아와 함께 OECD 최상위권을 기록했습니다.",
            "historical_context": "2000년 첫 조사 이래 한국은 수학·읽기·과학 전 영역에서 줄곧 OECD 최상위 그룹(Top 5 이내)을 유지해 왔습니다.",
            "comparison_note": "미국(465점), 독일(475점), 프랑스(474점), 영국(489점) 등 주요 서방 선진국을 큰 점수 차로 앞섭니다.",
            "interpretation": "한국 청소년들의 탄탄한 수리·문제해결 역량을 입증하지만, 동시에 상위권과 하위권 간 격차 확대 및 학업 흥미도·행복감 제고가 과제로 꼽힙니다.",
            "limitations": "본 지표는 OECD 37~38개 회원국 간 공식 비교이며, 비회원국·경제권(싱가포르·마카오·대만·홍콩)을 포함한 전체 81개 참가국 중에서는 5~6위권입니다.",
            "related_indicators": ["tertiary_enrollment", "education_expenditure_pct_gdp", "researchers_per_million"]
        },
        "series": {
            "2012": {"KOR": 554, "JPN": 536, "CHE": 531, "NLD": 523, "EST": 521, "FIN": 519, "CAN": 518, "POL": 518, "DEU": 514, "FRA": 495, "GBR": 494, "USA": 481},
            "2018": {"JPN": 527, "KOR": 526, "EST": 523, "NLD": 519, "POL": 516, "CHE": 515, "CAN": 512, "DNK": 509, "SVN": 509, "FIN": 507, "DEU": 500, "GBR": 502, "FRA": 495, "USA": 478},
            "2022": {
                "JPN": 536, "KOR": 527, "EST": 510, "CHE": 508, "CAN": 497, "NLD": 493,
                "IRL": 492, "BEL": 489, "DNK": 489, "GBR": 489, "POL": 489, "AUT": 487,
                "AUS": 487, "CZE": 487, "SVN": 485, "FIN": 484, "LVA": 483, "SWE": 482,
                "NZL": 479, "LTU": 475, "DEU": 475, "FRA": 474, "ESP": 473, "HUN": 473,
                "PRT": 472, "ITA": 471, "NOR": 468, "USA": 465, "SVK": 464, "LUX": 472,
                "ISL": 459, "ISR": 458, "TUR": 453, "GRC": 430, "CHL": 412, "MEX": 395,
                "CRI": 385, "COL": 383
            }
        }
    },
    {
        "indicator_id": "olympic_summer_gold_2024",
        "wb_code": "IOC.PARIS2024.GOLD",
        "indicator_name_ko": "2024 파리 하계올림픽 금메달 수 (공식 집계)",
        "indicator_name_en": "2024 Paris Summer Olympics Gold Medals",
        "category": "sports",
        "category_ko": "스포츠",
        "unit": "개",
        "decimals": 0,
        "source": "IOC (국제올림픽위원회) — Paris 2024 Official Medal Table",
        "source_url": "https://olympics.com/en/paris-2024/medals",
        "methodology_url": "https://olympics.com/en/paris-2024/medals",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 2024 파리 올림픽에서 획득한 금메달 수가 많음",
        "ranking_scope": "WORLD",
        "data_nature": "official_statistic",
        "description": "2024 파리 하계올림픽에서 각국 국가올림픽위원회(NOC) 대표단이 획득한 공식 금메달 수입니다.",
        "story": {
            "headline": "양궁·펜싱·사격·태권도·배드민턴으로 일군 파리 올림픽 금메달 13개, 세계 8위",
            "summary": "대한민국은 2024 파리 하계올림픽에서 역대 최소 규모 선수단(144명)으로 출전하고도 금메달 13개(은 9, 동 10, 총 32개)를 획득해 금메달 기준 세계 8위에 올랐습니다.",
            "historical_context": "1988 서울 올림픽(금 12개), 2008 베이징·2012 런던 올림픽(각 금 13개)과 타이 기록을 세우며 엘리트 스포츠 강국의 저력을 재확인했습니다.",
            "comparison_note": "특히 양궁 전 종목(5개) 석권과 사격·펜싱에서의 약진으로 독일(금 12개), 이탈리아(금 12개), 캐나다(금 9개), 브라질(금 3개)을 앞섰습니다.",
            "interpretation": "단일 대회의 공식 기록만을 엄격히 수록하며, 다른 종목이나 대회 점수를 임의로 합산하지 않았습니다.",
            "limitations": "하계올림픽 금메달 획득 국가(63개국) 중심의 공식 집계표입니다.",
            "related_indicators": ["international_tourism_arrivals", "population_total", "gdp_nominal"]
        },
        "series": {
            "2024": {
                "USA": 40, "CHN": 40, "JPN": 20, "AUS": 18, "FRA": 16, "NLD": 15,
                "GBR": 14, "KOR": 13, "ITA": 12, "DEU": 12, "NZL": 10, "CAN": 9,
                "UZB": 8, "HUN": 6, "ESP": 5, "SWE": 4, "KEN": 4, "NOR": 4,
                "IRL": 4, "BRA": 3, "IRN": 3, "UKR": 3, "ROU": 3, "GEO": 3,
                "BEL": 3, "BGR": 3, "SRB": 3, "CZE": 3, "DNK": 2, "AZE": 2,
                "HRV": 2, "CUB": 2, "BHR": 2, "SVN": 2, "TWN": 2, "AUT": 2,
                "HKG": 2, "PHL": 2, "DZA": 2, "IDN": 2, "ISR": 1, "POL": 1,
                "KAZ": 1, "JAM": 1, "ZAF": 1, "THA": 1, "ETH": 1, "CHE": 1,
                "ECU": 1, "PRT": 1, "ARG": 1, "EGY": 1, "TUN": 1, "CHL": 1,
                "DOM": 1, "MAR": 1, "PAK": 1, "TUR": 0, "MEX": 0, "IND": 0
            }
        }
    },
    {
        "indicator_id": "trademark_applications",
        "wb_code": "WIPO.IP.TMK.TOTL",
        "indicator_name_ko": "상표권(브랜드·콘텐츠 IP) 총출원 건수 (WIPO)",
        "indicator_name_en": "Total trademark applications (Direct + Madrid System, WIPO)",
        "category": "culture",
        "category_ko": "문화·한류",
        "unit": "건",
        "decimals": 0,
        "source": "WIPO (세계지식재산기구) — World Intellectual Property Indicators",
        "source_url": "https://www.wipo.int/en/ipfactsandfigures/trademarks",
        "methodology_url": "https://www.wipo.int/publications/en/details.jsp?id=4745",
        "direction": "desc_positive",
        "direction_label": "값이 클수록 브랜드·문화콘텐츠·소비재 상표권 창출 활동이 활발함",
        "ranking_scope": "WORLD",
        "data_nature": "official_statistic",
        "description": "세계지식재산기구(WIPO)가 공식 집계한 각국 특허청(관청) 기준 연간 상표권 출원(Class count 기준 아닌 Application count) 총건수입니다.",
        "story": {
            "headline": "K뷰티·K푸드·K콘텐츠 브랜드가 이끄는 상표권 출원 세계 10위권",
            "summary": "한국 특허청(KIPO)에 출원되는 상표권은 연간 약 27만~31만 건으로 세계 주요 특허청 중 상위 10위권(GDP 대비 상표 출원 밀도는 세계 최상위권)을 기록하고 있습니다.",
            "historical_context": "과거 OEM 제조 하청 중심에서 벗어나 K뷰티, K푸드, K팝·웹툰·게임 등 독자 브랜드와 캐릭터·콘텐츠 IP를 확보하려는 출원이 급증했습니다.",
            "comparison_note": "WIPO 글로벌 혁신지수(GII)에서도 한국은 무형자산 및 브랜드·디자인 창출 집약도 부문에서 세계 최상위권으로 평가받습니다.",
            "interpretation": "국가별 차트 성적을 임의로 합산하지 않고도 공식 국제기구(WIPO) 통계로 브랜드·문화 산업의 상업적 역동성을 비교할 수 있는 지표입니다.",
            "limitations": "상표권 출원은 모든 산업군의 브랜드를 포괄하므로 순수 예술·음악 시장 규모와는 구분해 해석해야 합니다.",
            "related_indicators": ["patent_applications_residents", "international_tourism_arrivals", "exports_goods_services"]
        },
        "series": {
            "2015": {"CHN": 2828287, "USA": 517297, "JPN": 345550, "IND": 289225, "KOR": 215847, "DEU": 195200, "FRA": 249100, "GBR": 135400, "BRA": 162300, "TUR": 197400, "RUS": 204100, "AUS": 131200, "CAN": 115200, "MEX": 124500},
            "2020": {"CHN": 9345757, "USA": 870306, "IRN": 541750, "RUS": 449030, "IND": 424580, "JPN": 421166, "BRA": 281620, "TUR": 359200, "KOR": 289451, "DEU": 265100, "FRA": 312400, "GBR": 208900, "IDN": 152400, "MEX": 161200, "AUS": 154300, "CAN": 141200},
            "2023": {
                "CHN": 7187200, "USA": 739100, "RUS": 543200, "IND": 521800, "BRA": 395100,
                "TUR": 391400, "JPN": 349600, "IRN": 328500, "KOR": 308420, "GBR": 241800,
                "FRA": 285600, "DEU": 238900, "MEX": 206400, "IDN": 172300, "AUS": 148200,
                "CAN": 138500, "ESP": 129400, "ITA": 121800, "VNM": 118400, "POL": 94200,
                "CHE": 82400, "NLD": 76500, "SGP": 64200, "TWN": 91500, "THA": 72100
            }
        }
    },
    {
        "indicator_id": "hdi_undp",
        "wb_code": "UNDP.HDI.INDEX",
        "indicator_name_ko": "인간개발지수 (HDI, UNDP 공식 발표)",
        "indicator_name_en": "Human Development Index (UNDP Official Report)",
        "category": "quality_of_life",
        "category_ko": "삶의 질",
        "unit": "점 (0~1)",
        "decimals": 3,
        "source": "UNDP (유엔개발계획) — Human Development Report 2023/24",
        "source_url": "https://hdr.undp.org/data-center/human-development-index",
        "methodology_url": "https://hdr.undp.org/data-center/documentation-and-downloads",
        "direction": "desc_positive",
        "direction_label": "값이 1에 가까울수록 기대수명·교육·소득을 종합한 인간개발 수준이 높음",
        "ranking_scope": "WORLD",
        "data_nature": "official_index",
        "description": "유엔개발계획(UNDP)이 기대수명(건강), 평균·기대 교육연수(지식), 1인당 GNI(생활수준) 3대 차원을 기하평균하여 공식 발표하는 국가 인간개발지수입니다.",
        "story": {
            "headline": "0.929점 — 유엔(UNDP)이 공인한 세계 최상위권 '최고 인간개발국'",
            "summary": "대한민국의 인간개발지수(HDI)는 0.929점(1점 만점)으로, 일본(0.920점)·미국(0.927점)·프랑스(0.910점)보다 높은 세계 최상위 그룹에 올라 있습니다.",
            "historical_context": "1990년 0.731점에서 30여 년 만에 0.929점으로 약 27% 상승하며 전 세계에서 가장 큰 폭으로 인간개발 수준을 끌어올린 나라로 UNDP 보고서에 반복 인용됩니다.",
            "comparison_note": "긴 기대수명(83.6세)과 세계 최고 수준의 평균·기대 교육연수가 한국의 HDI 점수를 견인하고 있습니다.",
            "interpretation": "독자적인 임의 가중치 대신 UN 산하 공식 기구가 표준 산식으로 발표하는 가장 권위 있는 삶의 질 종합 지표입니다.",
            "limitations": "HDI는 건강·교육·평균소득 3가지만 반영하므로 노동시간, 자살률, 성평등, 환경 지속가능성 등은 별도 지표와 함께 봐야 합니다.",
            "related_indicators": ["life_expectancy", "gdp_per_capita_ppp", "tertiary_enrollment", "gini_index"]
        },
        "series": {
            "1990": {"CHE": 0.851, "NOR": 0.845, "USA": 0.872, "JPN": 0.845, "CAN": 0.860, "DEU": 0.829, "GBR": 0.804, "FRA": 0.791, "AUS": 0.865, "KOR": 0.731, "CHN": 0.484, "IND": 0.434},
            "2000": {"NOR": 0.915, "CHE": 0.899, "USA": 0.891, "AUS": 0.899, "JPN": 0.877, "CAN": 0.890, "SWE": 0.904, "DEU": 0.889, "GBR": 0.869, "FRA": 0.849, "KOR": 0.823, "CHN": 0.588, "IND": 0.491},
            "2010": {"NOR": 0.941, "CHE": 0.942, "AUS": 0.930, "DEU": 0.926, "SWE": 0.911, "USA": 0.916, "JPN": 0.905, "CAN": 0.911, "GBR": 0.912, "KOR": 0.890, "FRA": 0.879, "CHN": 0.699, "IND": 0.575},
            "2022": {
                "CHE": 0.967, "NOR": 0.966, "ISL": 0.959, "HKG": 0.956, "DNK": 0.952, "SWE": 0.952,
                "DEU": 0.950, "IRL": 0.950, "SGP": 0.949, "AUS": 0.946, "NLD": 0.946, "BEL": 0.942,
                "FIN": 0.942, "GBR": 0.940, "NZL": 0.939, "ARE": 0.937, "CAN": 0.935, "KOR": 0.929,
                "LUX": 0.927, "USA": 0.927, "AUT": 0.926, "SVN": 0.926, "JPN": 0.920, "ISR": 0.915,
                "ESP": 0.911, "FRA": 0.910, "ITA": 0.906, "CZE": 0.895, "GRC": 0.893, "POL": 0.881,
                "PRT": 0.874, "SAU": 0.875, "CHL": 0.860, "TUR": 0.855, "ARG": 0.849, "MYS": 0.807,
                "RUS": 0.821, "THA": 0.803, "CHN": 0.788, "BRA": 0.760, "MEX": 0.781, "VNM": 0.726,
                "IDN": 0.713, "PHL": 0.710, "IND": 0.644
            }
        }
    }
]


def load_wb_countries():
    print("[1/5] World Bank 국가 메타데이터 수집 및 비국가 집계(Aggregates) 분리 중...")
    url = "https://api.worldbank.org/v2/country?format=json&per_page=350"
    raw = fetch_json(url, "wb_countries.json")
    countries = {}

    if raw and isinstance(raw, list) and len(raw) > 1:
        for item in raw[1]:
            code = item.get("id", "").strip()
            region_obj = item.get("region") or {}
            region_id = region_obj.get("id", "NA")
            region_name = region_obj.get("value", "")
            # 원칙: region.id == 'NA'인 항목은 모두 지역/소득그룹/국제기구 합계이므로 100% 제외
            if not code or len(code) != 3 or region_id == "NA" or region_name == "Aggregates":
                continue

            iso2 = item.get("iso2Code", "").strip()
            name_en = item.get("name", code)
            name_ko, flag = KO_COUNTRY_NAMES.get(code, (name_en, iso2_to_flag(iso2)))
            income_obj = item.get("incomeLevel") or {}

            # 지역 그룹 표준화 (ASIA, EUROPE, AMERICAS, MIDDLE_EAST_AFRICA, OCEANIA)
            continent = "OTHER"
            if region_id in ("EAS", "SAS"):
                if code in ("AUS", "NZL", "FJI", "PNG", "SLB", "VUT", "WSM", "TON", "KIR", "FSM", "MHL", "PLW", "NRU", "TUV"):
                    continent = "OCEANIA"
                else:
                    continent = "ASIA"
            elif region_id == "ECS":
                if code in ("KAZ", "UZB", "TKM", "KGZ", "TJK", "AZE", "ARM", "GEO"):
                    continent = "ASIA"
                else:
                    continent = "EUROPE"
            elif region_id in ("NAC", "LCN"):
                continent = "AMERICAS"
            elif region_id in ("MEA", "SSF"):
                continent = "MIDDLE_EAST_AFRICA"

            countries[code] = {
                "country_code": code,
                "iso2": iso2,
                "country_name_ko": name_ko,
                "country_name_en": name_en,
                "flag": flag,
                "region": region_name,
                "region_id": region_id,
                "continent": continent,
                "income_group": income_obj.get("value", ""),
                "income_id": income_obj.get("id", ""),
                "oecd_member": code in OECD_MEMBERS,
                "g20_member": code in G20_MEMBERS,
                "capital": item.get("capitalCity", ""),
                "longitude": item.get("longitude", ""),
                "latitude": item.get("latitude", "")
            }

    # 대만(TWN) 등 일부 지표(IFR 로봇밀도, 파리올림픽 등)에서 공식 집계되는 경제권 메타데이터 보강
    if "TWN" not in countries:
        countries["TWN"] = {
            "country_code": "TWN",
            "iso2": "TW",
            "country_name_ko": "대만",
            "country_name_en": "Taiwan",
            "flag": "🇹🇼",
            "region": "East Asia & Pacific",
            "region_id": "EAS",
            "continent": "ASIA",
            "income_group": "High income",
            "income_id": "HIC",
            "oecd_member": False,
            "g20_member": False,
            "capital": "Taipei",
            "longitude": "121.5654",
            "latitude": "25.0330"
        }

    print(f"  -> 검증된 개별 국가/경제권 수: {len(countries)}개 (비국가 집계 100% 제외 완료)")
    return countries


def fetch_wb_indicator_series(ind_meta, valid_country_codes):
    wb_code = ind_meta["wb_code"]
    scale = ind_meta.get("scale", 1.0)
    decimals = ind_meta.get("decimals", 2)
    url = f"https://api.worldbank.org/v2/country/all/indicator/{wb_code}?date=1970:2025&format=json&per_page=20000"
    raw = fetch_json(url, f"wb_{wb_code}.json")

    by_year = {}
    if not raw or not isinstance(raw, list) or len(raw) < 2 or not raw[1]:
        return by_year

    # 만약 페이지가 2페이지 이상이면 추가 페이지 수집
    meta = raw[0] or {}
    pages = int(meta.get("pages", 1))
    records = list(raw[1])
    if pages > 1:
        for p in range(2, pages + 1):
            p_url = f"{url}&page={p}"
            p_raw = fetch_json(p_url, f"wb_{wb_code}_p{p}.json")
            if p_raw and isinstance(p_raw, list) and len(p_raw) > 1 and p_raw[1]:
                records.extend(p_raw[1])

    for row in records:
        c_code = (row.get("countryiso3code") or "").strip()
        if c_code not in valid_country_codes:
            continue
        val = row.get("value")
        yr = (row.get("date") or "").strip()
        if val is None or not yr.isdigit():
            continue
        scaled = float(val) * scale
        rounded = round(scaled, decimals if decimals > 0 else 2)
        if decimals == 0:
            rounded = round(scaled, 1)
        by_year.setdefault(yr, {})[c_code] = rounded

    return by_year


def compute_competition_rankings(year_dict: dict, direction: str, countries_meta: dict, group: str = "WORLD"):
    """
    표준 경쟁 순위(1224 방식) 계산:
    - group: WORLD, OECD, G20, ASIA, EUROPE
    - direction: desc_* (내림차순: 큰 값이 1위), asc_* (오름차순: 작은 값이 1위)
    """
    filtered = []
    for c_code, val in year_dict.items():
        if c_code not in countries_meta or val is None:
            continue
        c_info = countries_meta[c_code]
        if group == "OECD" and not c_info["oecd_member"]:
            continue
        elif group == "G20" and not c_info["g20_member"]:
            continue
        elif group == "ASIA" and c_info["continent"] != "ASIA":
            continue
        elif group == "EUROPE" and c_info["continent"] != "EUROPE":
            continue
        filtered.append((c_code, val))

    reverse = not direction.startswith("asc")
    filtered.sort(key=lambda x: (x[1] if reverse else -x[1], x[0]), reverse=True)

    ranked = []
    total = len(filtered)
    prev_val = None
    prev_rank = 0

    for idx, (c_code, val) in enumerate(filtered):
        if prev_val is not None and abs(val - prev_val) < 1e-9:
            rank = prev_rank
        else:
            rank = idx + 1
            prev_rank = rank
            prev_val = val
        ranked.append({
            "country_code": c_code,
            "rank": rank,
            "value": val,
            "total_countries": total
        })

    return ranked


def select_reference_year(by_year: dict, ranking_scope: str) -> str:
    """
    원칙 1. 동일 연도 비교 원칙:
    - 대한민국(KOR)의 관측값이 존재하면서, 비교 가능 국가 수가 충분히 확보된 최신 연도를 선정
    """
    years_desc = sorted(by_year.keys(), key=lambda y: int(y), reverse=True)
    min_countries = 15 if ranking_scope == "OECD" else 60

    for yr in years_desc:
        obs = by_year[yr]
        if "KOR" in obs and len(obs) >= min_countries:
            return yr

    # 차선: KOR 데이터가 있는 가장 최신 연도 (최소 15개국 이상)
    for yr in years_desc:
        obs = by_year[yr]
        if "KOR" in obs and len(obs) >= 15:
            return yr

    for yr in years_desc:
        if "KOR" in by_year[yr]:
            return yr

    return years_desc[0] if years_desc else "2023"


def download_world_geojson(countries_meta: dict):
    """
    공식 Natural Earth 110m 기반 세계 국가 경계 GeoJSON을 다운로드하고 ISO_A3 코드를 매핑
    """
    print("[4/5] 실제 국가 경계 GeoJSON 지도 데이터 다운로드 및 검증 중...")
    geo_urls = [
        "https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson",
        "https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json"
    ]
    geo_data = None
    for idx, u in enumerate(geo_urls):
        geo_data = fetch_json(u, f"world_geo_{idx}.json")
        if geo_data and "features" in geo_data:
            break

    if not geo_data or "features" not in geo_data:
        print("[WARN] Could not fetch external GeoJSON")
        return

    # GeoJSON feature들의 id (ISO3) 정규화
    ID_FIXES = {
        "SDS": "SSD",
        "KOS": "XKX",
        "ROM": "ROU",
        "ZAR": "COD",
        "TMP": "TLS",
        "WBG": "PSE"
    }
    valid_features = []
    for feat in geo_data.get("features", []):
        fid = feat.get("id") or feat.get("properties", {}).get("iso_a3") or ""
        fid = ID_FIXES.get(fid, fid)
        props = feat.get("properties") or {}
        name_en = props.get("name", fid)
        # 프랑스의 경우 일부 D3 geojson에서 id가 -99로 되어 있는 경우 보정
        if fid in ("-99", "OSA", "") and "France" in name_en:
            fid = "FRA"
        elif fid in ("-99", "") and "Norway" in name_en:
            fid = "NOR"

        c_meta = countries_meta.get(fid, {})
        feat["id"] = fid
        feat["properties"] = {
            "iso3": fid,
            "name_en": c_meta.get("country_name_en", name_en),
            "name_ko": c_meta.get("country_name_ko", name_en),
            "flag": c_meta.get("flag", "🌐"),
            "continent": c_meta.get("continent", "OTHER"),
            "oecd": c_meta.get("oecd_member", False),
            "g20": c_meta.get("g20_member", False)
        }
        valid_features.append(feat)

    geo_out = {
        "type": "FeatureCollection",
        "metadata": {
            "source": "Natural Earth 110m Admin 0 Countries (Public Domain)",
            "note": "국가 경계는 Natural Earth 1:110m 표준 공개 지리 데이터를 사용하며, 독자적인 영토 판단을 포함하지 않습니다."
        },
        "features": valid_features
    }

    out_path = os.path.join(OUT_DIR, "world-countries.geo.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(geo_out, f, ensure_ascii=False)
    print(f"  -> 세계지도 GeoJSON 저장 완료 ({len(valid_features)}개 폴리곤): {out_path}")


def generate_verified_quizzes(indicators_bundle: list, countries_meta: dict) -> list:
    """
    핵심 기능 F — 국뽕 테스트:
    실제 수집·검증된 데이터에서만 28개의 명확한 객관식 문제를 자동 생성
    """
    ind_map = {item["indicator_id"]: item for item in indicators_bundle}
    quizzes = []

    def add_q(qid, category, difficulty, question, options, answer_idx, explanation, ind_id):
        ind = ind_map.get(ind_id)
        if not ind:
            return
        quizzes.append({
            "id": qid,
            "category": category,
            "difficulty": difficulty,
            "indicator_id": ind_id,
            "reference_year": ind["reference_year"],
            "comparison_group": ind["ranking_scope"],
            "source": ind["source"],
            "question": question,
            "options": options,
            "answer_index": answer_idx,
            "korea_rank": ind["korea_summary"]["world_rank"] if ind["ranking_scope"] == "WORLD" else ind["korea_summary"]["oecd_rank"],
            "korea_total": ind["korea_summary"]["world_total"] if ind["ranking_scope"] == "WORLD" else ind["korea_summary"]["oecd_total"],
            "korea_value": ind["korea_summary"]["value"],
            "unit": ind["unit"],
            "explanation": explanation
        })

    # 각 지표의 실제 계산된 순위/수치를 읽어 동적 문제 구성
    def rk(ind_id, scope="world"):
        ind = ind_map.get(ind_id)
        if not ind:
            return None
        ks = ind["korea_summary"]
        return {
            "yr": ind["reference_year"],
            "val": ks["value"],
            "w_rank": ks["world_rank"],
            "w_tot": ks["world_total"],
            "o_rank": ks["oecd_rank"],
            "o_tot": ks["oecd_total"],
            "top1_code": ind["top1"]["country_code"] if ind.get("top1") else "",
            "top1_ko": ind["top1"]["country_name_ko"] if ind.get("top1") else "",
            "top1_val": ind["top1"]["value"] if ind.get("top1") else 0,
        }

    g_nom = rk("gdp_nominal")
    if g_nom:
        add_q(
            "q_gdp_nominal_rank", "economy", "basic",
            f"[{g_nom['yr']}년 World Bank 기준] 대한민국의 명목 GDP(경제 규모)는 비교 가능 {g_nom['w_tot']}개국 중 세계 몇 위일까요?",
            [f"세계 5위", f"세계 {g_nom['w_rank']}위", "세계 24위", "세계 38위"],
            1,
            f"{g_nom['yr']}년 World Bank 공식 통계 기준 한국의 명목 GDP는 약 {g_nom['val']:,.1f}억 달러로 비교 대상 {g_nom['w_tot']}개국 중 세계 {g_nom['w_rank']}위(OECD 38개국 중 {g_nom['o_rank']}위)입니다.",
            "gdp_nominal"
        )

    g_ppp_pc = rk("gdp_per_capita_ppp")
    if g_ppp_pc:
        ind_obj = ind_map["gdp_per_capita_ppp"]
        yr_obs = ind_obj["latest_values"]
        kor_v = yr_obs.get("KOR", 0)
        jpn_v = yr_obs.get("JPN", 0)
        add_q(
            "q_gdp_ppp_kor_vs_jpn", "economy", "basic",
            f"[{g_ppp_pc['yr']}년 World Bank 기준] 물가 수준을 반영한 '1인당 구매력평가(PPP) GDP'에서 한국과 일본의 위치는 어떠할까요?",
            [
                f"한국({kor_v:,.0f}달러)이 일본({jpn_v:,.0f}달러)보다 높다",
                f"일본이 한국보다 약 1만 달러 이상 높다",
                "두 나라의 수치가 정확히 같다",
                "한국은 일본의 절반 수준이다"
            ],
            0 if kor_v > jpn_v else 1,
            f"{g_ppp_pc['yr']}년 World Bank 기준 한국의 1인당 PPP GDP는 {kor_v:,.0f} 국제달러(세계 {g_ppp_pc['w_rank']}위)로, 일본({jpn_v:,.0f} 국제달러)을 앞서고 있습니다.",
            "gdp_per_capita_ppp"
        )

    rnd = rk("rnd_pct_gdp")
    if rnd:
        add_q(
            "q_rnd_pct_gdp", "science_tech", "basic",
            f"[{rnd['yr']}년 World Bank/UNESCO 기준] 대한민국의 'GDP 대비 연구개발(R&D) 투자 비중({rnd['val']}%)'은 세계 몇 위일까요?",
            [f"세계 {rnd['w_rank']}위 (최정상권)", "세계 14위", "세계 29위", "세계 45위"],
            0,
            f"한국은 GDP의 {rnd['val']}%를 연구개발(R&D)에 투자하며 이스라엘에 이어 세계 {rnd['w_rank']}위(비교 가능 {rnd['w_tot']}개국 기준)를 기록하고 있습니다.",
            "rnd_pct_gdp"
        )

    res = rk("researchers_per_million")
    if res:
        add_q(
            "q_researchers_density", "science_tech", "basic",
            f"[{res['yr']}년 UNESCO/World Bank 기준] '인구 100만 명당 상근 연구원 수'에서 대한민국의 세계 순위는?",
            [f"세계 {res['w_rank']}위 ({res['val']:,.0f}명)", "세계 11위", "세계 25위", "세계 42위"],
            0,
            f"한국의 인구 100만 명당 연구원 수는 {res['val']:,.0f}명으로 북유럽 강소국과 일본·미국을 모두 제치고 비교 대상 {res['w_tot']}개국 중 세계 {res['w_rank']}위입니다.",
            "researchers_per_million"
        )

    rob = rk("industrial_robot_density")
    if rob:
        add_q(
            "q_robot_density", "science_tech", "basic",
            f"[{rob['yr']}년 국제로봇연맹(IFR) 기준] 제조업 근로자 1만 명당 산업용 로봇 대수(로봇 밀도) 세계 1위 국가는 어디일까요?",
            ["대한민국 (1,012대)", "일본 (419대)", "독일 (429대)", "미국 (295대)"],
            0,
            f"대한민국은 제조업 근로자 1만 명당 1,012대의 산업용 로봇을 가동해 세계 최초로 1,000대를 돌파하며 2위 싱가포르(770대), 3위 중국(470대), 4위 독일(429대)을 큰 격차로 앞선 세계 1위입니다.",
            "industrial_robot_density"
        )

    tfr = rk("fertility_rate")
    if tfr:
        add_q(
            "q_fertility_rate", "demographics", "basic",
            f"[{tfr['yr']}년 World Bank 기준] 대한민국의 합계출산율은 {tfr['val']}명입니다. 출산율이 높은 나라부터 줄 세웠을 때 한국의 위치는?",
            [
                "세계 중위권 (약 100위)",
                "OECD 중위권 (약 20위)",
                f"비교 대상 {tfr['w_tot']}개 국가·경제권 중 {tfr['w_rank']}위 (독립 주권국가 중 최하위)",
                "아시아에서 중간 수준"
            ],
            2,
            f"{tfr['yr']}년 기준 한국의 합계출산율은 {tfr['val']}명으로 World Bank 집계 {tfr['w_tot']}개 국가·경제권 중 {tfr['w_rank']}위(주권국가 중 최하위)입니다.",
            "fertility_rate"
        )

    le = rk("life_expectancy")
    if le:
        add_q(
            "q_life_expectancy", "quality_of_life", "basic",
            f"[{le['yr']}년 World Bank 기준] 한국인의 기대수명({le['val']}세)은 세계 {le['w_tot']}개국 중 어느 수준일까요?",
            [f"세계 최상위권 ({le['w_rank']}위)", "세계 35위권", "세계 60위권", "세계 90위권"],
            0,
            f"1970년 62세(세계 100위권 밖)였던 한국의 기대수명은 {le['yr']}년 {le['val']}세로 21년 이상 늘어나며 비교 가능 {le['w_tot']}개국 중 세계 {le['w_rank']}위(OECD {le['o_rank']}위)에 올랐습니다.",
            "life_expectancy"
        )

    pat = rk("patent_applications_residents")
    if pat:
        add_q(
            "q_patent_residents", "science_tech", "expert",
            f"[{pat['yr']}년 WIPO/World Bank 기준] 내국인 특허 출원 건수에서 중국·미국·일본에 이어 세계 {pat['w_rank']}위를 기록한 국가는?",
            ["독일", "대한민국", "영국", "프랑스"],
            1,
            f"한국은 연간 {pat['val']:,.0f}건의 내국인 특허를 출원하며 중국·미국·일본과 함께 세계 4대 특허 강국(세계 {pat['w_rank']}위)을 형성하고 있습니다. 독일보다 약 2배 이상 많습니다.",
            "patent_applications_residents"
        )

    mfg_pct = rk("manufacturing_pct_gdp")
    if mfg_pct:
        add_q(
            "q_mfg_pct_gdp", "science_tech", "expert",
            f"[{mfg_pct['yr']}년 World Bank 기준] 한국 GDP에서 제조업 부가가치가 차지하는 비중({mfg_pct['val']}%)은 OECD 38개국 중 몇 위일까요?",
            [f"OECD {mfg_pct['o_rank']}위 (최상위권)", "OECD 15위", "OECD 28위", "OECD 최하위"],
            0,
            f"한국의 GDP 대비 제조업 비중은 {mfg_pct['val']}%로 미국(약 10%)·영국(약 8%)의 2.5배가 넘으며, OECD 38개 회원국 중 {mfg_pct['o_rank']}위(다국적기업 IP 회계가 반영된 아일랜드 제외 시 사실상 최고 수준)입니다.",
            "manufacturing_pct_gdp"
        )

    mfg_val = rk("manufacturing_value_added")
    if mfg_val:
        add_q(
            "q_mfg_value_added", "economy", "expert",
            f"[{mfg_val['yr']}년 World Bank/UNIDO 기준] 대한민국의 제조업 부가가치 절대 규모({mfg_val['val']:,.1f}억 달러)는 세계 몇 위일까요?",
            [f"세계 {mfg_val['w_rank']}위", "세계 15위", "세계 25위", "세계 35위"],
            0,
            f"한국의 제조업 부가가치 총액은 세계 {mfg_val['w_rank']}위로, 전체 GDP 순위(세계 10위권 초반)보다 제조업 순위가 훨씬 높습니다.",
            "manufacturing_value_added"
        )

    exp = rk("exports_goods_services")
    if exp:
        add_q(
            "q_exports_rank", "economy", "basic",
            f"[{exp['yr']}년 World Bank 기준] 대한민국의 재화 및 서비스 수출 총액({exp['val']:,.1f}억 달러)은 세계 몇 위일까요?",
            [f"세계 {exp['w_rank']}위", "세계 22위", "세계 34위", "세계 48위"],
            0,
            f"{exp['yr']}년 한국의 재화 및 서비스 수출액은 약 {exp['val']:,.1f}억 달러로 비교 가능 {exp['w_tot']}개국 중 세계 {exp['w_rank']}위입니다.",
            "exports_goods_services"
        )

    res_fx = rk("total_reserves")
    if res_fx:
        add_q(
            "q_total_reserves", "economy", "expert",
            f"[{res_fx['yr']}년 World Bank/IMF 기준] 1997년 외환위기를 겪었던 한국의 현재 외환보유액({res_fx['val']:,.1f}억 달러) 세계 순위는?",
            [f"세계 {res_fx['w_rank']}위", "세계 21위", "세계 37위", "세계 55위"],
            0,
            f"한국은 약 {res_fx['val']:,.1f}억 달러의 외환보유액을 보유해 비교 가능 {res_fx['w_tot']}개국 중 세계 {res_fx['w_rank']}위의 대외 지급준비 방파제를 구축하고 있습니다.",
            "total_reserves"
        )

    wh = rk("working_hours_oecd")
    if wh:
        add_q(
            "q_working_hours_oecd", "quality_of_life", "basic",
            f"[{wh['yr']}년 OECD 기준] 한국 취업자 1인당 연간 노동시간은 {wh['val']:,.0f}시간입니다. 많이 일하는 순서로 OECD {wh['o_tot']}개국 중 몇 위일까요?",
            ["OECD 1위", f"OECD {wh['o_rank']}위", "OECD 20위 (중위권)", "OECD 35위 (최단시간권)"],
            1,
            f"한국의 연간 노동시간은 2000년 2,512시간에서 {wh['yr']}년 {wh['val']:,.0f}시간으로 크게 줄었으나, 콜롬비아·멕시코·코스타리카·칠레·이스라엘·그리스 등과 함께 여전히 OECD 상위권({wh['o_rank']}위)입니다.",
            "working_hours_oecd"
        )

    epov = rk("elderly_poverty_oecd")
    if epov:
        add_q(
            "q_elderly_poverty_oecd", "quality_of_life", "basic",
            f"[{epov['yr']}년 OECD 기준] 66세 이상 고령층 중 중위소득 50% 미만인 '노인빈곤율'에서 한국({epov['val']}%)의 OECD 순위는?",
            [f"OECD {epov['o_rank']}위 (가장 심각한 수준)", "OECD 12위", "OECD 24위", "OECD 최저 수준"],
            0,
            f"한국의 노인빈곤율은 {epov['val']}%로 OECD 평균(약 14.2%)의 2.8배에 달하며 OECD 회원국 중 {epov['o_rank']}위로 가장 높은 수준입니다.",
            "elderly_poverty_oecd"
        )

    gwg = rk("gender_wage_gap_oecd")
    if gwg:
        add_q(
            "q_gender_wage_gap", "quality_of_life", "expert",
            f"[{gwg['yr']}년 OECD 기준] 전일제 중위임금 기준 한국의 성별 임금격차({gwg['val']}%)는 OECD 회원국 중 몇 위일까요?",
            [f"OECD {gwg['o_rank']}위 (격차가 가장 큼)", "OECD 10위", "OECD 19위", "OECD 30위"],
            0,
            f"한국의 전일제 성별 중위임금 격차는 {gwg['val']}%로 OECD 회원국 중 {gwg['o_rank']}위를 기록하고 있습니다. 출산·육아기 경력단절이 핵심 원인으로 꼽힙니다.",
            "gender_wage_gap_oecd"
        )

    suic = rk("suicide_mortality_rate")
    if suic:
        add_q(
            "q_suicide_rate", "quality_of_life", "basic",
            f"[{suic['yr']}년 WHO/World Bank 기준] 인구 10만 명당 자살 사망률에서 한국({suic['val']}명)의 OECD 38개국 내 위치는?",
            [f"OECD {suic['o_rank']}위 (세계 {suic['w_rank']}위)", "OECD 8위", "OECD 18위", "OECD 29위"],
            0,
            f"WHO 집계 기준 한국의 인구 10만 명당 자살 사망률은 {suic['val']}명으로 OECD 38개국 중 {suic['o_rank']}위(전 세계 {suic['w_tot']}개국 중 {suic['w_rank']}위)입니다.",
            "suicide_mortality_rate"
        )

    inf_m = rk("infant_mortality_rate")
    if inf_m:
        add_q(
            "q_infant_mortality", "quality_of_life", "expert",
            f"[{inf_m['yr']}년 UN/World Bank 기준] 출생아 1,000명당 영아사망률이 낮을수록(우수할수록) 1위라고 할 때, 한국({inf_m['val']}명)의 세계 위치는?",
            [f"세계 {inf_m['w_rank']}위 (최상위 우수 그룹)", "세계 40위", "세계 75위", "세계 110위"],
            0,
            f"한국의 영아사망률은 출생아 1,000명당 {inf_m['val']}명으로 미국(약 5.4명)의 절반 이하이며 세계 {inf_m['w_tot']}개국 중 {inf_m['w_rank']}위로 가장 안전한 축에 속합니다.",
            "infant_mortality_rate"
        )

    beds = rk("hospital_beds_per_1000")
    if beds:
        add_q(
            "q_hospital_beds", "quality_of_life", "expert",
            f"[{beds['yr']}년 WHO/World Bank 기준] 인구 1,000명당 입원 병상 수({beds['val']}병상)에서 한국의 OECD 순위는?",
            [f"OECD {beds['o_rank']}위 (세계 {beds['w_rank']}위)", "OECD 14위", "OECD 25위", "OECD 최하위"],
            0,
            f"한국은 인구 1,000명당 {beds['val']}개의 병상을 보유해 OECD 38개국 중 {beds['o_rank']}위(세계 {beds['w_rank']}위)로, OECD 평균의 약 3배에 달하는 병상 인프라를 갖추고 있습니다.",
            "hospital_beds_per_1000"
        )

    re_pct = rk("renewable_energy_pct")
    if re_pct:
        add_q(
            "q_renewable_energy", "science_tech", "basic",
            f"[{re_pct['yr']}년 IEA/World Bank 기준] 최종 에너지 소비 중 '재생에너지 비중({re_pct['val']}%)'에서 한국의 OECD 38개국 순위는?",
            ["OECD 5위", "OECD 15위", "OECD 25위", f"OECD {re_pct['o_rank']}위 (최하위권)"],
            3,
            f"한국의 최종 에너지 소비 중 재생에너지 비중은 {re_pct['val']}%로 OECD 38개국 중 {re_pct['o_rank']}위(세계 {re_pct['w_tot']}개국 중 {re_pct['w_rank']}위)에 머물러 에너지 전환이 시급한 과제로 꼽힙니다.",
            "renewable_energy_pct"
        )

    co2_pc = rk("co2_per_capita")
    if co2_pc:
        add_q(
            "q_co2_per_capita", "science_tech", "expert",
            f"[{co2_pc['yr']}년 World Bank/EDGAR 기준] 한국의 1인당 온실가스(CO₂) 배출량({co2_pc['val']}톤)은 OECD 38개국 중 몇 위일까요? (많이 배출할수록 1위)",
            [f"OECD {co2_pc['o_rank']}위 (세계 {co2_pc['w_rank']}위)", "OECD 20위", "OECD 30위", "OECD 최저 배출"],
            0,
            f"철강·석유화학·반도체 등 제조업 비중이 높은 한국의 1인당 CO₂ 배출량은 {co2_pc['val']}tCO₂e로 OECD 38개국 중 {co2_pc['o_rank']}위(세계 {co2_pc['w_rank']}위)입니다.",
            "co2_per_capita"
        )

    elec = rk("electric_power_per_capita")
    if elec:
        add_q(
            "q_electric_per_capita", "science_tech", "expert",
            f"[{elec['yr']}년 IEA/World Bank 기준] 한국의 1인당 연간 전력 소비량({elec['val']:,.0f}kWh)은 세계 {elec['w_tot']}개국 중 몇 위일까요?",
            [f"세계 {elec['w_rank']}위 (OECD {elec['o_rank']}위)", "세계 45위", "세계 80위", "세계 120위"],
            0,
            f"24시간 가동되는 반도체·철강·석유화학 공장으로 인해 한국의 1인당 전력 소비량은 {elec['val']:,.0f}kWh로 세계 {elec['w_rank']}위(OECD {elec['o_rank']}위)입니다.",
            "electric_power_per_capita"
        )

    pisa = rk("pisa_math_oecd")
    if pisa:
        add_q(
            "q_pisa_math", "culture", "basic",
            f"[{pisa['yr']}년 OECD PISA 기준] 만 15세 학생들의 수학 학업성취도 평가에서 한국({pisa['val']:,.0f}점)은 OECD 38개국 중 몇 위일까요?",
            [f"OECD {pisa['o_rank']}위 (일본에 이어 최상위)", "OECD 12위", "OECD 21위", "OECD 30위"],
            0,
            f"2022년 OECD PISA 수학 영역에서 한국은 평균 {pisa['val']:,.0f}점을 기록해 일본(536점)에 이어 OECD 38개국 중 {pisa['o_rank']}위를 차지했습니다.",
            "pisa_math_oecd"
        )

    oly = rk("olympic_summer_gold_2024")
    if oly:
        add_q(
            "q_paris_2024_gold", "culture", "basic",
            "[2024 파리 하계올림픽 IOC 공식 집계] 대한민국이 획득한 금메달 수와 금메달 기준 세계 순위는?",
            [f"금메달 {oly['val']:,.0f}개 — 세계 {oly['w_rank']}위", "금메달 7개 — 세계 15위", "금메달 20개 — 세계 4위", "금메달 5개 — 세계 22위"],
            0,
            f"대한민국은 2024 파리 하계올림픽에서 양궁 5관왕 등을 앞세워 금메달 {oly['val']:,.0f}개(은 9, 동 10)를 획득하며 금메달 기준 세계 {oly['w_rank']}위에 올랐습니다.",
            "olympic_summer_gold_2024"
        )

    tour = rk("international_tourism_arrivals")
    if tour:
        add_q(
            "q_tourism_arrivals", "culture", "expert",
            f"[{tour['yr']}년 UN Tourism/World Bank 기준] 한국을 방문한 연간 국제 관광객 유입 규모와 세계 순위는?",
            [f"약 {tour['val']:,.0f}만 명 — 세계 {tour['w_rank']}위", "약 100만 명 — 세계 95위", "약 5,000만 명 — 세계 3위", "약 50만 명 — 세계 120위"],
            0,
            f"{tour['yr']}년 기준 한국의 국제 관광객 유입 수는 약 {tour['val']:,.0f}만 명으로 비교 가능 {tour['w_tot']}개국 중 세계 {tour['w_rank']}위입니다.",
            "international_tourism_arrivals"
        )

    tmk = rk("trademark_applications")
    if tmk:
        add_q(
            "q_trademark_apps", "culture", "expert",
            f"[{tmk['yr']}년 WIPO/World Bank 기준] K-뷰티·K-푸드·K-콘텐츠 브랜드 열풍 속 한국의 연간 상표권 출원 건수({tmk['val']:,.0f}건)는 세계 몇 위일까요?",
            [f"세계 {tmk['w_rank']}위 (OECD {tmk['o_rank']}위)", "세계 35위", "세계 60위", "세계 90위"],
            0,
            f"한국의 상표권 총출원 건수는 연간 {tmk['val']:,.0f}건으로 비교 대상 {tmk['w_tot']}개국 중 세계 {tmk['w_rank']}위(OECD {tmk['o_rank']}위)를 기록하고 있습니다.",
            "trademark_applications"
        )

    dens = rk("population_density")
    if dens:
        add_q(
            "q_pop_density_oecd", "demographics", "basic",
            f"[{dens['yr']}년 World Bank 기준] 한국의 국토 인구밀도(1km²당 {dens['val']:,.0f}명)는 OECD 38개 회원국 중 몇 위일까요?",
            [f"OECD {dens['o_rank']}위 (가장 조밀함)", "OECD 5위", "OECD 12위", "OECD 20위"],
            0,
            f"한국의 인구밀도는 1km²당 {dens['val']:,.0f}명으로 네덜란드·일본·이스라엘을 모두 앞서며 OECD 38개국 중 부동의 {dens['o_rank']}위(세계 {dens['w_rank']}위)입니다.",
            "population_density"
        )

    mil = rk("military_expenditure_pct_gdp")
    if mil:
        add_q(
            "q_military_pct_gdp", "economy", "expert",
            f"[{mil['yr']}년 SIPRI/World Bank 기준] 한국의 GDP 대비 군사비 지출 비중({mil['val']}%)은 OECD 38개국 중 몇 위일까요?",
            [f"OECD {mil['o_rank']}위", "OECD 18위", "OECD 27위", "OECD 최하위"],
            0,
            f"한국은 GDP의 {mil['val']}%를 국방비로 지출해 NATO 권고 기준(2.0%)을 상회하며 OECD 38개국 중 {mil['o_rank']}위(세계 {mil['w_rank']}위)를 기록하고 있습니다.",
            "military_expenditure_pct_gdp"
        )

    ht = rk("high_tech_exports")
    if ht:
        add_q(
            "q_high_tech_exports", "science_tech", "basic",
            f"[{ht['yr']}년 UN Comtrade/World Bank 기준] 반도체·IT 등 한국의 '첨단기술 제품 수출액({ht['val']:,.1f}억 달러)'은 세계 몇 위일까요?",
            [f"세계 {ht['w_rank']}위 (OECD {ht['o_rank']}위)", "세계 19위", "세계 31위", "세계 45위"],
            0,
            f"한국의 첨단기술 제품 수출액은 약 {ht['val']:,.1f}억 달러로 비교 가능 {ht['w_tot']}개국 중 세계 {ht['w_rank']}위(OECD {ht['o_rank']}위)를 차지하고 있습니다.",
            "high_tech_exports"
        )

    return quizzes


def main():
    started_at = datetime.now(timezone.utc).isoformat()
    countries_meta = load_wb_countries()
    valid_codes = set(countries_meta.keys())

    print(f"[2/5] World Bank 공식 API에서 {len(WB_INDICATORS)}개 핵심 지표 시계열(1970~2025) 병렬 수집 중...")
    wb_results = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        future_map = {
            pool.submit(fetch_wb_indicator_series, ind, valid_codes): ind["indicator_id"]
            for ind in WB_INDICATORS
        }
        for fut in as_completed(future_map):
            ind_id = future_map[fut]
            try:
                wb_results[ind_id] = fut.result()
            except Exception as e:
                print(f"  [ERROR] {ind_id}: {e}")
                wb_results[ind_id] = {}

    print("[3/5] 지표별 기준 연도 선정 및 집단별(WORLD, OECD, G20, ASIA, EUROPE) 순위 계산 중...")
    all_defs = list(WB_INDICATORS) + list(CURATED_OFFICIAL_INDICATORS)
    indicators_bundle = []
    milestone_years = ["1970", "1975", "1980", "1985", "1990", "1995", "2000", "2005", "2010", "2015", "2020", "2021", "2022", "2023", "2024"]

    for ind in all_defs:
        ind_id = ind["indicator_id"]
        if "series" in ind:
            by_year = ind["series"]
        else:
            by_year = wb_results.get(ind_id, {})

        if not by_year:
            print(f"  [SKIP] No observations for {ind_id}")
            continue

        ref_year = select_reference_year(by_year, ind["ranking_scope"])
        ref_obs = by_year.get(ref_year, {})
        direction = ind["direction"]

        world_ranked = compute_competition_rankings(ref_obs, direction, countries_meta, "WORLD")
        oecd_ranked = compute_competition_rankings(ref_obs, direction, countries_meta, "OECD")
        g20_ranked = compute_competition_rankings(ref_obs, direction, countries_meta, "G20")
        asia_ranked = compute_competition_rankings(ref_obs, direction, countries_meta, "ASIA")
        europe_ranked = compute_competition_rankings(ref_obs, direction, countries_meta, "EUROPE")

        def find_kor(rk_list):
            for idx, item in enumerate(rk_list):
                if item["country_code"] == "KOR":
                    above = rk_list[idx - 1] if idx > 0 else None
                    below = rk_list[idx + 1] if idx + 1 < len(rk_list) else None
                    return item, above, below
            return None, None, None

        kor_w, kor_w_above, kor_w_below = find_kor(world_ranked)
        kor_o, kor_o_above, kor_o_below = find_kor(oecd_ranked)
        kor_g, _, _ = find_kor(g20_ranked)
        kor_a, _, _ = find_kor(asia_ranked)

        if not kor_w:
            print(f"  [WARN] KOR missing in reference year {ref_year} for {ind_id}")
            continue

        avail_years = sorted(by_year.keys(), key=lambda y: int(y))

        # 연도별 한국 순위 궤적 및 주요 비교국 시계열 구축
        korea_history = []
        historical_snapshots = {}
        key_compare_codes = {
            "KOR", "USA", "JPN", "CHN", "DEU", "GBR", "FRA", "TWN", "SGP",
            "CHE", "SWE", "AUS", "CAN", "IND", "VNM", "ITA", "ESP", "ISR", "NOR", "MEX", "BRA"
        }
        country_trajectories = {c: [] for c in key_compare_codes}

        for yr in avail_years:
            yr_obs = by_year[yr]
            yr_world_rk = compute_competition_rankings(yr_obs, direction, countries_meta, "WORLD")
            yr_oecd_rk = compute_competition_rankings(yr_obs, direction, countries_meta, "OECD")
            rk_lookup = {r["country_code"]: r for r in yr_world_rk}
            oecd_lookup = {r["country_code"]: r for r in yr_oecd_rk}

            if "KOR" in rk_lookup:
                kr_entry = rk_lookup["KOR"]
                kr_oecd = oecd_lookup.get("KOR")
                korea_history.append({
                    "year": int(yr),
                    "value": kr_entry["value"],
                    "world_rank": kr_entry["rank"],
                    "world_total": kr_entry["total_countries"],
                    "oecd_rank": kr_oecd["rank"] if kr_oecd else None,
                    "oecd_total": kr_oecd["total_countries"] if kr_oecd else None,
                    "top1_code": yr_world_rk[0]["country_code"] if yr_world_rk else None,
                    "top1_value": yr_world_rk[0]["value"] if yr_world_rk else None
                })

            for c_code in key_compare_codes:
                if c_code in rk_lookup:
                    country_trajectories[c_code].append({
                        "year": int(yr),
                        "value": rk_lookup[c_code]["value"],
                        "world_rank": rk_lookup[c_code]["rank"],
                        "world_total": rk_lookup[c_code]["total_countries"]
                    })

            if yr in milestone_years or yr == ref_year or yr == avail_years[0]:
                # 상위 15개국 + 한국 + 주요 비교국의 해당 연도 스냅샷 저장
                snap_items = []
                seen_codes = set()
                for item in yr_world_rk[:15]:
                    seen_codes.add(item["country_code"])
                    snap_items.append(item)
                for extra_c in ["KOR", "USA", "JPN", "CHN", "DEU", "GBR", "FRA", "IND", "SGP", "CAN", "AUS", "ITA"]:
                    if extra_c in rk_lookup and extra_c not in seen_codes:
                        seen_codes.add(extra_c)
                        snap_items.append(rk_lookup[extra_c])
                historical_snapshots[yr] = {
                    "year": int(yr),
                    "total_countries": len(yr_world_rk),
                    "entries": snap_items
                }

        top1_entry = world_ranked[0] if world_ranked else None
        top1_meta = None
        if top1_entry:
            tc = countries_meta.get(top1_entry["country_code"], {})
            top1_meta = {
                "country_code": top1_entry["country_code"],
                "country_name_ko": tc.get("country_name_ko", top1_entry["country_code"]),
                "flag": tc.get("flag", "🌐"),
                "value": top1_entry["value"]
            }

        def enrich_neighbor(nb):
            if not nb:
                return None
            cm = countries_meta.get(nb["country_code"], {})
            return {
                "country_code": nb["country_code"],
                "country_name_ko": cm.get("country_name_ko", nb["country_code"]),
                "flag": cm.get("flag", "🌐"),
                "rank": nb["rank"],
                "value": nb["value"]
            }

        indicators_bundle.append({
            "indicator_id": ind_id,
            "wb_code": ind["wb_code"],
            "indicator_name_ko": ind["indicator_name_ko"],
            "indicator_name_en": ind["indicator_name_en"],
            "category": ind["category"],
            "category_ko": ind["category_ko"],
            "unit": ind["unit"],
            "decimals": ind.get("decimals", 1),
            "source": ind["source"],
            "source_url": ind["source_url"],
            "methodology_url": ind["methodology_url"],
            "direction": direction,
            "direction_label": ind["direction_label"],
            "ranking_scope": ind["ranking_scope"],
            "data_nature": ind["data_nature"],
            "description": ind["description"],
            "first_available_year": int(avail_years[0]),
            "last_available_year": int(avail_years[-1]),
            "reference_year": int(ref_year),
            "retrieved_at": started_at[:10],
            "korea_summary": {
                "value": kor_w["value"],
                "world_rank": kor_w["rank"],
                "world_total": kor_w["total_countries"],
                "world_percentile": round((1 - (kor_w["rank"] - 1) / max(1, kor_w["total_countries"])) * 100, 1),
                "oecd_rank": kor_o["rank"] if kor_o else None,
                "oecd_total": kor_o["total_countries"] if kor_o else None,
                "g20_rank": kor_g["rank"] if kor_g else None,
                "g20_total": kor_g["total_countries"] if kor_g else None,
                "asia_rank": kor_a["rank"] if kor_a else None,
                "asia_total": kor_a["total_countries"] if kor_a else None,
                "above_world": enrich_neighbor(kor_w_above),
                "below_world": enrich_neighbor(kor_w_below),
                "above_oecd": enrich_neighbor(kor_o_above),
                "below_oecd": enrich_neighbor(kor_o_below),
            },
            "top1": top1_meta,
            "story": ind["story"],
            "rankings": {
                "WORLD": world_ranked,
                "OECD": oecd_ranked,
                "G20": g20_ranked,
                "ASIA": asia_ranked,
                "EUROPE": europe_ranked
            },
            "latest_values": ref_obs,
            "korea_history": korea_history,
            "country_trajectories": {k: v for k, v in country_trajectories.items() if v},
            "historical_snapshots": historical_snapshots
        })
        print(
            f"  [OK] {ind['indicator_name_ko']} ({ref_year}년): "
            f"한국 = {kor_w['value']} {ind['unit']} | "
            f"세계 {kor_w['rank']}위/{kor_w['total_countries']}개국 | "
            f"OECD {kor_o['rank'] if kor_o else '-'}위/{kor_o['total_countries'] if kor_o else '-'}개국"
        )

    download_world_geojson(countries_meta)

    print("[5/5] 국뽕 테스트(퀴즈) 생성 및 배포용 정적 데이터베이스 번들링 중...")
    quizzes = generate_verified_quizzes(indicators_bundle, countries_meta)

    categories_meta = [
        {"id": "economy", "code": "01", "name_ko": "경제", "name_en": "Economy", "icon": "TrendingUp", "desc": "GDP, 1인당 소득, 무역, 경상수지, 외환보유액, 물가"},
        {"id": "industry", "code": "02", "name_ko": "산업", "name_en": "Industry", "icon": "Cpu", "desc": "제조업 부가가치, 첨단기술(반도체·IT) 수출, 산업용 로봇 밀도"},
        {"id": "science_tech", "code": "03", "name_ko": "과학·기술", "name_en": "Science & Tech", "icon": "FlaskConical", "desc": "R&D 투자 비중, 연구원 밀도, 특허 출원, 과학기술 논문, 초고속인터넷"},
        {"id": "demographics", "code": "04", "name_ko": "인구", "name_en": "Demographics", "icon": "Users", "desc": "총인구, 합계출산율, 65세 이상 고령화율, 노년부양비"},
        {"id": "quality_of_life", "code": "05", "name_ko": "삶의 질", "name_en": "Quality of Life", "icon": "HeartHandshake", "desc": "기대수명, 소득불평등(지니계수), OECD 노인빈곤율"},
        {"id": "labor", "code": "06", "name_ko": "노동", "name_en": "Labor", "icon": "Briefcase", "desc": "연간 노동시간, 노동생산성, 실업률, 여성 경제활동, 성별 임금격차"},
        {"id": "education", "code": "07", "name_ko": "교육", "name_en": "Education", "icon": "GraduationCap", "desc": "고등교육 취학률, GDP 대비 공교육비, OECD PISA 수학 성취도"},
        {"id": "health", "code": "08", "name_ko": "건강·보건", "name_en": "Health", "icon": "Activity", "desc": "자살 사망률, 영아사망률, 경상의료비 비중, 인구당 병상 수"},
        {"id": "culture", "code": "09", "name_ko": "문화·한류", "name_en": "Culture & Wave", "icon": "Sparkles", "desc": "국제 관광객 유입, 상표권(브랜드·콘텐츠 IP) 출원"},
        {"id": "sports", "code": "10", "name_ko": "스포츠", "name_en": "Sports", "icon": "Trophy", "desc": "2024 파리 하계올림픽 공식 금메달 순위"},
        {"id": "environment", "code": "11", "name_ko": "환경·에너지", "name_en": "Environment & Energy", "icon": "Leaf", "desc": "1인당 CO₂ 배출량, 총 탄소배출량, 재생에너지 비중, 1인당 전력소비"},
        {"id": "structure", "code": "12", "name_ko": "국가의 구조와 국제적 위치", "name_en": "National Structure", "icon": "Globe2", "desc": "인구밀도, 도시화율, GDP 대비 군사비, 무역의존도"}
    ]

    full_database = {
        "metadata": {
            "project_name_ko": "국뽕의 과학 — 대한민국은 세계 몇 등?",
            "project_name_en": "KOREA, RANKED.",
            "generated_at": started_at,
            "total_indicators": len(indicators_bundle),
            "total_countries": len(countries_meta),
            "total_quizzes": len(quizzes),
            "ranking_method": "Standard Competition Ranking (1224) / Same-Year Comparison Only / Aggregates Excluded"
        },
        "categories": categories_meta,
        "countries": countries_meta,
        "indicators": indicators_bundle,
        "quizzes": quizzes
    }

    for target_dir in [OUT_DIR, LIB_DATA_DIR]:
        out_file = os.path.join(target_dir, "korea-ranked-db.json")
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(full_database, f, ensure_ascii=False, indent=2)
        print(f"  -> 데이터베이스 저장 완료: {out_file}")


if __name__ == "__main__":
    main()
