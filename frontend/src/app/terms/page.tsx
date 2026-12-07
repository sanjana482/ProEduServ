import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
export const metadata: Metadata = { title: "Terms of Service | ProEduServ" };
export default function TermsPage() { return <InfoPageView slug="terms" />; }
