import type { Metadata } from "next";
import { EB_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import LayoutShell from "./components/LayoutShell";
import DynamicThemeVars from "./components/DynamicThemeVars";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-serif",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.proeduserv.com"),
  title: "FREE College & Boarding School Finder in India | Compare Rankings & Costs | ProEduServ.com",
  description:
    "Search smarter, not harder. ProEduServ.com lets parents and students compare boarding schools, engineering colleges, and management institutes for FREE. Rankings, costs, clarity—everything in one place.",
  icons: {
    icon: [
      { url: "/icon.svg?v=3", type: "image/svg+xml" },
      { url: "/favicon-64.png?v=3", sizes: "64x64", type: "image/png" },
      { url: "/favicon-32.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/icon.png?v=3", sizes: "256x256", type: "image/png" },
      { url: "/favicon.ico?v=3" },
    ],
    shortcut: "/icon.svg?v=3",
    apple: "/icon.png?v=3",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${ebGaramond.variable} ${plusJakarta.variable}`}>
      <head>
        <link rel="icon" type="image/svg+xml" href="/icon.svg?v=3" />
        <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png?v=3" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3" />
        <link rel="icon" type="image/png" sizes="256x256" href="/icon.png?v=3" />
        <link rel="shortcut icon" href="/favicon.ico?v=3" />
        <link rel="apple-touch-icon" href="/icon.png?v=3" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=account_balance,account_circle,add,add_business,apartment,arrow_back,arrow_forward,article,auto_stories,bolt,bookmark_added,business_center,call,check,chevron_left,chevron_right,close,cloud_sync,code,compare_arrows,contact_support,corporate_fare,currency_rupee,diversity_3,domain_add,domain_disabled,domain_verification,emoji_events,engineering,expand_more,fact_check,flag,groups,handshake,home,insights,keyboard_arrow_down,library_books,location_city,location_on,login,mail,map,memory,menu,menu_book,military_tech,notifications,open_in_new,payments,person,phone_in_talk,precision_manufacturing,psychology,public,quiz,rate_review,restart_alt,rocket_launch,schedule,school,science,search,shield,sort,sports_cricket,star,support_agent,thumb_up,travel_explore,trending_up,tune,verified,verified_user,visibility,work,workspace_premium&display=swap"
        />
      </head>
      <body className="bg-background font-sans text-on-surface antialiased min-h-screen">
        <DynamicThemeVars />
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}
