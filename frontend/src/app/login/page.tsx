"use client";

import { Suspense } from "react";
import PortalAuthCard from "../components/portal/PortalAuthCard";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f2ff] flex items-center justify-center text-sm font-bold text-[#4a1272]">
          Loading ProEduServ Portal...
        </div>
      }
    >
      <PortalAuthCard initialFlipped={false} />
    </Suspense>
  );
}
