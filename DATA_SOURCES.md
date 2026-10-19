# 지표별 공식 데이터 출처 및 명세 (DATA_SOURCES.md)

본 프로젝트(**국뽕의 과학 — 대한민국은 세계 몇 등? / KOREA, RANKED.**)에 수록된 모든 통계 지표는 국제기구의 공식 API 및 공인 통계 데이터베이스에서 직접 수집·검증되었습니다. 임의의 추정치나 비공식 합성 순위는 일체 사용하지 않습니다.

---

## 1. 주요 수집 기관 및 API 엔드포인트

1. **World Bank — World Development Indicators (WDI API v2)**
   - **API Base URL**: `https://api.worldbank.org/v2`
   - **국가 메타데이터**: `https://api.worldbank.org/v2/country?format=json&per_page=300` (`region.id !== "NA"` 필터링으로 지역·소득 그룹 집계 완벽 분리)
   - **관측값 엔드포인트**: `https://api.worldbank.org/v2/country/all/indicator/{INDICATOR_CODE}?date=1970:2025&format=json&per_page=20000`
   - **라이선스**: CC BY 4.0 (Creative Commons Attribution 4.0 International)

2. **OECD — OECD Data Explorer / 공식 노동·사회·보건·교육 통계**
   - **출처**: OECD Employment Outlook, OECD Health Statistics, OECD Society at a Glance, OECD PISA 2022 Database
   - **활용 영역**: 연간 노동시간(실제 취업자 1인당 평균 연간 근로시간), 노인빈곤율(66세 이상 중위 가처분소득 50% 미만 비율), 성별 임금격차(중위임금 기준), PISA 학업성취도(수학·읽기·과학)

3. **UNDP — Human Development Report Office (HDRO)**
   - **출처**: Human Development Report (HDI — 인간개발지수)
   - **원칙**: 개별 구성요소의 임의 재조합이 아닌 UNDP가 공식 발표한 HDI 지수 및 국가별 수치 수록

4. **WHO — Global Health Observatory (GHO)**
   - **출처**: WHO Global Health Estimates / World Health Statistics (자살 사망률, 의사·병상 밀도 등 World Bank WDI 연계 코드 및 WHO 공식 통계)

---

## 2. 12대 카테고리별 수록 지표 목록

| 카테고리 | 지표 ID | 국문 지표명 | 공식 원자료 코드 / 출처 | 단위 | 방향성 (`direction`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **01. 경제** | `gdp_nominal` | 명목 GDP (경제 규모) | World Bank (`NY.GDP.MKTP.CD`) | 억 달러 (USD) | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `gdp_ppp` | 구매력평가(PPP) 기준 GDP | World Bank (`NY.GDP.MKTP.PP.CD`) | 억 국제달러 | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `gdp_per_capita` | 1인당 명목 GDP | World Bank (`NY.GDP.PCAP.CD`) | 달러 (USD) | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `gdp_per_capita_ppp` | 1인당 PPP GDP | World Bank (`NY.GDP.PCAP.PP.CD`) | 국제달러 | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `gdp_growth` | 실질 GDP 성장률 | World Bank (`NY.GDP.MKTP.KD.ZG`) | % | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `exports_goods_services` | 재화 및 서비스 수출액 | World Bank (`NE.EXP.GNFS.CD`) | 억 달러 (USD) | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `current_account_pct_gdp` | GDP 대비 경상수지 비율 | World Bank (`BN.CAB.XOKA.GD.ZS`) | % (GDP 대비) | 크기순 정렬·맥락 해석 (`desc_neutral`) |
| **01. 경제** | `total_reserves` | 외환보유액 (금 포함) | World Bank (`FI.RES.TOTL.CD`) | 억 달러 (USD) | 클수록 높은 순위 (`desc_positive`) |
| **01. 경제** | `inflation_cpi` | 소비자물가 상승률 | World Bank (`FP.CPI.TOTL.ZG`) | % | 크기순 정렬·주의 필요 (`desc_caution`) |
| **02. 산업** | `manufacturing_value_added` | 제조업 부가가치 규모 | World Bank / UNIDO (`NV.IND.MANF.CD`) | 억 달러 (USD) | 클수록 높은 순위 (`desc_positive`) |
| **02. 산업** | `manufacturing_pct_gdp` | GDP 대비 제조업 비중 | World Bank / UNIDO (`NV.IND.MANF.ZS`) | % (GDP 대비) | 클수록 높은 순위 (`desc_positive`) |
| **02. 산업** | `high_tech_exports` | 첨단기술 제품 수출액 (반도체·IT·항공 등) | World Bank / UN Comtrade (`TX.VAL.TECH.CD`) | 억 달러 (USD) | 클수록 높은 순위 (`desc_positive`) |
| **02. 산업** | `high_tech_exports_pct` | 제조업 수출 중 첨단기술 제품 비중 | World Bank / UN Comtrade (`TX.VAL.TECH.MF.ZS`) | % | 클수록 높은 순위 (`desc_positive`) |
| **03. 과학·기술** | `rnd_pct_gdp` | GDP 대비 연구개발(R&D) 투자 비중 | World Bank / UNESCO (`GB.XPD.RSDV.GD.ZS`) | % (GDP 대비) | 클수록 높은 순위 (`desc_positive`) |
| **03. 과학·기술** | `researchers_per_million` | 인구 100만 명당 연구원 수 | World Bank / UNESCO (`SP.POP.SCIE.RD.P6`) | 명 (100만 명당) | 클수록 높은 순위 (`desc_positive`) |
| **03. 과학·기술** | `patent_applications_residents` | 내국인 특허 출원 건수 | World Bank / WIPO (`IP.PAT.RESD`) | 건 | 클수록 높은 순위 (`desc_positive`) |
| **03. 과학·기술** | `scientific_articles` | 과학기술 학술지 논문 수 | World Bank / NSF (`IP.JRN.ARTC.SC`) | 편 | 클수록 높은 순위 (`desc_positive`) |
| **03. 과학·기술** | `internet_users_pct` | 인터넷 이용률 | World Bank / ITU (`IT.NET.USER.ZS`) | % (인구 대비) | 클수록 높은 순위 (`desc_positive`) |
| **03. 과학·기술** | `fixed_broadband_per_100` | 인구 100명당 초고속인터넷 가입 수 | World Bank / ITU (`IT.NET.BBND.P2`) | 회선 (100명당) | 클수록 높은 순위 (`desc_positive`) |
| **04. 인구** | `population_total` | 총인구 | World Bank / UN (`SP.POP.TOTL`) | 만 명 | 크기순 정렬·중립 (`desc_neutral`) |
| **04. 인구** | `fertility_rate` | 합계출산율 (여성 1인당 출생아 수) | World Bank / UN (`SP.DYN.TFRT.IN`) | 명 | 크기순 정렬·저출산 주의 (`desc_caution`) |
| **04. 인구** | `aging_65_pct` | 65세 이상 고령인구 비중 | World Bank / UN (`SP.POP.65UP.TO.ZS`) | % | 크기순 정렬·고령화 주의 (`desc_caution`) |
| **04. 인구** | `old_age_dependency` | 노년부양비 (생산연령인구 100명당 고령자) | World Bank / UN (`SP.POP.DPND.OL`) | 명 (100명당) | 크기순 정렬·고령화 주의 (`desc_caution`) |
| **05. 삶의 질** | `life_expectancy` | 기대수명 (출생 시) | World Bank / UN (`SP.DYN.LE00.IN`) | 세 | 클수록 높은 순위 (`desc_positive`) |
| **05. 삶의 질** | `gini_index` | 지니계수 (소득불평등도) | World Bank (`SI.POV.GINI`) | 점 (0~100) | 높을수록 불평등 심화 (`desc_caution`) |
| **05. 삶의 질** | `elderly_poverty_oecd` | 노인빈곤율 (OECD 66세 이상 중위소득 50% 미만) | OECD Income Distribution Database (`OECD.IDD.ELDERLY_POV`) | % | 높을수록 빈곤 심각 (`desc_caution`) |
| **06. 노동** | `working_hours_oecd` | 연간 노동시간 (취업자 1인당 평균) | OECD Employment Database (`OECD.EMP.HOURS_WORKED`) | 시간/년 | 높을수록 장시간 노동 (`desc_caution`) |
| **06. 노동** | `labor_productivity` | 취업자 1인당 노동생산성 (PPP GDP 기준) | World Bank / ILO (`SL.GDP.PCAP.EM.KD`) | 국제달러 | 클수록 높은 순위 (`desc_positive`) |
| **06. 노동** | `unemployment_rate` | 실업률 (ILO 기준) | World Bank / ILO (`SL.UEM.TOTL.ZS`) | % | 낮을수록 양호 (`desc_caution`) |
| **06. 노동** | `female_labor_participation` | 여성 경제활동참가율 (15세 이상) | World Bank / ILO (`SL.TLF.CACT.FE.ZS`) | % | 클수록 높은 순위 (`desc_positive`) |
| **06. 노동** | `gender_wage_gap_oecd` | 성별 임금격차 (OECD 중위임금 기준) | OECD Gender Data Portal (`OECD.GENDER.WAGE_GAP`) | % | 높을수록 격차 큼 (`desc_caution`) |
| **07. 교육** | `tertiary_enrollment` | 고등교육 총취학률 | World Bank / UNESCO (`SE.TER.ENRR`) | % | 클수록 높은 순위 (`desc_positive`) |
| **07. 교육** | `education_expenditure_pct_gdp` | GDP 대비 공교육비 지출 (정부 지출) | World Bank / UNESCO (`SE.XPD.TOTL.GD.ZS`) | % (GDP 대비) | 클수록 높은 순위 (`desc_positive`) |
| **07. 교육** | `pisa_math_oecd` | PISA 수학 학업성취도 점수 (OECD 비교) | OECD PISA 2022 (`OECD.PISA.MATH`) | 점 | 클수록 높은 순위 (`desc_positive`) |
| **08. 건강·보건** | `suicide_mortality_rate` | 인구 10만 명당 자살 사망률 (WHO 조율) | World Bank / WHO (`SH.STA.SUIC.P5`) | 명 (10만 명당) | 높을수록 심각·주의 (`desc_caution`) |
| **08. 건강·보건** | `infant_mortality_rate` | 영아사망률 (출생아 1,000명당) | World Bank / UN IGME (`SP.DYN.IMRT.IN`) | 명 (1,000명당) | 낮을수록 우수 (`asc_positive`) |
| **08. 건강·보건** | `health_expenditure_pct_gdp` | GDP 대비 경상의료비 지출 비중 | World Bank / WHO (`SH.XPD.CHEX.GD.ZS`) | % (GDP 대비) | 크기순 정렬·맥락 해석 (`desc_neutral`) |
| **08. 건강·보건** | `physicians_per_1000` | 인구 1,000명당 의사 수 | World Bank / WHO (`SH.MED.PHYS.ZS`) | 명 (1,000명당) | 클수록 높은 순위 (`desc_positive`) |
| **09. 문화·한류** | `international_tourism_arrivals` | 국제 관광객 유입 수 | World Bank / UN Tourism (`ST.INT.ARVL`) | 만 명 | 클수록 높은 순위 (`desc_positive`) |
| **09. 문화·한류** | `trademark_applications` | 상표권(브랜드·콘텐츠 IP) 출원 건수 | World Bank / WIPO (`IP.TMK.TOTL`) | 건 | 클수록 높은 순위 (`desc_positive`) |
| **10. 스포츠** | `olympic_summer_gold_2024` | 2024 파리 하계올림픽 금메달 수 (공식 집계) | IOC Official Medal Table (`IOC.PARIS2024.GOLD`) | 개 | 클수록 높은 순위 (`desc_positive`) |
| **11. 환경·에너지** | `co2_per_capita` | 1인당 온실가스(CO₂) 배출량 | World Bank / EDGAR (`EN.GHG.CO2.PC.CE.AR5`) | 톤 (tCO₂e/인) | 높을수록 배출 많음 (`desc_caution`) |
| **11. 환경·에너지** | `renewable_energy_pct` | 최종에너지 소비 중 재생에너지 비중 | World Bank / IEA (`EG.FEC.RNEW.ZS`) | % | 클수록 높은 순위 (`desc_positive`) |
| **11. 환경·에너지** | `electric_power_per_capita` | 1인당 전력 소비량 | World Bank / IEA (`EG.USE.ELEC.KH.PC`) | kWh | 크기순 정렬·맥락 해석 (`desc_neutral`) |
| **12. 국가 구조·국제 위치** | `population_density` | 인구밀도 (1km²당 인구) | World Bank / FAO (`EN.POP.DNST`) | 명/km² | 크기순 정렬·중립 (`desc_neutral`) |
| **12. 국가 구조·국제 위치** | `urban_population_pct` | 도시화율 (도시 거주 인구 비중) | World Bank / UN (`SP.URB.TOTL.IN.ZS`) | % | 크기순 정렬·중립 (`desc_neutral`) |
| **12. 국가 구조·국제 위치** | `military_expenditure_pct_gdp` | GDP 대비 군사비 지출 비중 | World Bank / SIPRI (`MS.MIL.XPND.GD.ZS`) | % (GDP 대비) | 크기순 정렬·맥락 해석 (`desc_neutral`) |
| **12. 국가 구조·국제 위치** | `trade_pct_gdp` | 무역의존도 (GDP 대비 수출입 비중) | World Bank (`NE.TRD.GNFS.ZS`) | % (GDP 대비) | 크기순 정렬·중립 (`desc_neutral`) |
