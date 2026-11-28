"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [role, setRole] = useState<"parent" | "institute">("parent");

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-surface-container-lowest p-6 md:p-8 rounded-[24px] shadow-sm border border-primary-container/10">
        <div className="text-center mb-6">
          <Link href="/" className="inline-block mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="ProEduServ"
              className="h-11 w-auto object-contain mx-auto"
            />
          </Link>
          <p className="text-xs text-on-surface-variant mt-1">Sign in to manage your applications or listings</p>
        </div>

        {/* Tab Selector */}
        <div className="grid grid-cols-2 p-1 bg-surface-container rounded-xl mb-6 text-xs font-bold">
          <button
            type="button"
            onClick={() => setRole("parent")}
            className={`py-2 rounded-lg transition-all ${
              role === "parent" ? "bg-surface-container-lowest text-primary shadow-xs" : "text-on-surface-variant"
            }`}
          >
            Parent / Student
          </button>
          <button
            type="button"
            onClick={() => setRole("institute")}
            className={`py-2 rounded-lg transition-all ${
              role === "institute" ? "bg-surface-container-lowest text-primary shadow-xs" : "text-on-surface-variant"
            }`}
          >
            School / College
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); alert("Local prototype mode: Database will be connected via pgAdmin."); }} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              {role === "parent" ? "Mobile Number or Email" : "Official College Email"}
            </label>
            <input
              required
              type="text"
              placeholder={role === "parent" ? "9876543210 or parent@gmail.com" : "dean@institute.ac.in"}
              className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-bold text-on-surface">Password</label>
              <a href="#" className="text-[11px] text-secondary font-semibold hover:underline">Forgot password?</a>
            </div>
            <input
              required
              type="password"
              placeholder="••••••••"
              className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-bold text-xs shadow-md transition-all"
          >
            Sign In to {role === "parent" ? "Parent Dashboard" : "Institutional Panel"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-primary-container/10 text-center text-xs text-on-surface-variant">
          Don&apos;t have an account?{" "}
          <Link href="/contact" className="text-secondary font-bold hover:underline">
            Register with ProEduServ
          </Link>
        </div>
      </div>
    </div>
  );
}
