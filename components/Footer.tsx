import React from "react";
import Link from "next/link";
import { BookOpen, SlidersHorizontal, Globe2, ShieldCheck } from "lucide-react";

interface FooterProps {
  totalIndicators: number;
  totalCountries: number;
  generatedAt: string;
}

export default function Footer({
  totalIndicators,
  totalCountries,
  generatedAt,
}: FooterProps) {
  return (
    <footer className="bg-[#050C1A] text-slate-300 border-t border-slate-800 py-14 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center text-white font-black text-sm">
                KR
              </div>
              <span className="font-black text-lg text-white">국뽕의 과학</span>
              <span className="text-xs font-extrabold tracking-widest px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                KOREA, RANKED.
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              “우리가 생각하는 대한민국과 숫자가 보여주는 대한민국은 얼마나 다를까?”
              <br />
              국뽕을 강요하지도, 한국을 폄하하지도 않습니다. 오직 검증 가능한 국제기구 공식 데이터를 바탕으로 대한민국의 위치를 입체적으로 탐색하는 데이터 저널리즘 플랫폼입니다.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-bold pt-1">
              <ShieldCheck className="w-4 h-4" />
              <span>
                검증된 공식 지표 {totalIndicators}개 · 개별 국가 {totalCountries}개 · 비국가 합계 100% 제외
              </span>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2 text-sm">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider mb-3">
              주요 데이터 출처 (Official Sources)
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>• World Bank — World Development Indicators (API v2)</li>
              <li>• OECD — Employment Outlook, Income Distribution, PISA 2022</li>
              <li>• UN / UNDP — World Population Prospects, Human Development Report</li>
              <li>• WHO — Global Health Observatory (GHO)</li>
              <li>• WIPO / UN Comtrade / IFR / SIPRI / IOC 공식 집계</li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider mb-3">
              페이지 바로가기
            </h4>
            <div className="flex flex-col gap-2 text-xs font-bold">
              <Link href="/" className="hover:text-white flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-blue-400" /> 메인 인터랙티브 탐색기
              </Link>
              <Link href="/compare" className="hover:text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" /> 나만의 대한민국 비교표 빌더
              </Link>
              <Link href="/country/KOR" className="hover:text-white flex items-center gap-1.5">
                <span>🇰🇷</span> 국가별 상세 프로필 (/country/KOR, USA, JPN...)
              </Link>
              <Link href="/methodology" className="hover:text-white flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-400" /> 데이터 출처 및 순위 산출 방법론
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            데이터 파이프라인 최근 갱신: {generatedAt.slice(0, 10)} · 순위 산출: 동일 연도 표준 경쟁 순위(1224 방식)
          </div>
          <div>KOREA, RANKED. — Interactive Data Journalism Platform</div>
        </div>
      </div>
    </footer>
  );
}
