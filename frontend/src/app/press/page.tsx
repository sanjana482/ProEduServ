import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
export const metadata: Metadata = { title: "Press & Media Coverage | ProEduServ" };
export default function PressPage() { return <InfoPageView slug="press" />; }
