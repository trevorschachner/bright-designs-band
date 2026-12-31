import { JsonLd } from "@/components/features/seo/JsonLd"
import { marchingBandSchemas } from "@/lib/seo/structured-data"

// Metadata is exported by the page. This layout only adds the structured data:
// one Service node per service the page lists.
export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <JsonLd data={marchingBandSchemas.services} />
    </>
  )
}
