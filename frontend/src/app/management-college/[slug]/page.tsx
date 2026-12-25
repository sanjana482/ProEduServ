import type { Metadata } from "next";
import { generateCollegeMetadata, renderCollegeProfilePage } from "../../lib/collegeProfilePage";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  return generateCollegeMetadata(params.slug, "management-college");
}

export default async function ManagementCollegeProfilePage({ params }: { params: { slug: string } }) {
  return renderCollegeProfilePage(params.slug, "management-college");
}
