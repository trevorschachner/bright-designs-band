import { BrowseByLinks } from "@/components/features/catalog/BrowseByLinks";
import { H1_TITLE } from "@/components/layout/page-hero";

// A server component. The grid/list toggle lives with the results
// (components/features/catalog/ShowResults.tsx). Kept short so the first row
// of shows starts on the first screen.
export function ShowCatalogHero() {
  return (
    <section className="border-b border-border bg-background">
      <div className="container mx-auto px-4 py-6 sm:py-8">
        <h1 className={H1_TITLE}>Show catalog</h1>
        <p className="mt-3 max-w-3xl text-base sm:text-lg text-muted-foreground">
          Listen to a preview or open a show to hear individual movements. Each show includes winds, percussion and sound design. We write drill separately for your band.
        </p>
        <BrowseByLinks className="mt-4" />
      </div>
    </section>
  );
}
