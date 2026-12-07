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
  postalCode?: string;
  priceRange?: string;
  lowPrice?: number;
  highPrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews?: ReviewSchemaItem[];
}

interface JsonLdProps {
  breadcrumbs?: BreadcrumbItem[];
  organization?: OrganizationSchema;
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
  }[];
  faqs?: FaqItem[];
}

export default function JsonLd({ breadcrumbs, organization, items, faqs }: JsonLdProps) {
  const schemas: any[] = [];

  // Breadcrumbs Schema
  if (breadcrumbs && breadcrumbs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.url.startsWith("http") ? crumb.url : `https://proeduserv.com${crumb.url}`,
      })),
    });
  }

  // Single Institution Schema (Profile Pages — Rich Stars, Fee Range, Reviews)
  if (organization) {
    const orgSchema: any = {
      "@context": "https://schema.org",
      "@type": organization.type || "EducationalOrganization",
      name: organization.name,
      url: organization.url.startsWith("http") ? organization.url : `https://proeduserv.com${organization.url}`,
      ...(organization.description ? { description: organization.description } : {}),
      ...(organization.image ? { image: organization.image } : {}),
      ...(organization.telephone ? { telephone: organization.telephone } : {}),
      ...(organization.email ? { email: organization.email } : {}),
      ...(organization.priceRange ? { priceRange: organization.priceRange } : {}),
      address: {
        "@type": "PostalAddress",
        addressLocality: organization.addressLocality || "",
        addressRegion: organization.addressRegion || "",
        ...(organization.postalCode ? { postalCode: organization.postalCode } : {}),
        addressCountry: "IN",
      },
    };
    if (organization.lowPrice || organization.highPrice) {
      orgSchema.offers = {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        ...(organization.lowPrice ? { lowPrice: organization.lowPrice } : {}),
        ...(organization.highPrice ? { highPrice: organization.highPrice } : {}),
      };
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

  // ItemList Schema for Listing Pages (Rankings, Fee Range, AggregateRating & Sitelinks)
  if (items && items.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: item.url.startsWith("http") ? item.url : `https://proeduserv.com${item.url}`,
        item: {
          "@type": "EducationalOrganization",
          name: item.name,
          url: item.url.startsWith("http") ? item.url : `https://proeduserv.com${item.url}`,
          description: item.description,
          ...(item.image ? { image: item.image } : {}),
          ...(item.priceRange ? { priceRange: item.priceRange } : {}),
          address: {
            "@type": "PostalAddress",
            addressLocality: item.addressLocality || "",
            addressRegion: item.addressRegion || "",
            addressCountry: "IN",
          },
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
