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

        {/* Emblem-Only Animated Loader (Cap + Book + Dual Orbital Rings) */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center animate-fadeIn">
          {/* Outer Soft Track */}
          <div className="absolute inset-1 rounded-full border-2 border-[#430d6e]/10" />

          {/* Spinning Outer Ring */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full animate-spin"
            style={{ animationDuration: "1.15s" }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="loader-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fc6a1f" />
                <stop offset="55%" stopColor="#ff9a55" />
                <stop offset="100%" stopColor="#430d6e" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="url(#loader-ring-grad)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="210 130"
            />
          </svg>

          {/* Counter-Rotating Inner Accent Ring */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] animate-spin"
            style={{ animationDuration: "1.9s", animationDirection: "reverse" }}
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#5b2a86"
              strokeOpacity="0.35"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="85 160"
            />
          </svg>

          {/* ProEduServ Cap + Book Emblem */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="38 36 152 152"
            className="relative w-16 h-16 sm:w-20 sm:h-20 transition-transform duration-700 animate-pulse"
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

        {/* Clean Loading Text + Progress Shimmer */}
        <div className="flex flex-col items-center gap-2">
          <p className="font-serif text-base sm:text-lg font-bold tracking-wide text-[#35115c]">
            {label}
          </p>
          <div className="h-1 w-32 rounded-full bg-[#430d6e]/10 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#430d6e] via-[#fc6a1f] to-[#430d6e] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
