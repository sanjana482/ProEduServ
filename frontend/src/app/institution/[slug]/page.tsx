"use client";

import { AqBoardingSchoolProfileClient } from "../../components/AqBoardingSchoolProfileClient";

export default function InstitutionDetailPage({ params }: { params: { slug: string } }) {
  return <AqBoardingSchoolProfileClient slug={params.slug} />;
}
