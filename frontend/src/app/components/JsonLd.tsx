import React from "react";

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

interface ReviewSchemaItem {
  author: string;
  rating: number;
  comment: string;
  datePublished?: string;
}

interface CourseSchemaItem {
  name: string;
  description?: string;
  providerName?: string;
  timeRequired?: string;
  feeInr?: number;
}

interface OrganizationSchema {
  type?: "EducationalOrganization" | "CollegeOrUniversity" | "School";
  name: string;
  url: string;
  description?: string;
  image?: string;
  telephone?: string;
  email?: string;
  addressLocality?: string;
  addressRegion?: string;
  streetAddress?: string;
  postalCode?: string;
  priceRange?: string;
  lowPrice?: number;
  highPrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews?: ReviewSchemaItem[];
}

interface WebsiteSchema {
  name?: string;
  url?: string;
  description?: string;
  searchTarget?: string;
  logo?: string;
  telephone?: string;
  email?: string;
  streetAddress?: string;
  addressLocality?: string;
  addressRegion?: string;
  postalCode?: string;
}

interface PageSchema {
  type?: "CollectionPage" | "AboutPage" | "ContactPage" | "Blog" | "WebPage";
  name: string;
  url: string;
  description?: string;
}

interface PlaceSchema {
  name: string;
  url: string;
  description?: string;
  image?: string;
  telephone?: string;
  streetAddress?: string;
  addressLocality?: string;
  addressRegion?: string;
  postalCode?: string;
  hasMap?: string;
}

interface JsonLdProps {
  website?: WebsiteSchema;
  pageSchema?: PageSchema;
  place?: PlaceSchema;
  breadcrumbs?: BreadcrumbItem[];
  organization?: OrganizationSchema;
  courses?: CourseSchemaItem[];
  items?: {
    name: string;
    url: string;
    description: string;
    image?: string;
    rating?: number;
    reviewCount?: number;
    priceRange?: string;
    addressLocality?: string;
    addressRegion?: string;
    streetAddress?: string;
    postalCode?: string;
  }[];
  faqs?: FaqItem[];
}

const SITE_ORIGIN = "https://www.proeduserv.com";

function absUrl(u: string): string {
  if (!u) return SITE_ORIGIN;
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return `${SITE_ORIGIN}${u.startsWith("/") ? u : `/${u}`}`;
}

export default function JsonLd({
  website,
  pageSchema,
  place,
  breadcrumbs,
  organization,
  courses,
  items,
  faqs,
}: JsonLdProps) {
  const schemas: any[] = [];

  // WebSite + Root EducationalOrganization Schema (Homepage)
  if (website) {
    const siteUrl = absUrl(website.url || "/");
    schemas.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: website.name || "ProEduServ",
      url: siteUrl,
      ...(website.description ? { description: website.description } : {}),
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_ORIGIN}${website.searchTarget || "/engineering-colleges?q="}{search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    });
    schemas.push({
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      name: website.name || "ProEduServ",
      url: siteUrl,
      ...(website.description ? { description: website.description } : {}),
      logo: absUrl(website.logo || "/logo.png"),
      image: absUrl(website.logo || "/logo.png"),
      ...(website.telephone ? { telephone: website.telephone } : {}),
      ...(website.email ? { email: website.email } : {}),
      address: {
        "@type": "PostalAddress",
        streetAddress: website.streetAddress || "ProEduServ Education Network, India",
        addressLocality: website.addressLocality || "Mumbai",
        addressRegion: website.addressRegion || "Maharashtra",
        postalCode: website.postalCode || "400001",
        addressCountry: "IN",
      },
      areaServed: "IN",
    });
  }

  // Page Schema (CollectionPage / AboutPage / ContactPage / Blog / WebPage)
  if (pageSchema) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": pageSchema.type || "WebPage",
      name: pageSchema.name,
      url: absUrl(pageSchema.url),
      ...(pageSchema.description ? { description: pageSchema.description } : {}),
      isPartOf: { "@type": "WebSite", name: "ProEduServ", url: SITE_ORIGIN },
      ...(organization ? { mainEntity: { "@type": organization.type || "EducationalOrganization", name: organization.name, url: absUrl(organization.url) } } : {}),
    });
  }

  // Place Schema (Campus Location Details)
  if (place) {
    const placeLocality = place.addressLocality || place.addressRegion || "India";
    const placeRegion = place.addressRegion || place.addressLocality || "India";
    schemas.push({
      "@context": "https://schema.org",
      "@type": "Place",
      name: place.name,
      url: absUrl(place.url),
      ...(place.description ? { description: place.description } : {}),
      image: place.image ? absUrl(place.image) : `${SITE_ORIGIN}/logo.png`,
      ...(place.telephone ? { telephone: place.telephone } : {}),
      ...(place.hasMap ? { hasMap: place.hasMap } : {}),
      address: {
        "@type": "PostalAddress",
        streetAddress:
          place.streetAddress ||
          [place.addressLocality, place.addressRegion, "India"].filter(Boolean).join(", ") ||
          "India",
        addressLocality: placeLocality,
        addressRegion: placeRegion,
        postalCode: place.postalCode || "000000",
        addressCountry: "IN",
      },
    });
  }

  // Breadcrumbs Schema
  if (breadcrumbs && breadcrumbs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: absUrl(crumb.url),
      })),
    });
  }

  // Single Institution Schema (Profile Pages — Rich Stars, Fee Range, Reviews)
  if (organization) {
    const orgUrl = absUrl(organization.url);
    const orgImg = organization.image ? absUrl(organization.image) : `${SITE_ORIGIN}/logo.png`;
    const locality = organization.addressLocality || organization.addressRegion || "India";
    const region = organization.addressRegion || organization.addressLocality || "India";
    const addr: any = {
      "@type": "PostalAddress",
      streetAddress:
        organization.streetAddress ||
        [organization.addressLocality, organization.addressRegion, "India"].filter(Boolean).join(", ") ||
        "India",
      addressLocality: locality,
      addressRegion: region,
      postalCode: organization.postalCode || "000000",
      addressCountry: "IN",
    };

    const orgSchema: any = {
      "@context": "https://schema.org",
      "@type": organization.type || "EducationalOrganization",
      name: organization.name,
      url: orgUrl,
      logo: orgImg,
      image: orgImg,
      ...(organization.description ? { description: organization.description } : {}),
      ...(organization.telephone ? { telephone: organization.telephone } : {}),
      ...(organization.email ? { email: organization.email } : {}),
      address: addr,
    };
    if (organization.lowPrice || organization.highPrice) {
      const feeOffer = {
        "@type": "Offer",
        name: `${organization.name} — Annual Fee Structure`,
        url: orgUrl,
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        price: organization.lowPrice || organization.highPrice,
        priceSpecification: {
          "@type": "PriceSpecification",
          priceCurrency: "INR",
          ...(organization.lowPrice ? { minPrice: organization.lowPrice } : {}),
          ...(organization.highPrice ? { maxPrice: organization.highPrice } : {}),
        },
      };
      orgSchema.makesOffer = feeOffer;
      schemas.push({
        "@context": "https://schema.org",
        ...feeOffer,
        offeredBy: {
          "@type": organization.type || "EducationalOrganization",
          name: organization.name,
          url: orgUrl,
        },
      });
    }
    if (organization.rating) {
      orgSchema.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: Number(organization.rating).toFixed(1),
        bestRating: "5",
        worstRating: "1",
        reviewCount: Math.max(1, organization.reviewCount || organization.reviews?.length || 1),
      };
    }
    if (organization.reviews && organization.reviews.length > 0) {
      orgSchema.review = organization.reviews.slice(0, 10).map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: r.author || "Verified Parent" },
        ...(r.datePublished ? { datePublished: r.datePublished } : {}),
        reviewBody: r.comment,
        reviewRating: {
          "@type": "Rating",
          ratingValue: String(r.rating || 5),
          bestRating: "5",
          worstRating: "1",
        },
      }));
    }
    schemas.push(orgSchema);
  }

  // Course Schemas (College Programmes Rich Results)
  if (courses && courses.length > 0) {
    const coursePageUrl = organization ? absUrl(organization.url) : `${SITE_ORIGIN}/colleges`;
    const toIsoDuration = (raw?: string): string | undefined => {
      if (!raw) return undefined;
      const s = String(raw).trim();
      if (/^P(\d+[YMWD])+$/i.test(s)) return s.toUpperCase();
      const ym = s.match(/(\d+)\s*(year|yr|years|yrs)/i);
      if (ym) return `P${ym[1]}Y`;
      const mm = s.match(/(\d+)\s*(month|months|mo)/i);
      if (mm) return `P${mm[1]}M`;
      return undefined;
    };
    const buildCourseObj = (course: CourseSchemaItem, idx: number, includeContext = false) => {
      const isoDur = toIsoDuration(course.timeRequired);
      return {
        ...(includeContext ? { "@context": "https://schema.org" } : {}),
        "@type": "Course",
        name: course.name,
        url: `${coursePageUrl}#course-${idx + 1}`,
        description:
          course.description ||
          `${course.name}${course.providerName ? ` offered by ${course.providerName}` : ""}`,
        ...(course.providerName
          ? {
              provider: {
                "@type": "CollegeOrUniversity",
                name: course.providerName,
                ...(organization ? { url: absUrl(organization.url) } : {}),
              },
            }
          : {}),
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: "full-time",
          ...(isoDur ? { courseWorkload: isoDur } : {}),
        },
        offers: {
          "@type": "Offer",
          category: "Tuition",
          priceCurrency: "INR",
          price: course.feeInr && course.feeInr > 0 ? course.feeInr : 0,
        },
      };
    };

    const cappedCourses = courses.slice(0, 15);
    if (cappedCourses.length === 1) {
      schemas.push(buildCourseObj(cappedCourses[0], 0, true));
    } else {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${organization?.name || "College"} — Courses Offered`,
        numberOfItems: cappedCourses.length,
        itemListElement: cappedCourses.map((course, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: buildCourseObj(course, idx, false),
        })),
      });
    }
  }

  // ItemList Schema for Listing Pages (Rankings, Fee Range, AggregateRating & Sitelinks)
  if (items && items.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: pageSchema?.name || organization?.name || "Institutions Directory",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "EducationalOrganization",
          name: item.name,
          url: absUrl(item.url),
          description: item.description,
          image: item.image ? absUrl(item.image) : absUrl("/logo.png"),
          address: {
            "@type": "PostalAddress",
            streetAddress:
              item.streetAddress ||
              [item.addressLocality, item.addressRegion, "India"].filter(Boolean).join(", ") ||
              "India",
            addressLocality: item.addressLocality || item.addressRegion || "India",
            addressRegion: item.addressRegion || item.addressLocality || "India",
            postalCode: item.postalCode || "000000",
            addressCountry: "IN",
          },
          ...(item.priceRange
            ? {
                makesOffer: {
                  "@type": "Offer",
                  name: "Annual Fee",
                  priceCurrency: "INR",
                  description: item.priceRange,
                },
              }
            : {}),
          ...(item.rating
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: Number(item.rating).toFixed(1),
                  bestRating: "5",
                  worstRating: "1",
                  reviewCount: Math.max(1, item.reviewCount || 10),
                },
              }
            : {}),
        },
      })),
    });
  }

  // FAQPage Schema (Triggers Rich Snippet FAQs in Google Search)
  if (faqs && faqs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  if (schemas.length === 0) return null;

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
    </>
  );
}
