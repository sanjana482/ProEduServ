import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin/", "/super-admin/", "/legacy-listing/"],
    },
    sitemap: "https://www.proeduserv.com/sitemap.xml",
  };
}
