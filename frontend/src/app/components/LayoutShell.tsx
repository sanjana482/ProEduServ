"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import AboveFooterContent from "./AboveFooterContent";
import { EntryCounsellingPopup } from "./portal/EntryCounsellingPopup";
import { EnquireModal } from "./portal/EnquireModal";
import { CounsellorModal } from "./portal/CounsellorModal";
import { CookieConsentBanner } from "./CookieConsentBanner";

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  const isFullScreenRoute =
    pathname?.startsWith("/super-admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/institution-login") ||
    pathname?.startsWith("/register") ||
    pathname?.startsWith("/parent") ||
    pathname?.startsWith("/school");

  if (isFullScreenRoute) {
    return <main className="w-full min-h-screen bg-background">{children}</main>;
  }

  return (
    <div className="min-h-screen flex flex-col pb-[66px] lg:pb-0">
      <Header />
      <main className="w-full pt-16 md:pt-20 bg-background flex-1">{children}</main>
      <AboveFooterContent />
      <Footer />
      <EntryCounsellingPopup />
      <EnquireModal />
      <CounsellorModal />
      <CookieConsentBanner />
    </div>
  );
}
