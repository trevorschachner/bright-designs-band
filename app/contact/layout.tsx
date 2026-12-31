import type { Metadata } from "next";
import { generateMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { createServiceSchema } from "@/lib/seo/structured-data";

// Generate metadata for contact page
export const metadata: Metadata = generateMetadata({ title: "Contact Bright Designs", description: "Check whether a show is available in your circuit, ask about custom music or drill, or set up a call with Bright Designs.", path: '/contact' });

// Create consultation service schema
const consultationSchema = createServiceSchema({
  name: "Marching Band Design Consultation",
  description: "Talk with us about music, drill and choreography for your band.",
  serviceType: "Consultation Service"
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      {/* Structured data for consultation service */}
      <JsonLd data={consultationSchema} />
    </>
  );
}
