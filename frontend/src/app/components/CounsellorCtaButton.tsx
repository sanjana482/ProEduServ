"use client";

import React from "react";

export function CounsellorCtaButton({ label = "Talk to Admission Counsellor — Free" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("proeduserv-counsellor"))}
      className="rounded-xl bg-[#fc6a1f] hover:bg-[#e55a12] px-6 py-3 text-sm font-bold text-white shadow-md transition cursor-pointer"
    >
      {label}
    </button>
  );
}
