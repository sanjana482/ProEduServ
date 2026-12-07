import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
export const metadata: Metadata = { title: "Careers & Academic Mentors | ProEduServ" };
export default function CareersPage() { return <InfoPageView slug="careers" />; }
