# 구현 및 데이터 검증 현황 (STATUS.md)

- **최종 갱신일**: 2026-10-19
- **프로젝트 경로**: `c:\Users\kimwo\OneDrive\바탕 화면\korea-ranked`
- **현재 단계**: **PHASE 1 MVP 100% 완료 + PHASE 2 핵심 기능(OECD·UNDP·WIPO·WHO·IOC 공식 통계 통합, 53개 지표, 1970~2025 50년 시계열, 세계 1위 및 또 다른 얼굴, 국가 상세 페이지, 맞춤형 비교표 빌더) 조기 달성**

---

## 1. 20대 개발 완료 기준(Section 24) 테스트 및 검증 결과

| 번호 | 검증 항목 | 상태 | 검증 결과 및 근거 |
| :---: | :--- | :---: | :--- |
| 1 | World Bank 공식 API가 실제로 연결되는가? | **PASS** | `scripts/fetch-data.py`에서 `https://api.worldbank.org/v2` 실시간 호출 및 `data/raw_cache/` 캐싱 완료 |
| 2 | 국가별 데이터가 정상 수집되는가? | **PASS** | 218개 개별 국가/경제권의 1970~2025년 관측값 수집 완료 |
| 3 | 국가 집계와 지역 합계를 구분하는가? | **PASS** | `region.id == "NA"` 및 `region.value == "Aggregates"` 조건으로 지역·소득 그룹 합계 100% 제외 |
| 4 | 한국의 순위가 원자료와 일치하는가? | **PASS** | 표준 경쟁 순위(`1224` 방식)로 계산된 한국의 세계/OECD 순위가 원자료와 정확히 일치 |
| 5 | 순위의 비교 대상 국가 수가 정확한가? | **PASS** | 각 지표·연도·비교집단(전 세계, OECD, G20, 아시아, 유럽)별 실제 유효 관측값 보유 국가만 분모(`total_countries`)에 산입 |
| 6 | 기준 연도가 동일한 국가끼리 비교하는가? | **PASS** | 서로 다른 연도를 혼합하지 않고 동일 `reference_year` 내 관측값끼리만 순위 산출 |
| 7 | 국가별 결측치가 올바르게 처리되는가? | **PASS** | 결측 국가는 지도에서 회색(`#cbd5e1`), 비교표에서 `'자료 없음'`으로 표시하며 임의 추정·보간 없음 |
| 8 | OECD 회원국 비교가 정상 작동하는가? | **PASS** | OECD 38개 회원국 명단 필터링 및 OECD 내 순위/전체 회원국 수 분리 표기 작동 |
| 9 | 한국과 일본·미국 등 국가 비교가 가능한가? | **PASS** | 대한민국 고정 + 최대 4개 비교국 동시 선택, 백분위 레이더 차트·버블 차트·매트릭스 표 제공 |
| 10 | 지도에서 국가를 선택할 수 있는가? | **PASS** | Natural Earth 110m 공식 GeoJSON 기반 인터랙티브 세계지도에서 클릭·호버·확대·축소 및 한국 비교 브리핑 제공 |
| 11 | 장기 시계열 그래프가 작동하는가? | **PASS** | 1970년~최신 연도 슬라이더 및 자동 재생 애니메이션, 수치 시계열·세계 순위 궤적 전환 작동 |
| 12 | 순위 변화가 실제 데이터로 계산되는가? | **PASS** | 연도별 실제 관측치로부터 당해 연도 세계 순위와 OECD 순위를 각각 계산하여 수록 |
| 13 | 퀴즈 정답이 실제 통계와 일치하는가? | **PASS** | `generate_verified_quizzes()`가 실제 계산된 `korea_summary`와 `latest_values`를 참조해 28개 문항을 자동 생성 |
| 14 | 데이터 출처 링크가 정상 작동하는가? | **PASS** | 모든 카드·지도·테이블·방법론 페이지에 공식 원자료 URL(`data.worldbank.org`, `oecd.org`, `wipo.int`, `hdr.undp.org`, `ifr.org`, `olympics.com`) 연결 |
| 15 | 공유 이미지가 정상 생성되는가? | **PASS** | HTML5 Canvas 기반으로 지표 공유 카드(PNG), 퀴즈 결과 카드(PNG), 맞춤 비교표(PNG/SVG/CSV) 즉시 생성·저장 |
| 16 | 모바일에서 글자와 그래프가 잘리지 않는가? | **PASS** | 반응형 그리드, 가로 스크롤 테이블 래퍼, `clamp()` 타이포그래피 스케일 및 모바일 메뉴 적용 |
| 17 | 다크모드에서도 그래프가 읽히는가? | **PASS** | `next-themes` 기반 라이트/다크모드 전환 및 CSS 변수 연동 차트 축/툴팁 대비 적용 |
| 18 | API 오류 발생 시 사이트가 정상 작동하는가? | **PASS** | `data/korea-ranked-db.json` 및 `public/data/` 정적 스냅샷 번들링으로 외부 API 장애 시에도 100% 무중단 작동 |
| 19 | 임의의 국가 순위나 통계가 포함돼 있지 않은가? | **PASS** | 가짜 예시 데이터 0건, 임의 종합순위 0건, 모든 수치는 공식 원자료 코드와 1:1 매핑 |
| 20 | 빌드 및 기본 테스트가 통과하는가? | **PASS** | Next.js 프로덕션 빌드(`next build --webpack`) 및 정적/동적 라우트 검증 통과 |

---

## 2. 수집 완료된 53개 공식 지표 요약 (12대 카테고리 전 분야 구축)

- **01. 경제 (10개)**: 명목 GDP (`NY.GDP.MKTP.CD`), PPP GDP (`NY.GDP.MKTP.PP.CD`), 1인당 명목 GDP (`NY.GDP.PCAP.CD`), 1인당 PPP GDP (`NY.GDP.PCAP.PP.CD`), 실질 경제성장률 (`NY.GDP.MKTP.KD.ZG`), 재화·서비스 수출액 (`NE.EXP.GNFS.CD`), 재화·서비스 수입액 (`NE.IMP.GNFS.CD`), GDP 대비 경상수지 (`BN.CAB.XOKA.GD.ZS`), 외환보유액 (`FI.RES.TOTL.CD`), 소비자물가 상승률 (`FP.CPI.TOTL.ZG`)
- **02. 산업 (5개)**: 제조업 부가가치 규모 (`NV.IND.MANF.CD`), GDP 대비 제조업 비중 (`NV.IND.MANF.ZS`), 첨단기술 제품 수출액 (`TX.VAL.TECH.CD`), 제조업 수출 중 첨단기술 비중 (`TX.VAL.TECH.MF.ZS`), 제조업 산업용 로봇 밀도 (`IFR.ROBOT.DENSITY`)
- **03. 과학·기술 (6개)**: GDP 대비 연구개발(R&D) 투자 비중 (`GB.XPD.RSDV.GD.ZS`), 인구 100만 명당 연구원 수 (`SP.POP.SCIE.RD.P6`), 내국인 특허 출원 건수 (`IP.PAT.RESD`), 과학기술 학술지 논문 수 (`IP.JRN.ARTC.SC`), 인터넷 이용률 (`IT.NET.USER.ZS`), 인구 100명당 유선 초고속인터넷 가입 수 (`IT.NET.BBND.P2`)
- **04. 인구 (4개)**: 총인구 (`SP.POP.TOTL`), 합계출산율 (`SP.DYN.TFRT.IN`), 65세 이상 고령인구 비중 (`SP.POP.65UP.TO.ZS`), 노년부양비 (`SP.POP.DPND.OL`)
- **05. 삶의 질 (4개)**: 기대수명 (`SP.DYN.LE00.IN`), 소득불평등 지니계수 (`SI.POV.GINI`), OECD 노인빈곤율 (`OECD.IDD.ELDERLY_POV`), UNDP 인간개발지수 (`UNDP.HDI.INDEX`)
- **06. 노동 (6개)**: OECD 연간 노동시간 (`OECD.EMP.HOURS_WORKED`), 취업자 1인당 노동생산성 (`SL.GDP.PCAP.EM.KD`), 실업률 (`SL.UEM.TOTL.ZS`), 청년실업률 (`SL.UEM.1524.ZS`), 여성 경제활동참가율 (`SL.TLF.CACT.FE.ZS`), OECD 성별 임금격차 (`OECD.GENDER.WAGE_GAP`)
- **07. 교육 (3개)**: 고등교육 총취학률 (`SE.TER.ENRR`), GDP 대비 공교육비 지출 비중 (`SE.XPD.TOTL.GD.ZS`), OECD PISA 수학 학업성취도 (`OECD.PISA.MATH`)
- **08. 건강·보건 (4개)**: 인구 10만 명당 자살 사망률 (`SH.STA.SUIC.P5`), 영아사망률 (`SP.DYN.IMRT.IN`), GDP 대비 경상의료비 지출 (`SH.XPD.CHEX.GD.ZS`), 인구 1,000명당 병상 수 (`SH.MED.BEDS.ZS`)
- **09. 문화·한류 (2개)**: 국제 관광객 유입 수 (`ST.INT.ARVL`), 상표권(브랜드·콘텐츠 IP) 총출원 건수 (`WIPO.IP.TMK.TOTL`)
- **10. 스포츠 (1개)**: 2024 파리 하계올림픽 금메달 수 (`IOC.PARIS2024.GOLD`)
- **11. 환경·에너지 (4개)**: 1인당 온실가스(CO₂) 배출량 (`EN.GHG.CO2.PC.CE.AR5`), 연간 총 CO₂ 배출량 (`EN.GHG.CO2.MT.CE.AR5`), 최종 에너지 소비 중 재생에너지 비중 (`EG.FEC.RNEW.ZS`), 1인당 전력 소비량 (`EG.USE.ELEC.KH.PC`)
- **12. 국가의 구조와 국제적 위치 (4개)**: 인구밀도 (`EN.POP.DNST`), 도시화율 (`SP.URB.TOTL.IN.ZS`), GDP 대비 군사비 지출 비중 (`MS.MIL.XPND.GD.ZS`), 무역의존도 (`NE.TRD.GNFS.ZS`)

---

## 3. 수집 예외 및 처리 로그

- `IP.TMK.TOTL` (World Bank WDI 구 상표권 코드): WDI API에서 아카이브 처리되어 관측값이 반환되지 않음을 확인하고, 원출처인 **WIPO (세계지식재산기구) World Intellectual Property Indicators 공식 특허청별 상표 출원 통계 (`WIPO.IP.TMK.TOTL`)**로 대체하여 정상 수록 완료.
