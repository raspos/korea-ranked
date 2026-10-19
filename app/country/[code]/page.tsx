import React from "react";
import CountryDetailClient from "@/components/CountryDetailClient";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function CountryPage({ params }: PageProps) {
  const { code } = await params;
  return <CountryDetailClient countryCode={code} />;
}
