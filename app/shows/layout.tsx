import type { Metadata } from "next";
import { generateMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { marchingBandSchemas } from "@/lib/seo/structured-data";

// Generate metadata for shows page
export const metadata: Metadata = generateMetadata({ title: "Marching Band Shows for Sale – Full Catalog | Bright Designs", description: "Browse complete marching band shows by difficulty, band size and theme. Each one is for sale with its wind book, percussion book and sound design, or as movements for a show you build.", path: '/shows' });

export default function ShowsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      {/* Structured data: buying a complete show from the catalog */}
      <JsonLd data={marchingBandSchemas.resale} />
    </>
  );
}
