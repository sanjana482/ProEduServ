import type { Metadata } from "next";
import { generateCollegeMetadata, renderCollegeProfilePage } from "../../lib/collegeProfilePage";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  return generateCollegeMetadata(params.slug);
}

export default async function CollegeProfilePage({ params }: { params: { slug: string } }) {
  return renderCollegeProfilePage(params.slug, "college");
}
