import { BrowseByLinks } from "@/components/features/catalog/BrowseByLinks";

// A server component. The grid/list toggle lives with the results
// (components/features/catalog/ShowResults.tsx). Kept short so the first row
// of shows starts on the first screen.
export function ShowCatalogHero() {
  return (
    <section className="border-b border-border bg-background">
      <div className="container mx-auto px-4 py-8 sm:py-10">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight text-brand-midnight">Show catalog</h1>
        <p className="mt-2 max-w-3xl text-base sm:text-lg text-muted-foreground">
          Every show here is one we wrote for a real band, from grade 2 to grade 5. Each one is for sale with its wind
          book, percussion book and sound design, or as movements for a show you build from our library.
        </p>
        <BrowseByLinks className="mt-4" />
      </div>
    </section>
  );
}
