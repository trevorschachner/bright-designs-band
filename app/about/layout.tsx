import type { Metadata } from "next";
import { generateMetadata } from "@/lib/seo/metadata";

// Generate metadata for about page
export const metadata: Metadata = generateMetadata({ title: "Marching Band Show Designers in South Carolina | Bright Designs", description: "Meet Trevor Schachner, Brighton Barrineau, Ryan Wilhite and Mark Shelton. We write music, drill and choreography for high school marching bands.", path: '/about' });

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
    </>
  );
}
