import { SiteHeader } from "@/components/site-header";

export function ScrapbookLoadingSkeleton({ title = "Loading scrapbook..." }: { title?: string }) {
  return (
    <div className="collection-page">
      <SiteHeader />
      <main className="collection-hero">
        <h1>{title}</h1>
        <div className="mt-8 grid w-full grid-cols-1 gap-5 md:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-[6px] border border-[rgba(76,59,43,0.16)] bg-[#eee1c9]/75"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
