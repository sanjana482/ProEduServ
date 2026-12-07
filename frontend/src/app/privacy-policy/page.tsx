import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
export const metadata: Metadata = { title: "Privacy Policy | ProEduServ" };
export default function PrivacyPolicyPage() { return <InfoPageView slug="privacy-policy" />; }
