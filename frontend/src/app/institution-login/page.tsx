"use client";

import { Suspense } from "react";
import PortalAuthCard from "../components/portal/PortalAuthCard";

export default function InstitutionLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f2ff] flex items-center justify-center text-sm font-bold text-[#4a1272]">
          Loading Institution Portal...
        </div>
      }
    >
      <PortalAuthCard initialFlipped={false} defaultRole="school" />
    </Suspense>
  );
}
