"use client";

import { Suspense } from "react";
import PortalAuthCard from "../components/portal/PortalAuthCard";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f2ff] flex items-center justify-center text-sm font-bold text-[#4a1272]">
          Loading ProEduServ Registration...
        </div>
      }
    >
      <PortalAuthCard initialFlipped={true} />
    </Suspense>
  );
}
