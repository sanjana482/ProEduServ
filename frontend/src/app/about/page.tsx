import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
export const metadata: Metadata = { title: "About ProEduServ | India's Academic Verification Network" };
export default function AboutPage() { return <InfoPageView slug="about" />; }
