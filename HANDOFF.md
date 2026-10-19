# 프로젝트 인수인계 문서 (HANDOFF.md)

본 문서는 다른 개발자 또는 AI 개발 도구(Claude Code, Codex, Cursor, Google Antigravity 등)가 **「국뽕의 과학 — 대한민국은 세계 몇 등? (KOREA, RANKED.)」** 프로젝트를 이어받아 확장·유지보수할 때 필요한 모든 기술적 컨텍스트를 담고 있습니다.

---

## 1. 로컬 실행 및 빌드 방법

Windows 환경에서 Node.js 런타임 경로가 자동 설정된 래퍼 스크립트(`run-dev.cmd`, `run-build.cmd`)를 제공합니다.

```powershell
# 1. 개발 서버 실행 (http://localhost:3000)
.\run-dev.cmd

# 2. 프로덕션 빌드 검증
.\run-build.cmd

# 3. 공식 데이터 파이프라인 재수집 및 순위 재계산 (Python 3.10+)
python scripts/fetch-data.py
```

---

## 2. 디렉터리 및 파일 구조

```text
korea-ranked/
├── app/
│   ├── layout.tsx                 # 루트 레이아웃, ThemeProvider(라이트/다크모드), 메타데이터
│   ├── globals.css                # 에디토리얼 타이포그래피 스케일 및 다크모드 CSS 변수
│   ├── page.tsx                   # 메인 페이지 (/)
│   ├── compare/
│   │   └── page.tsx               # 핵심 기능 I — 나만의 대한민국 비교표 빌더 (/compare)
│   ├── country/
│   │   └── [code]/page.tsx        # 핵심 기능 H — 국가별 상세 페이지 (/country/KOR, /country/USA 등)
│   └── methodology/
│       └── page.tsx               # 데이터 출처·방법론 및 53개 지표 전체 명세 (/methodology)
├── components/
│   ├── Navbar.tsx                 # 글로벌 지표·국가 실시간 검색 모달, 섹션 내비게이션, 다크모드 토글
│   ├── HomeDashboardClient.tsx    # 첫 화면(6대 대표 질문 + 핵심 요약 배너) 및 전체 섹션 상태 연동
│   ├── WorldChoroplethMap.tsx     # 핵심 기능 G & 첫 화면 — Natural Earth GeoJSON 기반 세계지도
│   ├── GlobalRankingSection.tsx   # 핵심 기능 A — 집단별(전세계/OECD/G20/아시아/유럽/맞춤) 순위표·바차트·6단 해설·PNG 카드
│   ├── CountryComparisonSection.tsx # 핵심 기능 B — 대한민국 vs 세계(최대 4개국), 백분위 레이더 차트, 다변수 버블 차트
│   ├── FiftyYearTimelineSection.tsx # 핵심 기능 C — 대한민국의 50년(1970~최신) 타임라인 재생 및 순위 궤적 차트
│   ├── WorldNo1AndOtherFaceSection.tsx # 핵심 기능 D(세계 1위의 비밀) & 핵심 기능 E(한국의 또 다른 얼굴)
│   ├── GukppongQuizSection.tsx    # 핵심 기능 F — 국뽕 테스트(6개 모드, 해설, 오답노트, 결과 PNG 저장)
│   ├── CountryDetailClient.tsx    # 국가 상세 페이지 클라이언트 컴포넌트
│   ├── CustomCompareClient.tsx    # 맞춤형 비교표 빌더 (URL 파라미터 동기화 + PNG/CSV/SVG/출처 다운로드)
│   └── Footer.tsx                 # 푸터
├── lib/
│   ├── types.ts                   # 전체 데이터베이스 및 컴포넌트 TypeScript 인터페이스
│   ├── data.ts                    # 정적 JSON DB 로더 및 세계 1위/이면 지표 셀렉터
│   └── format.ts                  # 숫자 포맷팅, 방향성 배지(desc_positive / desc_caution 등) 헬퍼
├── scripts/
│   └── fetch-data.py              # World Bank REST API v2 + OECD/WIPO/UNDP/IFR/IOC 데이터 수집·정규화·순위 산출 엔진
├── data/
│   ├── raw_cache/                 # API 응답 원본 JSON 캐시 (API 장애 시 오프라인 재현 보장)
│   └── korea-ranked-db.json       # 정규화된 통합 데이터베이스 (TypeScript 직접 import용)
└── public/
    └── data/
        ├── korea-ranked-db.json   # 클라이언트 공개용 데이터 번들
        └── world-countries.geo.json # Natural Earth 110m 국가 경계 GeoJSON (ISO3 매핑 완료)
```

---

## 3. 향후 확장 가이드 (PHASE 2~3 확장 시 주의사항)

1. **신규 지표 추가 방법**:
   - `scripts/fetch-data.py`의 `WB_INDICATORS` 배열(World Bank API 지표의 경우) 또는 `CURATED_OFFICIAL_INDICATORS` 배열(OECD SDMX, UN Comtrade, WIPO, IMF 등 별도 공식 통계의 경우)에 메타데이터와 6단 스토리(`headline`, `summary`, `historical_context`, `comparison_note`, `interpretation`, `limitations`)를 추가한 뒤 `python scripts/fetch-data.py`를 실행하면 UI 전체(검색, 세계지도, 순위표, 비교표, 국가 상세, 방법론 페이지)에 자동 반영됩니다.
2. **절대 준수 원칙 (Statistical Integrity Guardrails)**:
   - 지역·소득 그룹 합계(`WLD`, `EAS`, `OED`, `HIC` 등)를 국가 순위에 섞지 마십시오.
   - 결측 연도를 보간해 가상의 연도별 순위를 만들지 마십시오.
   - `'OECD 1위'`를 `'세계 1위'`로 표기하지 마십시오.
   - 성격이 다른 지표를 임의 가중 평균한 `'종합 국력 순위'`를 만들지 마십시오.
