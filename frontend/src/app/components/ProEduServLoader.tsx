"use client";

import React from "react";

interface ProEduServLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export function ProEduServLoader({
  label = "Loading...",
  fullScreen = true,
}: ProEduServLoaderProps) {
  return (
    <div
      className={
        fullScreen
          ? "fixed inset-0 z-50 bg-surface/95 backdrop-blur-md flex flex-col items-center justify-center px-4"
          : "min-h-[380px] w-full flex flex-col items-center justify-center px-4 py-16"
      }
      role="status"
      aria-live="polite"
    >
      <div className="relative flex flex-col items-center gap-4">
        {/* Soft Ambient Glow */}
        <div
          aria-hidden="true"
          className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#35115c]/20 via-[#fc6a1f]/20 to-[#5b2a86]/20 blur-2xl animate-pulse pointer-events-none"
        />

        {/* Emblem-Only Animated Loader (Cap + Book + Spinning Outer Circle) */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
          {/* Spinning Outer Ring */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full animate-spin"
            style={{ animationDuration: "1.4s" }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="loader-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fc6a1f" />
                <stop offset="55%" stopColor="#ff9a55" />
                <stop offset="100%" stopColor="#430d6e" stopOpacity="0.15" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="url(#loader-ring-grad)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="240 100"
            />
          </svg>

          {/* Counter-Rotating Inner Dashed Accent */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] animate-spin"
            style={{ animationDuration: "2.4s", animationDirection: "reverse" }}
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#430d6e"
              strokeOpacity="0.25"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="65 180"
            />
          </svg>

          {/* ProEduServ Cap + Book Emblem */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="38 36 152 152"
            className="relative w-16 h-16 sm:w-20 sm:h-20"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ldr-gp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6a33a0" />
                <stop offset="1" stopColor="#430d6e" />
              </linearGradient>
              <linearGradient id="ldr-go" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ff9a55" />
                <stop offset="1" stopColor="#fc6a1f" />
              </linearGradient>
            </defs>

            {/* Book Left & Right Pages */}
            <path
              d="M114 156C98 142 76 140 58 146V96C76 90 98 92 114 106Z"
              fill="url(#ldr-gp)"
            />
            <path
              d="M114 156C130 142 152 140 170 146V96C152 90 130 92 114 106Z"
              fill="url(#ldr-go)"
            />
            {/* Book Bottom Waves */}
            <path
              d="M58 154C76 149 98 151 114 164C130 151 152 149 170 154"
              fill="none"
              stroke="#5b2a86"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M58 162C76 157 98 159 114 172C130 159 152 157 170 162"
              fill="none"
              stroke="#fc7129"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity=".9"
            />
            {/* Graduation Cap + Tassel */}
            <g className="animate-pulse">
              <path d="M74 66 114 51 154 66 114 81Z" fill="#2b0848" />
              <path d="M92 75V88C100 96 128 96 136 88V75L114 83Z" fill="#430d6e" />
              <path d="M151 67V90" stroke="#fc7129" strokeWidth="3" strokeLinecap="round" />
              <circle cx="151" cy="94" r="3.6" fill="#fc7129" />
            </g>
          </svg>
        </div>

        {/* Clean Loading Text */}
        <p className="font-serif text-base sm:text-lg font-bold tracking-wide text-[#35115c]">
          {label}
        </p>
      </div>
    </div>
  );
}
