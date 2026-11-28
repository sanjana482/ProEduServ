import React from "react";

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

interface JsonLdProps {
  breadcrumbs?: BreadcrumbItem[];
  items?: {
    name: string;
    url: string;
    description: string;
    image?: string;
    rating?: number;
    reviewCount?: number;
    addressLocality?: string;
    addressRegion?: string;
  }[];
  faqs?: FaqItem[];
}

export default function JsonLd({ breadcrumbs, items, faqs }: JsonLdProps) {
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

  // ItemList Schema for Listing Pages (Rankings & Search Results)
  if (items && items.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "EducationalOrganization",
          name: item.name,
          url: item.url.startsWith("http") ? item.url : `https://proeduserv.com${item.url}`,
          description: item.description,
          image: item.image,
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
                  ratingValue: item.rating.toString(),
                  bestRating: "5",
                  reviewCount: (item.reviewCount || 10).toString(),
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
