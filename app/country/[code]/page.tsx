import React from "react";
import CountryDetailClient from "@/components/CountryDetailClient";
import db from "@/data/korea-ranked-db.json";

export function generateStaticParams() {
  return Object.keys(db.countries).map((code) => ({ code }));
}

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function CountryPage({ params }: PageProps) {
  const { code } = await params;
  return <CountryDetailClient countryCode={code} />;
}
